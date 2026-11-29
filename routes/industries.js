const express = require('express');
const { listIndustries } = require('../controllers/industries');

const router = express.Router();

router.get('/', (_req, res) => {
  res.json({ industries: listIndustries() });
});

module.exports = { router };
