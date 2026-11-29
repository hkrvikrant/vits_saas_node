const test = require('node:test');
const assert = require('node:assert/strict');
const { databaseFromEnv } = require('./database');

test('cPanel-style settings use localhost and the database user separately', () => {
  const database = databaseFromEnv({
    DB_HOST: 'localhost',
    DB_PORT: '5432',
    DB_NAME: 'shreqamw_vits_saas',
    DB_USER: 'shreqamw_vits_saas_usr',
    DB_PASSWORD: 'secret',
  });

  assert.deepEqual(database, {
    host: 'localhost',
    port: 5432,
    database: 'shreqamw_vits_saas',
    username: 'shreqamw_vits_saas_usr',
    password: 'secret',
  });
});

test('a username placed in the host is rejected', () => {
  assert.throws(
    () => databaseFromEnv({
      DATABASE_URL: 'postgres://shreqamw_vits_saas_usr:secret@shreqamw_vits_saas_usr:5432/shreqamw_vits_saas',
    }),
    /database user, not the server/,
  );
});

test('a normal database URL is parsed', () => {
  const database = databaseFromEnv({
    DATABASE_URL: 'postgres://app_user:p%40ss@127.0.0.1:5432/vits_saas',
  });

  assert.equal(database.host, '127.0.0.1');
  assert.equal(database.password, 'p@ss');
  assert.equal(database.database, 'vits_saas');
});
