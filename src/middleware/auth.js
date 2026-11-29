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

module.exports = { requireAuth };
