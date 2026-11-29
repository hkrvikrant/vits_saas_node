const path = require('path');
const { databaseFromEnv } = require('./database');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required. Set it in the server environment or in .env.`);
  }
  return value;
}

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = required('JWT_SECRET');

if (nodeEnv === 'production' && (jwtSecret.length < 32 || jwtSecret.startsWith('replace-with'))) {
  throw new Error('Set a real JWT_SECRET of at least 32 characters before production.');
}

const port = Number(process.env.PORT || 4000);
if (!Number.isInteger(port) || port <= 0) {
  throw new Error('PORT must be a positive number.');
}

module.exports = {
  nodeEnv,
  host: process.env.HOST || '0.0.0.0',
  port,
  database: databaseFromEnv(process.env),
  databaseSsl: process.env.DATABASE_SSL === 'true',
  jwtSecret,
};
