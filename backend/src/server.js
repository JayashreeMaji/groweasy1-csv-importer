const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const logger = require('./utils/logger');
const csvRoutes = require('./routes/csv.routes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();

app.use(
  cors({
    origin: env.frontendOrigin === '*' ? true : env.frontendOrigin.split(',').map((o) => o.trim()),
  })
);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'groweasy-csv-importer-backend' });
});

app.use('/api/csv', csvRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(env.port, () => {
  logger.info(`GrowEasy CSV importer backend listening on port ${env.port}`);
});
