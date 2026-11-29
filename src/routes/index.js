const { router: authRouter } = require('./auth');
const { router: industriesRouter } = require('./industries');
const { router: customersRouter } = require('./customers');

function mountRoutes(app) {
  app.use('/api/v1/industries', industriesRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/customers', customersRouter);
}

module.exports = { mountRoutes };
