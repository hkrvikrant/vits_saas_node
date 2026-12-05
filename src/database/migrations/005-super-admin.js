const { randomUUID } = require('crypto');

const PASSWORD_HASH = '$2b$10$QIkDMdL31Qukyqtlb4Ut5eK.vw/tLpXuwDfdh/8/idmA4fSCLZQE6';
const EMAIL = 'vikranttomartech@gmail.com';
const PHONE = '+919100000001';

module.exports = async function up(queryInterface, transaction) {
  const sequelize = queryInterface.sequelize;
  const [admins] = await sequelize.query(
    "SELECT id FROM users WHERE role = 'super_admin' LIMIT 1",
    { transaction },
  );
  if (admins.length > 0) {
    return;
  }

  const [taken] = await sequelize.query(
    'SELECT id FROM users WHERE email = :email OR phone = :phone LIMIT 1',
    { replacements: { email: EMAIL, phone: PHONE }, transaction },
  );
  if (taken.length > 0) {
    console.error('Super admin was not created. That email or phone is already a user, so the API will still start.');
    return;
  }

  const [organizations] = await sequelize.query(
    "SELECT id FROM organizations WHERE industry_code = 'platform' LIMIT 1",
    { transaction },
  );
  let organizationId = organizations[0] && organizations[0].id;
  if (!organizationId) {
    organizationId = randomUUID();
    await sequelize.query(
      `INSERT INTO organizations
        (id, name, industry_code, status, timezone, currency, access_policy, created_at, updated_at)
       VALUES (:id, 'Vits', 'platform', 'active', 'Asia/Kolkata', 'INR', 'allow_until_due', NOW(), NOW())`,
      { replacements: { id: organizationId }, transaction },
    );
  }

  const [branches] = await sequelize.query(
    `SELECT id FROM branches
     WHERE organization_id = :organizationId
     ORDER BY is_primary DESC
     LIMIT 1`,
    { replacements: { organizationId }, transaction },
  );
  let branchId = branches[0] && branches[0].id;
  if (!branchId) {
    branchId = randomUUID();
    await sequelize.query(
      `INSERT INTO branches (id, organization_id, name, is_primary, created_at, updated_at)
       VALUES (:id, :organizationId, 'Vits', true, NOW(), NOW())`,
      { replacements: { id: branchId, organizationId }, transaction },
    );
  }

  await sequelize.query(
    `INSERT INTO users
      (id, organization_id, branch_id, name, email, phone, password_hash, role, status, created_at, updated_at)
     VALUES
      (:id, :organizationId, :branchId, 'Super Admin', :email, :phone, :passwordHash, 'super_admin', 'active', NOW(), NOW())`,
    {
      replacements: {
        id: randomUUID(),
        organizationId,
        branchId,
        email: EMAIL,
        phone: PHONE,
        passwordHash: PASSWORD_HASH,
      },
      transaction,
    },
  );
};
