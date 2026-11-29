const auth = require('../services/auth');

async function register(req, res, next) {
  try {
    res.status(201).json(await auth.register(req.body || {}));
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    res.json(await auth.login(req.body || {}));
  } catch (error) {
    next(error);
  }
}

async function me(req, res, next) {
  try {
    res.json(await auth.currentSession(req.auth.sub));
  } catch (error) {
    next(error);
  }
}

async function password(req, res, next) {
  try {
    res.json(await auth.changePassword(req.auth.sub, req.body || {}));
  } catch (error) {
    next(error);
  }
}

async function staff(req, res, next) {
  try {
    res.status(201).json(await auth.createReceptionist(req.auth, req.body || {}));
  } catch (error) {
    next(error);
  }
}

module.exports = { register, login, me, password, staff };
