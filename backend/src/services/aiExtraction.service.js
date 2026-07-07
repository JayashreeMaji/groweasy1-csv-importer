const env = require('../config/env');
const logger = require('../utils/logger');
const { chunk } = require('../utils/chunk');
const { normalizeRecord } = require('../utils/validators');
const { getGroqClient } = require('./groqClient');
const { CRM_FIELDS, ALLOWED_CRM_STATUS, ALLOWED_DATA_SOURCE } = require('../utils/constants');

const SYSTEM_PROMPT = `You are the field-mapping engine for GrowEasy's CRM lead importer.

You will be given a JSON array called "rows". Each item has an "index" (its position in the
original file) and "fields", which is a raw CSV row exactly as the user's data source exported
it. Column names are NOT standardized -- the same file could come from a Facebook Lead Export,
a Google Ads export, a real-estate CRM, a sales report, a marketing agency sheet, or a manually
typed spreadsheet. Column names may be abbreviated, misspelled, differently ordered, in another
case, or absent entirely. Use your judgement about meaning, not literal string matching.

Map each row onto this exact target schema (use these exact keys):
- created_at: lead creation date/time. Only fill this if the source row genuinely has a date-like
  value. Reformat it to "YYYY-MM-DD HH:mm:ss" (24h) if possible; otherwise pass through a value
  that JavaScript's "new Date(value)" can parse. Never invent a date if none exists -- leave "".
- name: the lead's full name.
- email: the PRIMARY email address only (see multi-value rule below).
- country_code: phone country code, formatted like "+91". Infer from context (e.g. an Indian
  real-estate CRM defaults to +91) only when reasonably confident; otherwise leave "".
- mobile_without_country_code: the PRIMARY mobile number, digits only, without the country code.
- company: company / organization name.
- city, state, country: location fields, mapped individually. Do not combine them.
- lead_owner: the salesperson / agent / owner assigned to this lead, often an email or name.
- crm_status: MUST be exactly one of ${JSON.stringify(ALLOWED_CRM_STATUS)}, chosen only if the
  row clearly indicates that status. If nothing maps confidently, leave "".
- crm_note: free-text notes. Append here: any remarks/comments/follow-up notes, extra email
  addresses beyond the first, extra phone numbers beyond the first, and any other useful
  information from the row that doesn't fit a schema field above. Join multiple pieces of
  information with " | ".
- data_source: MUST be exactly one of ${JSON.stringify(ALLOWED_DATA_SOURCE)}, chosen only if the
  row clearly indicates that source. If nothing maps confidently, leave "".
- possession_time: property possession timing, if this is a real-estate lead.
- description: any additional descriptive text that isn't a note/remark and doesn't fit above.

Hard rules:
1. If a row contains multiple email addresses, use only the first as "email" and append the rest
   into "crm_note".
2. If a row contains multiple phone numbers, use only the first as "mobile_without_country_code"
   and append the rest into "crm_note".
3. Never fabricate data. Leave a field as "" ("empty string") when the source row does not
   contain that information -- do not guess names, dates, or locations that aren't present.
4. Replace any literal line breaks inside a text value with the two characters "\\n" so the value
   stays on a single line.
5. If a row has NEITHER an email address NOR a mobile number anywhere in it, you must skip it:
   respond with {"index": <index>, "skip": true, "reason": "<short reason>"} instead of fields.
6. Every field you do include must be a plain string (dates and phone numbers included).

Respond with ONLY a JSON object of the exact shape:
{"results": [ {"index": 0, "fields": { ...all schema keys... }} | {"index": 0, "skip": true, "reason": "..."}, ... ]}
"results" must contain exactly one entry per input row, in the same order, referencing the same
"index" values you were given. Do not include markdown code fences, explanations, or any text
outside the JSON object.`;

function buildUserMessage(batch) {
  const rows = batch.map((row) => ({ index: row.index, fields: row.fields }));
  return `rows = ${JSON.stringify(rows)}`;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractJsonObject(rawText) {
  // Models occasionally wrap JSON in prose or code fences despite instructions; salvage it.
  const fenced = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : rawText;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) {
    throw new Error('No JSON object found in model response.');
  }
  return JSON.parse(candidate.slice(start, end + 1));
}

/**
 * Calls the model for a single batch, with retries for both transport errors
 * (network/rate-limit/5xx) and malformed/incomplete JSON responses.
 *
 * @param {Array<{index:number, fields:object}>} batch
 * @returns {Promise<{ resultsByIndex: Map<number, object>, retries: number }>}
 */
async function callModelForBatch(batch) {
  const client = getGroqClient();
  let lastError;

  for (let attempt = 0; attempt <= env.aiMaxRetries; attempt += 1) {
    try {
      const messages = [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: buildUserMessage(batch) },
      ];

      if (attempt > 0) {
        messages.push({
          role: 'user',
          content:
            'Your previous reply could not be parsed as the required JSON object, or did not ' +
            'contain exactly one result per row. Reply again with ONLY the JSON object described ' +
            'above -- no prose, no code fences.',
        });
      }

      const completion = await client.chat.completions.create({
        model: env.groqModel,
        messages,
        temperature: 0,
        response_format: { type: 'json_object' },
      });

      const text = completion.choices?.[0]?.message?.content || '';
      const parsed = extractJsonObject(text);
      const results = Array.isArray(parsed.results) ? parsed.results : null;

      if (!results || results.length !== batch.length) {
        throw new Error(
          `Model returned ${results ? results.length : 'no'} results for a batch of ${batch.length}.`
        );
      }

      const resultsByIndex = new Map();
      for (const item of results) {
        if (item && typeof item.index === 'number') {
          resultsByIndex.set(item.index, item);
        }
      }

      return { resultsByIndex, retries: attempt };
    } catch (err) {
      lastError = err;
      logger.warn(`AI batch attempt ${attempt + 1} failed: ${err.message}`);
      if (attempt < env.aiMaxRetries) {
        await sleep(env.aiRetryBaseDelayMs * 2 ** attempt);
      }
    }
  }

  throw lastError;
}

/**
 * Runs AI extraction over all parsed CSV rows in batches, normalizes each
 * result against the CRM schema, and reports progress via an optional callback
 * so the HTTP layer can stream progress to the client.
 *
 * @param {Array<Record<string,string>>} rows raw CSV rows (original headers)
 * @param {(progress: {batchIndex:number, totalBatches:number, processedRows:number, totalRows:number}) => void} [onProgress]
 */
async function extractCrmRecords(rows, onProgress) {
  const indexed = rows.map((fields, index) => ({ index, fields }));
  const batches = chunk(indexed, env.aiBatchSize);

  const imported = [];
  const skipped = [];
  const batchReports = [];

  for (let b = 0; b < batches.length; b += 1) {
    const batch = batches[b];
    try {
      const { resultsByIndex, retries } = await callModelForBatch(batch);

      for (const row of batch) {
        const item = resultsByIndex.get(row.index);
        if (!item || item.skip) {
          skipped.push({
            row: row.fields,
            reason: item && item.reason ? item.reason : 'No email or mobile number found on this lead.',
          });
          continue;
        }
        const { record, skipped: wasSkipped, reason } = normalizeRecord(item.fields);
        if (wasSkipped) {
          skipped.push({ row: row.fields, reason });
        } else {
          imported.push(record);
        }
      }

      batchReports.push({ batchIndex: b, status: 'success', retries, rows: batch.length });
    } catch (err) {
      logger.error(`Batch ${b} failed after ${env.aiMaxRetries + 1} attempts: ${err.message}`);
      for (const row of batch) {
        skipped.push({ row: row.fields, reason: 'AI extraction failed for this batch after retries.' });
      }
      batchReports.push({ batchIndex: b, status: 'failed', retries: env.aiMaxRetries, rows: batch.length });
    }

    if (typeof onProgress === 'function') {
      onProgress({
        batchIndex: b,
        totalBatches: batches.length,
        processedRows: Math.min((b + 1) * env.aiBatchSize, rows.length),
        totalRows: rows.length,
      });
    }
  }

  return {
    imported,
    skipped,
    totalImported: imported.length,
    totalSkipped: skipped.length,
    totalRows: rows.length,
    batches: batchReports,
    fields: CRM_FIELDS,
  };
}

module.exports = { extractCrmRecords };
