const express = require('express');
const industries = require('../controllers/industries');

const router = express.Router();

router.get('/', industries.list);

module.exports = { router };
