const { router: authRouter } = require('./auth');
const { router: industriesRouter } = require('./industries');
const { router: customersRouter } = require('./customers');
const { router: plansRouter } = require('./plans');
const { router: adminRouter } = require('./admin');

function mountRoutes(app) {
  app.use('/api/v1/industries', industriesRouter);
  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/customers', customersRouter);
  app.use('/api/v1/plans', plansRouter);
  app.use('/api/v1/admin', adminRouter);
}

module.exports = { mountRoutes };
