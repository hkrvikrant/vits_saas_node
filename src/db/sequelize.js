const { Sequelize } = require('sequelize');
const env = require('../config/env');

const sequelize = new Sequelize({
  database: env.database.database,
  username: env.database.username,
  password: env.database.password,
  host: env.database.host,
  port: env.database.port,
  dialect: 'postgres',
  logging: false,
  define: {
    underscored: true,
  },
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  dialectOptions: env.databaseSsl
    ? { ssl: { require: true, rejectUnauthorized: false } }
    : {},
});

module.exports = { sequelize, Sequelize };
