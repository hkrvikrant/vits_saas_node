const { router: authRouter } = require('./auth');
const { router: industriesRouter } = require('./industries');

function mountRoutes(app) {
  app.use('/api/v1/industries', industriesRouter);
  app.use('/api/v1/auth', authRouter);
}

module.exports = { mountRoutes };
