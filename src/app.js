const express = require('express');
const cors = require('cors');
const { router: authRouter } = require('./modules/auth/routes');
const { listIndustries } = require('./modules/industries/registry');
const { errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '1mb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/v1/industries', (_req, res) => {
    res.json({ industries: listIndustries() });
  });

  app.use('/api/v1/auth', authRouter);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
