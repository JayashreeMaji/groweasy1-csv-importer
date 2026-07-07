const multer = require('multer');
const logger = require('../utils/logger');

class AppError extends Error {
  constructor(message, statusCode = 400, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    // We may be mid-stream (NDJSON progress endpoint); just end the response.
    logger.error('Error after headers sent:', err.message);
    return res.end();
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'CSV file is too large.'
        : `Upload error: ${err.message}`;
    return res.status(400).json({ error: message });
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    logger.error(err.stack || err.message);
  } else {
    logger.warn(err.message);
  }

  return res.status(statusCode).json({
    error: err.message || 'Something went wrong on the server.',
    details: err.details,
  });
}

function notFoundHandler(req, res) {
  res.status(404).json({ error: `No route for ${req.method} ${req.originalUrl}` });
}

module.exports = { errorHandler, notFoundHandler, AppError };
