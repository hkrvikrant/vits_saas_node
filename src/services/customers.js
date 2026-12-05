const { Op } = require('sequelize');
const { sequelize, Customer, GymProfile, Subscription, Plan } = require('../models');
const { requirePack } = require('./industries');
const { assignPlan } = require('./subscriptions');
const { record } = require('./activity');
const { httpError } = require('../utils/httpError');
const { assertName, normalizePhone } = require('../utils/identifiers');

function personLabel(auth) {
  return requirePack(auth.industryCode).labels.customer.toLowerCase();
}

function requireGymStaff(auth) {
  if (auth.role === 'super_admin') {
    throw httpError(403, 'forbidden', 'A gym account is required for members and memberships.');
  }
}

function optionalName(value, label) {
  if (value == null || String(value).trim() === '') {
    return null;
  }
  return assertName(value, label);
}

function optionalPhone(value) {
  if (value == null || value === '') {
    return null;
  }
  return normalizePhone(value);
}

function optionalPhoto(value) {
  if (value == null || value === '') {
    return null;
  }
  if (typeof value !== 'string' || value.trim().length > 500) {
    throw httpError(400, 'invalid_photo', 'Photo address is too long.');
  }
  return value.trim();
}

function likeTerm(value) {
  return `%${value.replace(/[\\%_]/g, (char) => `\\${char}`)}%`;
}

function presentSubscription(customer) {
  const rows = customer.Subscriptions || [];
  const chosen = rows.find((row) => row.status === 'active');
  if (!chosen || !chosen.Plan) {
    return null;
  }
  return {
    id: chosen.id,
    status: chosen.status,
    startsOn: chosen.startsOn,
    endsOn: chosen.endsOn,
    plan: {
      id: chosen.Plan.id,
      name: chosen.Plan.name,
      period: chosen.Plan.period,
      price: chosen.Plan.price,
    },
  };
}

function present(customer) {
  const profile = customer.GymProfile;
  return {
    id: customer.id,
    name: customer.name,
    phone: customer.phone,
    photoUrl: customer.photoUrl,
    status: customer.status,
    profile: profile
      ? {
          emergencyContactName: profile.emergencyContactName,
          emergencyContactPhone: profile.emergencyContactPhone,
          trainerName: profile.trainerName,
        }
      : null,
    subscription: presentSubscription(customer),
  };
}

const customerInclude = [GymProfile, { model: Subscription, include: [Plan] }];

async function findInOrg(auth, id) {
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) {
    throw httpError(404, 'not_found', `That ${personLabel(auth)} was not found.`);
  }
  const customer = await Customer.findOne({
    where: { id, organizationId: auth.organizationId },
    include: customerInclude,
  });
  if (!customer) {
    throw httpError(404, 'not_found', `That ${personLabel(auth)} was not found.`);
  }
  return customer;
}

async function list(auth, query) {
  requireGymStaff(auth);
  const where = { organizationId: auth.organizationId };
  if (query.status === 'inactive') {
    where.status = 'inactive';
  } else if (query.status !== 'all') {
    where.status = 'active';
  }

  const term = typeof query.q === 'string' ? query.q.trim() : '';
  if (term) {
    const digits = term.replace(/\D/g, '');
    const matches = [{ name: { [Op.iLike]: likeTerm(term) } }];
    if (digits) {
      matches.push({ phone: { [Op.iLike]: likeTerm(digits) } });
    }
    where[Op.or] = matches;
  }

  const customers = await Customer.findAll({
    where,
    include: customerInclude,
    order: [['createdAt', 'DESC']],
    limit: 50,
  });
  return { customers: customers.map(present) };
}

async function create(auth, input) {
  requireGymStaff(auth);
  const label = personLabel(auth);
  const name = assertName(input.name, 'Name');
  const phone = normalizePhone(input.phone);
  const photoUrl = optionalPhoto(input.photoUrl);
  const profileInput = {
    emergencyContactName: optionalName(input.emergencyContactName, 'Emergency contact'),
    emergencyContactPhone: optionalPhone(input.emergencyContactPhone),
    trainerName: optionalName(input.trainerName, 'Trainer'),
  };

  try {
    const customerId = await sequelize.transaction(async (transaction) => {
      const customer = await Customer.create(
        {
          organizationId: auth.organizationId,
          branchId: auth.branchId || null,
          name,
          phone,
          photoUrl,
        },
        { transaction },
      );
      if (auth.industryCode === 'gym') {
        await GymProfile.create(
          {
            customerId: customer.id,
            organizationId: auth.organizationId,
            ...profileInput,
          },
          { transaction },
        );
      }
      await assignPlan(auth, customer.id, input.planId, transaction);
      return customer.id;
    });
    const customer = present(await findInOrg(auth, customerId));
    await record(auth, {
      action: 'customer.create',
      entityType: 'customer',
      entityId: customer.id,
      summary: `Added ${label} ${customer.name}`,
    });
    return { customer };
  } catch (error) {
    throw mapUnique(error, label);
  }
}

async function get(auth, id) {
  requireGymStaff(auth);
  return { customer: present(await findInOrg(auth, id)) };
}

async function update(auth, id, input) {
  requireGymStaff(auth);
  const label = personLabel(auth);
  const customer = await findInOrg(auth, id);
  if (input.name != null) {
    customer.name = assertName(input.name, 'Name');
  }
  if (input.phone != null) {
    customer.phone = normalizePhone(input.phone);
  }
  if (input.photoUrl !== undefined) {
    customer.photoUrl = optionalPhoto(input.photoUrl);
  }
  if (input.status != null) {
    if (input.status !== 'active' && input.status !== 'inactive') {
      throw httpError(400, 'invalid_status', 'Status must be active or inactive.');
    }
    customer.status = input.status;
  }

  try {
    await customer.save();
    if (auth.industryCode === 'gym') {
      const profile = customer.GymProfile || GymProfile.build({
        customerId: customer.id,
        organizationId: auth.organizationId,
      });
      if (input.emergencyContactName !== undefined) {
        profile.emergencyContactName = optionalName(input.emergencyContactName, 'Emergency contact');
      }
      if (input.emergencyContactPhone !== undefined) {
        profile.emergencyContactPhone = optionalPhone(input.emergencyContactPhone);
      }
      if (input.trainerName !== undefined) {
        profile.trainerName = optionalName(input.trainerName, 'Trainer');
      }
      await profile.save();
    }
    if (input.planId !== undefined) {
      await sequelize.transaction(async (transaction) => {
        await assignPlan(auth, customer.id, input.planId, transaction);
      });
    }
    const updated = present(await findInOrg(auth, customer.id));
    await record(auth, {
      action: 'customer.update',
      entityType: 'customer',
      entityId: updated.id,
      summary: `Updated ${label} ${updated.name}`,
    });
    return { customer: updated };
  } catch (error) {
    throw mapUnique(error, label);
  }
}

function mapUnique(error, label) {
  if (error.name !== 'SequelizeUniqueConstraintError') {
    return error;
  }
  return httpError(409, 'phone_taken', `A ${label} with this phone number already exists.`);
}

module.exports = { list, create, get, update };
