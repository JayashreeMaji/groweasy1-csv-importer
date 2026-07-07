const { CRM_FIELDS, ALLOWED_CRM_STATUS, ALLOWED_DATA_SOURCE } = require('./constants');

/** Escapes raw newlines so a value stays safe inside a single CSV row/JSON string. */
function sanitizeMultiline(value) {
  if (typeof value !== 'string') return value;
  return value.replace(/\r\n/g, '\\n').replace(/\r|\n/g, '\\n').trim();
}

function isNonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isParsableDate(value) {
  if (!isNonEmpty(value)) return false;
  const d = new Date(value);
  return !Number.isNaN(d.getTime());
}

/**
 * Normalizes one AI-extracted record against the GrowEasy CRM contract:
 * - keeps only known fields, in canonical order
 * - blanks out invalid enum values instead of rejecting the whole record
 * - clears created_at if it isn't parsable by `new Date()`
 * - escapes newlines in free-text fields
 * - re-checks the "must have email or mobile" rule as a safety net, in case
 *   the model missed it
 *
 * @returns {{record: object, skipped: boolean, reason?: string}}
 */
function normalizeRecord(raw) {
  const record = {};
  for (const field of CRM_FIELDS) {
    const value = raw && raw[field] != null ? String(raw[field]) : '';
    record[field] = sanitizeMultiline(value);
  }

  if (record.crm_status && !ALLOWED_CRM_STATUS.includes(record.crm_status)) {
    record.crm_status = '';
  }
  if (record.data_source && !ALLOWED_DATA_SOURCE.includes(record.data_source)) {
    record.data_source = '';
  }
  if (record.created_at && !isParsableDate(record.created_at)) {
    record.created_at = '';
  }

  const hasEmail = isNonEmpty(record.email);
  const hasMobile = isNonEmpty(record.mobile_without_country_code);

  if (!hasEmail && !hasMobile) {
    return { record, skipped: true, reason: 'No email or mobile number found on this lead.' };
  }

  return { record, skipped: false };
}

module.exports = { normalizeRecord, isNonEmpty, isParsableDate, sanitizeMultiline };
