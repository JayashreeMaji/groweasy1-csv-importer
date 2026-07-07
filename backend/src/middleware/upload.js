const multer = require('multer');
const env = require('../config/env');

const ALLOWED_MIME = new Set([
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'text/plain',
  'application/octet-stream', // some browsers/OSes send this for .csv
]);

function fileFilter(req, file, cb) {
  const isCsvExtension = /\.csv$/i.test(file.originalname || '');
  if (isCsvExtension || ALLOWED_MIME.has(file.mimetype)) {
    return cb(null, true);
  }
  return cb(new Error('Only .csv files are supported.'));
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: env.maxUploadMb * 1024 * 1024 },
  fileFilter,
});

module.exports = upload;
