const { Plan } = require('../models');
const { requirePack } = require('./industries');
const { httpError } = require('../utils/httpError');
const { assertName } = require('../utils/identifiers');
const { PERIOD_MONTHS } = require('./subscriptions');
const { record } = require('./activity');

function planLabel(auth) {
  return requirePack(auth.industryCode).labels.plan.toLowerCase();
}

function requireOwner(auth) {
  if (auth.role === 'super_admin') {
    throw httpError(403, 'forbidden', 'A gym account is required for members and memberships.');
  }
  if (auth.role !== 'owner') {
    throw httpError(403, 'forbidden', `Only the owner can change a ${planLabel(auth)}.`);
  }
}

function requireGymStaff(auth) {
  if (auth.role === 'super_admin') {
    throw httpError(403, 'forbidden', 'A gym account is required for members and memberships.');
  }
}

function money(value, label) {
  const amount = typeof value === 'number' ? value : Number(String(value ?? '').trim());
  if (!Number.isFinite(amount) || amount < 0 || amount > 10000000) {
    throw httpError(400, 'invalid_price', `Enter a valid ${label}.`);
  }
  return amount.toFixed(2);
}

function periodOf(value) {
  if (!Object.prototype.hasOwnProperty.call(PERIOD_MONTHS, value)) {
    throw httpError(400, 'invalid_period', 'Choose monthly, quarterly, half-yearly, or yearly.');
  }
  return value;
}

function present(plan) {
  return {
    id: plan.id,
    name: plan.name,
    billingType: plan.billingType,
    period: plan.period,
    price: plan.price,
    taxRate: plan.taxRate,
    status: plan.status,
  };
}

async function findInOrg(auth, id) {
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) {
    throw httpError(404, 'not_found', `That ${planLabel(auth)} was not found.`);
  }
  const plan = await Plan.findOne({ where: { id, organizationId: auth.organizationId } });
  if (!plan) {
    throw httpError(404, 'not_found', `That ${planLabel(auth)} was not found.`);
  }
  return plan;
}

async function list(auth, query) {
  requireGymStaff(auth);
  const where = { organizationId: auth.organizationId };
  if (query.status === 'inactive') {
    where.status = 'inactive';
  } else if (query.status !== 'all') {
    where.status = 'active';
  }
  const plans = await Plan.findAll({ where, order: [['createdAt', 'DESC']] });
  return { plans: plans.map(present) };
}

async function create(auth, input) {
  requireOwner(auth);
  const taxRate = input.taxRate == null || input.taxRate === '' ? '0.00' : money(input.taxRate, 'tax rate');
  if (Number(taxRate) > 100) {
    throw httpError(400, 'invalid_price', 'Enter a valid tax rate.');
  }
  const plan = await Plan.create({
    organizationId: auth.organizationId,
    name: assertName(input.name, 'Name'),
    billingType: 'recurring',
    period: periodOf(input.period),
    price: money(input.price, 'price'),
    taxRate,
  });
  await record(auth, {
    action: 'plan.create',
    entityType: 'plan',
    entityId: plan.id,
    summary: `Added ${planLabel(auth)} ${plan.name}`,
  });
  return { plan: present(plan) };
}

async function update(auth, id, input) {
  requireOwner(auth);
  const plan = await findInOrg(auth, id);
  if (input.name != null) {
    plan.name = assertName(input.name, 'Name');
  }
  if (input.period != null) {
    plan.period = periodOf(input.period);
  }
  if (input.price != null) {
    plan.price = money(input.price, 'price');
  }
  if (input.taxRate != null) {
    plan.taxRate = money(input.taxRate, 'tax rate');
    if (Number(plan.taxRate) > 100) {
      throw httpError(400, 'invalid_price', 'Enter a valid tax rate.');
    }
  }
  if (input.status != null) {
    if (input.status !== 'active' && input.status !== 'inactive') {
      throw httpError(400, 'invalid_status', 'Status must be active or inactive.');
    }
    plan.status = input.status;
  }
  await plan.save();
  await record(auth, {
    action: 'plan.update',
    entityType: 'plan',
    entityId: plan.id,
    summary: `Updated ${planLabel(auth)} ${plan.name}`,
  });
  return { plan: present(plan) };
}

async function get(auth, id) {
  requireGymStaff(auth);
  return { plan: present(await findInOrg(auth, id)) };
}

module.exports = { list, get, create, update };
