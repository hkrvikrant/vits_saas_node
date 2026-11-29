const bcrypt = require('bcryptjs');

const COST = 10;

function hashPassword(password) {
  return bcrypt.hash(password, COST);
}

function verifyPassword(password, passwordHash) {
  return bcrypt.compare(password, passwordHash);
}

module.exports = { hashPassword, verifyPassword };
