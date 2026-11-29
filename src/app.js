const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const { mountRoutes } = require('./routes');
const { errorHandler, notFound } = require('./middleware/errorHandler');

function createApp() {
  const app = express();
  if (env.nodeEnv === 'production') {
    app.set('trust proxy', 1);
  }
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  mountRoutes(app);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
