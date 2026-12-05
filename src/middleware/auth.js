const { verifyToken } = require('../utils/tokens');
const { httpError } = require('../utils/httpError');

function requireAuth(req, _res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    next(httpError(401, 'unauthorized', 'Sign in to continue.'));
    return;
  }
  try {
    req.auth = verifyToken(token);
    next();
  } catch (_error) {
    next(httpError(401, 'unauthorized', 'Sign in again.'));
  }
}

function requireSuperAdmin(req, _res, next) {
  if (!req.auth || req.auth.role !== 'super_admin') {
    next(httpError(403, 'forbidden', 'Only a super admin can do that.'));
    return;
  }
  next();
}

module.exports = { requireAuth, requireSuperAdmin };
