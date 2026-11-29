const { Plan, Subscription } = require('../models');
const { httpError } = require('../utils/httpError');

const PERIOD_MONTHS = {
  monthly: 1,
  quarterly: 3,
  half_yearly: 6,
  yearly: 12,
};

function todayInKolkata() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
}

function addMonths(start, months) {
  const date = new Date(`${start}T00:00:00Z`);
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + months);
  if (date.getUTCDate() < day) {
    date.setUTCDate(0);
  }
  return date.toISOString().slice(0, 10);
}

function periodEnd(start, period) {
  const next = addMonths(start, PERIOD_MONTHS[period]);
  const date = new Date(`${next}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

async function assignPlan(auth, customerId, planId, transaction) {
  if (planId == null || planId === '') {
    return;
  }
  if (typeof planId !== 'string' || !/^[0-9a-f-]{36}$/i.test(planId)) {
    throw httpError(404, 'not_found', 'That plan was not found.');
  }
  const plan = await Plan.findOne({
    where: { id: planId, organizationId: auth.organizationId },
    transaction,
  });
  if (!plan) {
    throw httpError(404, 'not_found', 'That plan was not found.');
  }
  if (plan.status !== 'active') {
    throw httpError(400, 'plan_inactive', 'That plan is not active.');
  }

  const current = await Subscription.findOne({
    where: { customerId, organizationId: auth.organizationId, status: 'active' },
    transaction,
  });
  if (current && current.planId === plan.id) {
    return;
  }
  if (current) {
    current.status = 'ended';
    await current.save({ transaction });
  }

  const startsOn = todayInKolkata();
  await Subscription.create(
    {
      organizationId: auth.organizationId,
      customerId,
      planId: plan.id,
      status: 'active',
      startsOn,
      endsOn: periodEnd(startsOn, plan.period),
    },
    { transaction },
  );
}

module.exports = { PERIOD_MONTHS, assignPlan };
