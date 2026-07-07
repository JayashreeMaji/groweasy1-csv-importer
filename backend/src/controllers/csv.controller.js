const { parseCsv } = require('../services/csvParser.service');
const { extractCrmRecords } = require('../services/aiExtraction.service');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

const MAX_ROWS_PER_REQUEST = 5000;

/**
 * POST /api/csv/preview
 * multipart/form-data, field "file". Parses the CSV and returns it as-is
 * (original headers, original values). No AI calls happen here.
 */
function previewCsv(req, res, next) {
  try {
    if (!req.file) {
      throw new AppError('No file uploaded. Attach a CSV under the "file" field.', 400);
    }
    const { headers, rows } = parseCsv(req.file.buffer);

    if (rows.length > MAX_ROWS_PER_REQUEST) {
      throw new AppError(
        `This CSV has ${rows.length} rows, which is above the ${MAX_ROWS_PER_REQUEST}-row limit for a single import.`,
        413
      );
    }

    res.json({
      fileName: req.file.originalname,
      headers,
      rows,
      rowCount: rows.length,
    });
  } catch (err) {
    next(err);
  }
}

function validateRowsBody(body) {
  if (!body || !Array.isArray(body.rows) || body.rows.length === 0) {
    throw new AppError('Request body must include a non-empty "rows" array (from /api/csv/preview).', 400);
  }
  if (body.rows.length > MAX_ROWS_PER_REQUEST) {
    throw new AppError(`Cannot import more than ${MAX_ROWS_PER_REQUEST} rows in one request.`, 413);
  }
}

/**
 * POST /api/csv/import
 * JSON body: { rows: [{...originalHeaders}, ...] }
 * Runs AI extraction over every row in batches and returns the full result
 * in a single response. Simpler alternative to the streaming endpoint below.
 */
async function importCsv(req, res, next) {
  try {
    validateRowsBody(req.body);
    const result = await extractCrmRecords(req.body.rows);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/csv/import/stream
 * Same input as importCsv, but streams newline-delimited JSON progress
 * events as each AI batch completes, then a final "done" event with the
 * full result. Lets the frontend show a live progress bar during AI
 * processing instead of one long spinner.
 */
async function importCsvStream(req, res, next) {
  try {
    validateRowsBody(req.body);

    res.writeHead(200, {
      'Content-Type': 'application/x-ndjson',
      'Cache-Control': 'no-cache',
      'Transfer-Encoding': 'chunked',
    });

    const writeEvent = (event) => {
      res.write(`${JSON.stringify(event)}\n`);
    };

    const result = await extractCrmRecords(req.body.rows, (progress) => {
      writeEvent({ type: 'progress', ...progress });
    });

    writeEvent({ type: 'done', result });
    res.end();
  } catch (err) {
    if (res.headersSent) {
      logger.error('Streaming import failed mid-stream:', err.message);
      res.write(`${JSON.stringify({ type: 'error', error: err.message })}\n`);
      return res.end();
    }
    next(err);
  }
}

module.exports = { previewCsv, importCsv, importCsvStream };
