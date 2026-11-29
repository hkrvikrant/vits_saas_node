const plans = require('../services/plans');

async function list(req, res, next) {
  try {
    res.json(await plans.list(req.auth, req.query));
  } catch (error) {
    next(error);
  }
}

async function get(req, res, next) {
  try {
    res.json(await plans.get(req.auth, req.params.id));
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    res.status(201).json(await plans.create(req.auth, req.body || {}));
  } catch (error) {
    next(error);
  }
}

async function update(req, res, next) {
  try {
    res.json(await plans.update(req.auth, req.params.id, req.body || {}));
  } catch (error) {
    next(error);
  }
}

module.exports = { list, get, create, update };
