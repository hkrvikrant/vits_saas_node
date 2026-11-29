function required(env, name) {
  const value = env[name];
  if (!value) {
    throw new Error(`${name} is required. Set it in the server environment or in .env.`);
  }
  return value;
}

function assertHost(host) {
  if (!host) {
    throw new Error('Database host is missing. On the server set DB_HOST=localhost.');
  }
  if (host.includes('_')) {
    throw new Error(
      `Database host "${host}" is the database user, not the server. In .env set DB_HOST=localhost, DB_USER=${host}, DB_PASSWORD, and DB_NAME to the full database name from the host.`,
    );
  }
}

function databaseFromEnv(env) {
  const hasParts = ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'].some((key) => env[key]);
  if (hasParts) {
    const host = env.DB_HOST || 'localhost';
    const port = Number(env.DB_PORT || 5432);
    if (!Number.isInteger(port) || port <= 0) {
      throw new Error('DB_PORT must be a positive number.');
    }
    assertHost(host);
    return {
      host,
      port,
      database: required(env, 'DB_NAME'),
      username: required(env, 'DB_USER'),
      password: env.DB_PASSWORD ?? '',
    };
  }

  const raw = required(env, 'DATABASE_URL');
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error('DATABASE_URL must look like postgres://USER:PASSWORD@localhost:5432/DATABASE');
  }

  const host = parsed.hostname;
  const port = Number(parsed.port || 5432);
  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  assertHost(host);
  if (!database) {
    throw new Error('DATABASE_URL is missing the database name.');
  }

  return {
    host,
    port,
    database,
    username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
  };
}

module.exports = { databaseFromEnv };
