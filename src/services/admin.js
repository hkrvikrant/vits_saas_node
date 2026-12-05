const { Op } = require('sequelize');
const {
  sequelize,
  Organization,
  Branch,
  User,
  Customer,
  Plan,
  Subscription,
  ActivityLog,
} = require('../models');
const { httpError } = require('../utils/httpError');
const {
  normalizeEmail,
  normalizePhone,
  assertPassword,
  assertName,
} = require('../utils/identifiers');
const { hashPassword } = require('../utils/password');
const { record, todayInKolkata, shiftDays } = require('./activity');

const ROLES = ['owner', 'receptionist', 'super_admin'];

function requireSuperAdmin(auth) {
  if (!auth || auth.role !== 'super_admin') {
    throw httpError(403, 'forbidden', 'Only a super admin can do that.');
  }
}
const ROLE_LABEL = { owner: 'owner', receptionist: 'receptionist', super_admin: 'super admin' };

function presentUser(user) {
  const organization = user.Organization;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    status: user.status,
    organization: organization
      ? {
          id: organization.id,
          name: organization.name,
          industryCode: organization.industryCode,
        }
      : null,
  };
}

function presentLog(entry) {
  return {
    id: entry.id,
    action: entry.action,
    summary: entry.summary,
    actorName: entry.actorName,
    actorRole: entry.actorRole,
    entityType: entry.entityType,
    entityId: entry.entityId,
    createdAt: entry.createdAt,
    organization: entry.Organization
      ? { id: entry.Organization.id, name: entry.Organization.name }
      : null,
  };
}

async function platformHome() {
  let organization = await Organization.findOne({ where: { industryCode: 'platform' } });
  if (!organization) {
    organization = await Organization.create({ name: 'Vits', industryCode: 'platform' });
    await Branch.create({ organizationId: organization.id, name: 'Vits', isPrimary: true });
  }
  const branch = await Branch.findOne({
    where: { organizationId: organization.id },
    order: [['isPrimary', 'DESC']],
  });
  return { organization, branch };
}

async function findUser(id) {
  if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/i.test(id)) {
    throw httpError(404, 'not_found', 'That user was not found.');
  }
  const user = await User.unscoped().findOne({ where: { id }, include: [Organization] });
  if (!user) {
    throw httpError(404, 'not_found', 'That user was not found.');
  }
  return user;
}

async function gymOrganizations() {
  return Organization.findAll({
    where: { industryCode: { [Op.ne]: 'platform' } },
    order: [['createdAt', 'DESC']],
  });
}

async function listOrganizations(auth) {
  requireSuperAdmin(auth);
  const rows = await gymOrganizations();
  return {
    organizations: rows.map((organization) => ({
      id: organization.id,
      name: organization.name,
      industryCode: organization.industryCode,
      status: organization.status,
    })),
  };
}

async function stats(auth) {
  requireSuperAdmin(auth);
  const gyms = await gymOrganizations();
  const users = await User.findAll({ attributes: ['role', 'status'] });
  const counts = { total: users.length, active: 0, inactive: 0, owner: 0, receptionist: 0, super_admin: 0 };
  users.forEach((user) => {
    if (user.status === 'active') {
      counts.active += 1;
    } else {
      counts.inactive += 1;
    }
    if (Object.prototype.hasOwnProperty.call(counts, user.role)) {
      counts[user.role] += 1;
    }
  });

  const [rows] = await sequelize.query(`
    SELECT o.id,
      (SELECT COUNT(*)::int FROM customers c WHERE c.organization_id = o.id) AS members,
      (SELECT COUNT(*)::int FROM plans p WHERE p.organization_id = o.id) AS plans,
      (SELECT COUNT(*)::int FROM subscriptions s WHERE s.organization_id = o.id AND s.status = 'active') AS subscriptions
    FROM organizations o
    WHERE o.industry_code <> 'platform'
  `);
  const byId = new Map(rows.map((row) => [row.id, row]));

  return {
    stats: {
      gyms: gyms.length,
      users: counts,
      members: await Customer.count(),
      plans: await Plan.count(),
      activeSubscriptions: await Subscription.count({ where: { status: 'active' } }),
      gymList: gyms.map((organization) => {
        const row = byId.get(organization.id) || {};
        return {
          id: organization.id,
          name: organization.name,
          status: organization.status,
          members: Number(row.members || 0),
          plans: Number(row.plans || 0),
          activeSubscriptions: Number(row.subscriptions || 0),
        };
      }),
    },
  };
}

async function listUsers(auth, query) {
  requireSuperAdmin(auth);
  const where = {};
  if (query.role && ROLES.includes(query.role)) {
    where.role = query.role;
  }
  if (query.status === 'inactive' || query.status === 'active') {
    where.status = query.status;
  }
  if (query.organizationId) {
    if (!/^[0-9a-f-]{36}$/i.test(query.organizationId)) {
      throw httpError(400, 'invalid_gym', 'Choose a valid gym.');
    }
    where.organizationId = query.organizationId;
  }
  const users = await User.findAll({
    where,
    include: [Organization],
    order: [['createdAt', 'DESC']],
    limit: 100,
  });
  return { users: users.map(presentUser) };
}

async function getUser(auth, id) {
  requireSuperAdmin(auth);
  return { user: presentUser(await findUser(id)) };
}

async function placeForRole(role, input) {
  if (role === 'super_admin') {
    const home = await platformHome();
    return { organizationId: home.organization.id, branchId: home.branch ? home.branch.id : null, organization: home.organization };
  }
  if (input.organizationId) {
    const organization = await Organization.findByPk(input.organizationId);
    if (!organization || organization.industryCode === 'platform') {
      throw httpError(404, 'not_found', 'That gym was not found.');
    }
    const branch = await Branch.findOne({
      where: { organizationId: organization.id },
      order: [['isPrimary', 'DESC']],
    });
    return { organizationId: organization.id, branchId: branch ? branch.id : null, organization };
  }
  if (role === 'owner' && input.organizationName) {
    const organization = await Organization.create({
      name: assertName(input.organizationName, 'Gym name'),
      industryCode: 'gym',
    });
    const branch = await Branch.create({
      organizationId: organization.id,
      name: organization.name,
      isPrimary: true,
    });
    return { organizationId: organization.id, branchId: branch.id, organization };
  }
  throw httpError(400, 'invalid_gym', 'Choose a gym for this user.');
}

function roleOf(value) {
  if (!ROLES.includes(value)) {
    throw httpError(400, 'invalid_role', 'Role must be owner, receptionist, or super admin.');
  }
  return value;
}

async function assertContactFree(email, phone, exceptId) {
  const existing = await User.findOne({
    where: {
      [Op.or]: [{ email }, { phone }],
      ...(exceptId ? { id: { [Op.ne]: exceptId } } : {}),
    },
  });
  if (!existing) {
    return;
  }
  if (existing.email === email) {
    throw httpError(409, 'email_taken', 'An account with this email already exists.');
  }
  throw httpError(409, 'phone_taken', 'An account with this phone number already exists.');
}

async function assertSuperAdminRemains(user, nextRole, nextStatus) {
  const leaving = user.role === 'super_admin' && user.status === 'active'
    && (nextRole !== 'super_admin' || nextStatus !== 'active');
  if (!leaving) {
    return;
  }
  const others = await User.count({
    where: { role: 'super_admin', status: 'active', id: { [Op.ne]: user.id } },
  });
  if (others === 0) {
    throw httpError(400, 'last_admin', 'Keep at least one active super admin.');
  }
}

async function createUser(auth, input) {
  requireSuperAdmin(auth);
  const role = roleOf(input.role);
  const name = assertName(input.name, 'Name');
  const email = normalizeEmail(input.email);
  const phone = normalizePhone(input.phone);
  const password = assertPassword(input.password);
  await assertContactFree(email, phone);
  const place = await placeForRole(role, input);
  const user = await User.create({
    organizationId: place.organizationId,
    branchId: place.branchId,
    name,
    email,
    phone,
    passwordHash: await hashPassword(password),
    role,
  });
  user.Organization = place.organization;
  await record(
    { userId: auth.sub, role: auth.role, organizationId: place.organizationId },
    {
      action: 'user.create',
      entityType: 'user',
      entityId: user.id,
      organizationId: place.organizationId,
      summary: `Added ${ROLE_LABEL[role]} ${name}`,
    },
  );
  return { user: presentUser(user) };
}

async function updateUser(auth, id, input) {
  requireSuperAdmin(auth);
  const user = await findUser(id);
  if (user.id === auth.sub && input.status === 'inactive') {
    throw httpError(400, 'invalid_user', 'You cannot remove your own access.');
  }
  const nextRole = input.role == null ? user.role : roleOf(input.role);
  const nextStatus = input.status == null ? user.status : input.status;
  if (nextStatus !== 'active' && nextStatus !== 'inactive') {
    throw httpError(400, 'invalid_status', 'Status must be active or inactive.');
  }
  await assertSuperAdminRemains(user, nextRole, nextStatus);

  if (input.name != null) {
    user.name = assertName(input.name, 'Name');
  }
  const email = input.email != null ? normalizeEmail(input.email) : user.email;
  const phone = input.phone != null ? normalizePhone(input.phone) : user.phone;
  if (email !== user.email || phone !== user.phone) {
    await assertContactFree(email, phone, user.id);
    user.email = email;
    user.phone = phone;
  }
  if (input.password) {
    user.passwordHash = await hashPassword(assertPassword(input.password));
  }
  if (nextRole !== user.role || input.organizationId || input.organizationName) {
    const currentGym = user.Organization && user.Organization.industryCode !== 'platform'
      ? user.organizationId
      : undefined;
    const place = await placeForRole(nextRole, {
      organizationId: input.organizationId || currentGym,
      organizationName: input.organizationName,
    });
    user.organizationId = place.organizationId;
    user.branchId = place.branchId;
    user.Organization = place.organization;
  }
  const previousRole = user.previous('role') || user.role;
  user.role = nextRole;
  user.status = nextStatus;
  await user.save();
  const saved = await findUser(user.id);
  const summary = input.password
    ? `Reset the password for ${saved.name}`
    : previousRole !== saved.role
      ? `Changed ${saved.name} from ${ROLE_LABEL[previousRole] || previousRole} to ${ROLE_LABEL[saved.role]}`
      : `Updated ${saved.name}`;
  await record(
    { userId: auth.sub, role: auth.role, organizationId: saved.organizationId },
    {
      action: 'user.update',
      entityType: 'user',
      entityId: saved.id,
      organizationId: saved.organizationId,
      summary,
    },
  );
  return { user: presentUser(saved) };
}

async function removeUser(auth, id) {
  requireSuperAdmin(auth);
  const user = await findUser(id);
  if (user.id === auth.sub) {
    throw httpError(400, 'invalid_user', 'You cannot remove your own access.');
  }
  await assertSuperAdminRemains(user, user.role, 'inactive');
  user.status = 'inactive';
  await user.save();
  await record(
    { userId: auth.sub, role: auth.role, organizationId: user.organizationId },
    {
      action: 'user.remove',
      entityType: 'user',
      entityId: user.id,
      organizationId: user.organizationId,
      summary: `Removed access for ${user.name}`,
    },
  );
  return { user: presentUser(user) };
}

function dateRange(query) {
  const today = todayInKolkata();
  const from = query.from || shiftDays(today, -29);
  const to = query.to || today;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || from > to) {
    throw httpError(400, 'invalid_date', 'Choose a valid date range.');
  }
  return { from, to };
}

async function activity(auth, query) {
  requireSuperAdmin(auth);
  const range = dateRange(query);
  const where = {
    [Op.and]: sequelize.where(
      sequelize.literal(`(timezone('Asia/Kolkata', "ActivityLog"."created_at"))::date`),
      { [Op.between]: [range.from, range.to] },
    ),
  };
  if (query.organizationId && /^[0-9a-f-]{36}$/i.test(query.organizationId)) {
    where.organizationId = query.organizationId;
  }
  const entries = await ActivityLog.findAll({
    where,
    include: [Organization],
    order: [['createdAt', 'DESC']],
    limit: 100,
  });
  return { from: range.from, to: range.to, entries: entries.map(presentLog) };
}

async function report(auth, query) {
  requireSuperAdmin(auth);
  const range = dateRange(query);
  const [byAction] = await sequelize.query(
    `
      SELECT action, COUNT(*)::int AS count
      FROM activity_logs
      WHERE (timezone('Asia/Kolkata', created_at))::date BETWEEN :from AND :to
      GROUP BY action
      ORDER BY count DESC, action ASC
    `,
    { replacements: range },
  );
  const [byOrganization] = await sequelize.query(
    `
      SELECT o.id, o.name, COUNT(a.id)::int AS count
      FROM activity_logs a
      LEFT JOIN organizations o ON o.id = a.organization_id
      WHERE (timezone('Asia/Kolkata', a.created_at))::date BETWEEN :from AND :to
      GROUP BY o.id, o.name
      ORDER BY count DESC, o.name ASC
    `,
    { replacements: range },
  );
  const listed = await activity(auth, query);
  return {
    report: {
      from: range.from,
      to: range.to,
      byAction: byAction.map((row) => ({ action: row.action, count: Number(row.count) })),
      byOrganization: byOrganization.map((row) => ({
        id: row.id,
        name: row.name || 'Platform',
        count: Number(row.count),
      })),
      entries: listed.entries,
    },
  };
}

module.exports = {
  listOrganizations,
  stats,
  listUsers,
  getUser,
  createUser,
  updateUser,
  removeUser,
  activity,
  report,
  platformHome,
};
