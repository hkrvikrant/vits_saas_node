const jwt = require('jsonwebtoken');
const env = require('../config/env');

function signToken(user, organization) {
  return jwt.sign(
    {
      sub: user.id,
      organizationId: user.organizationId,
      branchId: user.branchId,
      role: user.role,
      industryCode: organization.industryCode,
    },
    env.jwtSecret,
    { expiresIn: '7d' },
  );
}

function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

module.exports = { signToken, verifyToken };
