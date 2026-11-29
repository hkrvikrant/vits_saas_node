const INDUSTRIES = {
  gym: {
    code: 'gym',
    available: true,
    labels: {
      customer: 'Member',
      plan: 'Membership',
      subscription: 'Membership',
    },
  },
  salon: { code: 'salon', available: false, labels: { customer: 'Client', plan: 'Service', subscription: 'Package' } },
  pg: { code: 'pg', available: false, labels: { customer: 'Tenant', plan: 'Rent', subscription: 'Stay' } },
  library: { code: 'library', available: false, labels: { customer: 'Reader', plan: 'Card', subscription: 'Card' } },
  clinic: { code: 'clinic', available: false, labels: { customer: 'Patient', plan: 'Visit', subscription: 'Package' } },
};

function listIndustries() {
  return Object.values(INDUSTRIES);
}

function requirePack(code) {
  const pack = INDUSTRIES[code];
  if (!pack || !pack.available) {
    const error = new Error('This industry is not available yet.');
    error.status = 400;
    error.code = 'industry_unavailable';
    throw error;
  }
  return pack;
}

module.exports = { listIndustries, requirePack };
