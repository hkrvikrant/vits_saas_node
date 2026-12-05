const express = require('express');
const admin = require('../controllers/admin');
const { requireAuth, requireSuperAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth, requireSuperAdmin);
router.get('/stats', admin.stats);
router.get('/organizations', admin.organizations);
router.get('/users', admin.users);
router.post('/users', admin.createUser);
router.get('/users/:id', admin.user);
router.patch('/users/:id', admin.updateUser);
router.delete('/users/:id', admin.removeUser);
router.get('/activity', admin.activity);
router.get('/reports/activity', admin.report);

module.exports = { router };
