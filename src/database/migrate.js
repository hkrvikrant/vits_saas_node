const { sequelize } = require('./sequelize');
const initCore = require('./migrations/001-init-core');
const customers = require('./migrations/002-customers');
const plans = require('./migrations/003-plans');
const activityLogs = require('./migrations/004-activity-logs');
const superAdmin = require('./migrations/005-super-admin');

const MIGRATIONS = [
  { name: '001-init-core', up: initCore },
  { name: '002-customers', up: customers },
  { name: '003-plans', up: plans },
  { name: '004-activity-logs', up: activityLogs },
  { name: '005-super-admin', up: superAdmin },
];

async function migrate() {
  await sequelize.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name VARCHAR(255) PRIMARY KEY,
      run_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const [rows] = await sequelize.query('SELECT name FROM schema_migrations');
  const done = new Set(rows.map((row) => row.name));

  for (const migration of MIGRATIONS) {
    if (done.has(migration.name)) {
      continue;
    }
    await sequelize.transaction(async (transaction) => {
      await migration.up(sequelize.getQueryInterface(), transaction);
      await sequelize.query('INSERT INTO schema_migrations (name) VALUES (:name)', {
        replacements: { name: migration.name },
        transaction,
      });
    });
  }
}

module.exports = { migrate };

if (require.main === module) {
  migrate()
    .then(async () => {
      await sequelize.close();
      console.log('Migrations are up to date.');
    })
    .catch(async (error) => {
      console.error(error);
      await sequelize.close();
      process.exit(1);
    });
}
