const Papa = require('papaparse');
const { AppError } = require('../middleware/errorHandler');

/**
 * Parses a raw CSV buffer/string into header names + row objects.
 * Column names are NOT assumed to match any fixed schema -- whatever
 * headers the source file has are preserved as-is and handed to the
 * AI extraction step to map.
 *
 * @param {Buffer|string} fileContent
 * @returns {{ headers: string[], rows: Array<Record<string, string>> }}
 */
function parseCsv(fileContent) {
  const text = Buffer.isBuffer(fileContent) ? fileContent.toString('utf-8') : fileContent;

  const result = Papa.parse(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (h) => (h ? h.trim() : h),
    dynamicTyping: false,
  });

  if (result.errors && result.errors.length > 0) {
    const fatal = result.errors.filter((e) => e.type !== 'FieldMismatch');
    if (fatal.length > 0) {
      throw new AppError(`Could not parse CSV: ${fatal[0].message}`, 422);
    }
  }

  const headers = result.meta.fields || [];
  if (headers.length === 0) {
    throw new AppError('CSV file has no header row / no detectable columns.', 422);
  }

  const rows = result.data.filter((row) =>
    Object.values(row).some((v) => v !== null && v !== undefined && String(v).trim() !== '')
  );

  if (rows.length === 0) {
    throw new AppError('CSV file has a header row but no data rows.', 422);
  }

  return { headers, rows };
}

module.exports = { parseCsv };
