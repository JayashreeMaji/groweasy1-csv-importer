const express = require('express');
const upload = require('../middleware/upload');
const { previewCsv, importCsv, importCsvStream } = require('../controllers/csv.controller');

const router = express.Router();

router.post('/preview', upload.single('file'), previewCsv);
router.post('/import', express.json({ limit: '10mb' }), importCsv);
router.post('/import/stream', express.json({ limit: '10mb' }), importCsvStream);

module.exports = router;
