const express = require('express');
const customers = require('../controllers/customers');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);
router.get('/', customers.list);
router.post('/', customers.create);
router.get('/:id', customers.get);
router.patch('/:id', customers.update);

module.exports = { router };
