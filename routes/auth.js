const express = require('express');
const { register, login, currentSession, changePassword, createReceptionist } = require('../controllers/auth');
const { requireAuth } = require('../middlewares/auth');

const router = express.Router();

router.post('/register', async (req, res, next) => {
  try {
    res.status(201).json(await register(req.body || {}));
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    res.json(await login(req.body || {}));
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    res.json(await currentSession(req.auth.sub));
  } catch (error) {
    next(error);
  }
});

router.post('/password', requireAuth, async (req, res, next) => {
  try {
    res.json(await changePassword(req.auth.sub, req.body || {}));
  } catch (error) {
    next(error);
  }
});

router.post('/staff', requireAuth, async (req, res, next) => {
  try {
    res.status(201).json(await createReceptionist(req.auth, req.body || {}));
  } catch (error) {
    next(error);
  }
});

module.exports = { router };
