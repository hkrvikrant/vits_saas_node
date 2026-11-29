const env = require('./config/env');
const { createApp } = require('./app');
const { sequelize } = require('./db/sequelize');
const { migrate } = require('./db/migrate');

async function start() {
  await migrate();
  await sequelize.authenticate();
  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Vits API listening on ${env.port}`);
  });
}

start().catch((error) => {
  console.error(error);
  process.exit(1);
});
