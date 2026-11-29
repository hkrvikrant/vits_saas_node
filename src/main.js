const env = require('./config/env');
const { createApp } = require('./app');
const { sequelize } = require('./database/sequelize');
const { migrate } = require('./database/migrate');

async function start() {
  await migrate();
  await sequelize.authenticate();
  const app = createApp();
  const server = app.listen(env.port, env.host, () => {
    console.log(`Vits API listening on ${env.host}:${env.port}`);
  });

  function shutdown(signal) {
    console.log(`${signal} received, closing the API`);
    server.close(async () => {
      try {
        await sequelize.close();
      } finally {
        process.exit(0);
      }
    });
    setTimeout(() => process.exit(1), 10000).unref();
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
