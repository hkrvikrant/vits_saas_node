const express = require('express');
const auth = require('../controllers/auth');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.post('/register', auth.register);
router.post('/login', auth.login);
router.get('/me', requireAuth, auth.me);
router.post('/password', requireAuth, auth.password);
router.post('/staff', requireAuth, auth.staff);

module.exports = { router };
