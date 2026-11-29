const { listIndustries } = require('../services/industries');

function list(_req, res) {
  res.json({ industries: listIndustries() });
}

module.exports = { list };
