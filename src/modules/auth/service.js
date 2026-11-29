const { Op } = require('sequelize');
const { sequelize, Organization, Branch, User } = require('../../models');
const { requirePack } = require('../industries/registry');
const { httpError } = require('../../lib/httpError');
const {
  normalizeEmail,
  normalizePhone,
  assertPassword,
  assertName,
  loginLookup,
} = require('../../lib/identifiers');
const { hashPassword, verifyPassword } = require('../../lib/password');
const { signToken } = require('../../lib/tokens');

function presentUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
}

function presentOrganization(organization) {
  return {
    id: organization.id,
    name: organization.name,
    industryCode: organization.industryCode,
  };
}

function presentBranch(branch) {
  return {
    id: branch.id,
    name: branch.name,
  };
}

function sessionBody(user, organization, branch, pack, token) {
  const body = {
    user: presentUser(user),
    organization: presentOrganization(organization),
    branch: presentBranch(branch),
    labels: pack.labels,
  };
  if (token) {
    body.token = token;
  }
  return body;
}

async function assertAvailable(email, phone, transaction) {
  const existing = await User.findOne({
    where: { [Op.or]: [{ email }, { phone }] },
    transaction,
  });
  if (!existing) {
    return;
  }
  if (existing.email === email) {
    throw httpError(409, 'email_taken', 'An account with this email already exists.');
  }
  throw httpError(409, 'phone_taken', 'An account with this phone number already exists.');
}

async function register(input) {
  const industryCode = input.industryCode || 'gym';
  const pack = requirePack(industryCode);
  const name = assertName(input.name, 'Name');
  const organizationName = assertName(input.organizationName, 'Gym name');
  const email = normalizeEmail(input.email);
  const phone = normalizePhone(input.phone);
  const password = assertPassword(input.password);

  try {
    return await sequelize.transaction(async (transaction) => {
      await assertAvailable(email, phone, transaction);
      const organization = await Organization.create(
        { name: organizationName, industryCode },
        { transaction },
      );
      const branch = await Branch.create(
        { organizationId: organization.id, name: organizationName, isPrimary: true },
        { transaction },
      );
      const user = await User.create(
        {
          organizationId: organization.id,
          branchId: branch.id,
          name,
          email,
          phone,
          passwordHash: await hashPassword(password),
          role: 'owner',
        },
        { transaction },
      );
      return sessionBody(user, organization, branch, pack, signToken(user, organization));
    });
  } catch (error) {
    throw mapUnique(error);
  }
}

async function login(input) {
  const where = loginLookup(input.identifier);
  const user = await User.unscoped().findOne({ where });
  const passwordMatches = user ? await verifyPassword(input.password || '', user.passwordHash) : false;
  if (!user || user.status !== 'active' || !passwordMatches) {
    throw httpError(401, 'invalid_credentials', 'That email or phone and password do not match.');
  }
  const organization = await Organization.findByPk(user.organizationId);
  const branch = await Branch.findByPk(user.branchId);
  const pack = requirePack(organization.industryCode);
  return sessionBody(user, organization, branch, pack, signToken(user, organization));
}

async function currentSession(userId) {
  const user = await User.findByPk(userId);
  if (!user || user.status !== 'active') {
    throw httpError(401, 'invalid_credentials', 'Sign in again.');
  }
  const organization = await Organization.findByPk(user.organizationId);
  const branch = await Branch.findByPk(user.branchId);
  const pack = requirePack(organization.industryCode);
  return sessionBody(user, organization, branch, pack);
}

async function changePassword(userId, input) {
  const user = await User.unscoped().findByPk(userId);
  if (!user) {
    throw httpError(401, 'invalid_credentials', 'Sign in again.');
  }
  const matches = await verifyPassword(input.currentPassword || '', user.passwordHash);
  if (!matches) {
    throw httpError(401, 'invalid_credentials', 'The current password is incorrect.');
  }
  const newPassword = assertPassword(input.newPassword);
  user.passwordHash = await hashPassword(newPassword);
  await user.save();
  return { updated: true };
}

async function createReceptionist(auth, input) {
  if (auth.role !== 'owner') {
    throw httpError(403, 'forbidden', 'Only the owner can add a receptionist.');
  }
  const name = assertName(input.name, 'Name');
  const email = normalizeEmail(input.email);
  const phone = normalizePhone(input.phone);
  const password = assertPassword(input.password);

  try {
    return await sequelize.transaction(async (transaction) => {
      await assertAvailable(email, phone, transaction);
      const user = await User.create(
        {
          organizationId: auth.organizationId,
          branchId: auth.branchId,
          name,
          email,
          phone,
          passwordHash: await hashPassword(password),
          role: 'receptionist',
        },
        { transaction },
      );
      return { user: presentUser(user) };
    });
  } catch (error) {
    throw mapUnique(error);
  }
}

function mapUnique(error) {
  if (error.name !== 'SequelizeUniqueConstraintError') {
    return error;
  }
  const field = error.errors && error.errors[0] && error.errors[0].path;
  if (field === 'email') {
    return httpError(409, 'email_taken', 'An account with this email already exists.');
  }
  if (field === 'phone') {
    return httpError(409, 'phone_taken', 'An account with this phone number already exists.');
  }
  return httpError(409, 'already_exists', 'This account already exists.');
}

module.exports = {
  register,
  login,
  currentSession,
  changePassword,
  createReceptionist,
};
