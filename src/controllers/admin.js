const admin = require('../services/admin');

async function organizations(req, res, next) {
  try {
    res.json(await admin.listOrganizations(req.auth));
  } catch (error) {
    next(error);
  }
}

async function stats(req, res, next) {
  try {
    res.json(await admin.stats(req.auth));
  } catch (error) {
    next(error);
  }
}

async function users(req, res, next) {
  try {
    res.json(await admin.listUsers(req.auth, req.query));
  } catch (error) {
    next(error);
  }
}

async function user(req, res, next) {
  try {
    res.json(await admin.getUser(req.auth, req.params.id));
  } catch (error) {
    next(error);
  }
}

async function createUser(req, res, next) {
  try {
    res.status(201).json(await admin.createUser(req.auth, req.body || {}));
  } catch (error) {
    next(error);
  }
}

async function updateUser(req, res, next) {
  try {
    res.json(await admin.updateUser(req.auth, req.params.id, req.body || {}));
  } catch (error) {
    next(error);
  }
}

async function removeUser(req, res, next) {
  try {
    res.json(await admin.removeUser(req.auth, req.params.id));
  } catch (error) {
    next(error);
  }
}

async function activity(req, res, next) {
  try {
    res.json(await admin.activity(req.auth, req.query));
  } catch (error) {
    next(error);
  }
}

async function report(req, res, next) {
  try {
    res.json(await admin.report(req.auth, req.query));
  } catch (error) {
    next(error);
  }
}

module.exports = {
  organizations,
  stats,
  users,
  user,
  createUser,
  updateUser,
  removeUser,
  activity,
  report,
};
