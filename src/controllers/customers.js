const customers = require('../services/customers');

async function list(req, res, next) {
  try {
    res.json(await customers.list(req.auth, req.query));
  } catch (error) {
    next(error);
  }
}

async function create(req, res, next) {
  try {
    res.status(201).json(await customers.create(req.auth, req.body || {}));
  } catch (error) {
    next(error);
  }
}

async function get(req, res, next) {
  try {
    res.json(await customers.get(req.auth, req.params.id));
  } catch (error) {
    next(error);
  }
}

async function update(req, res, next) {
  try {
    res.json(await customers.update(req.auth, req.params.id, req.body || {}));
  } catch (error) {
    next(error);
  }
}

module.exports = { list, create, get, update };
