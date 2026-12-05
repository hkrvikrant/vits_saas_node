const PASSWORD_HASH = '$2b$10$QIkDMdL31Qukyqtlb4Ut5eK.vw/tLpXuwDfdh/8/idmA4fSCLZQE6';

module.exports = async function up(queryInterface, transaction) {
  const sequelize = queryInterface.sequelize;
  const [admins] = await sequelize.query(
    "SELECT id FROM users WHERE role = 'super_admin' LIMIT 1",
    { transaction },
  );
  if (admins.length > 0) {
    return;
  }

  const [organizations] = await sequelize.query(
    "SELECT id FROM organizations WHERE industry_code = 'platform' LIMIT 1",
    { transaction },
  );
  let organizationId = organizations[0] && organizations[0].id;
  if (!organizationId) {
    const [created] = await sequelize.query(
      `INSERT INTO organizations
        (id, name, industry_code, status, timezone, currency, access_policy, created_at, updated_at)
       VALUES (gen_random_uuid(), 'Vits', 'platform', 'active', 'Asia/Kolkata', 'INR', 'allow_until_due', NOW(), NOW())
       RETURNING id`,
      { transaction },
    );
    organizationId = created[0].id;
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
    const [createdBranch] = await sequelize.query(
      `INSERT INTO branches (id, organization_id, name, is_primary, created_at, updated_at)
       VALUES (gen_random_uuid(), :organizationId, 'Vits', true, NOW(), NOW())
       RETURNING id`,
      { replacements: { organizationId }, transaction },
    );
    branchId = createdBranch[0].id;
  }

  await sequelize.query(
    `INSERT INTO users
      (id, organization_id, branch_id, name, email, phone, password_hash, role, status, created_at, updated_at)
     VALUES
      (gen_random_uuid(), :organizationId, :branchId, 'Super Admin', 'vikranttomartech@gmail.com', '+919100000001', :passwordHash, 'super_admin', 'active', NOW(), NOW())`,
    { replacements: { organizationId, branchId, passwordHash: PASSWORD_HASH }, transaction },
  );
};
