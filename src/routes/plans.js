const express = require('express');
const plans = require('../controllers/plans');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);
router.get('/', plans.list);
router.post('/', plans.create);
router.get('/:id', plans.get);
router.patch('/:id', plans.update);

module.exports = { router };
