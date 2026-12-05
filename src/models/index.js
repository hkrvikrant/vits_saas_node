const { DataTypes } = require('sequelize');
const { sequelize } = require('../database/sequelize');

const Organization = sequelize.define(
  'Organization',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    industryCode: { type: DataTypes.STRING(40), allowNull: false },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'active' },
    timezone: { type: DataTypes.STRING(64), allowNull: false, defaultValue: 'Asia/Kolkata' },
    currency: { type: DataTypes.STRING(3), allowNull: false, defaultValue: 'INR' },
    accessPolicy: {
      type: DataTypes.STRING(40),
      allowNull: false,
      defaultValue: 'allow_until_due',
    },
  },
  { tableName: 'organizations' },
);

const Branch = sequelize.define(
  'Branch',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false },
    name: { type: DataTypes.STRING(120), allowNull: false },
    isPrimary: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
  },
  { tableName: 'branches' },
);

const User = sequelize.define(
  'User',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false },
    branchId: { type: DataTypes.UUID, allowNull: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    email: { type: DataTypes.STRING(254), allowNull: false, unique: true },
    phone: { type: DataTypes.STRING(20), allowNull: false, unique: true },
    passwordHash: { type: DataTypes.STRING(255), allowNull: false },
    role: { type: DataTypes.STRING(32), allowNull: false },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'active' },
  },
  {
    tableName: 'users',
    defaultScope: {
      attributes: { exclude: ['passwordHash'] },
    },
  },
);

Organization.hasMany(Branch, { foreignKey: 'organizationId' });
Branch.belongsTo(Organization, { foreignKey: 'organizationId' });
Organization.hasMany(User, { foreignKey: 'organizationId' });
User.belongsTo(Organization, { foreignKey: 'organizationId' });
Branch.hasMany(User, { foreignKey: 'branchId' });
User.belongsTo(Branch, { foreignKey: 'branchId' });

const Customer = sequelize.define(
  'Customer',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false },
    branchId: { type: DataTypes.UUID, allowNull: true },
    name: { type: DataTypes.STRING(120), allowNull: false },
    phone: { type: DataTypes.STRING(20), allowNull: false },
    photoUrl: { type: DataTypes.STRING(500), allowNull: true },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'active' },
  },
  { tableName: 'customers' },
);

const GymProfile = sequelize.define(
  'GymProfile',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    customerId: { type: DataTypes.UUID, allowNull: false, unique: true },
    organizationId: { type: DataTypes.UUID, allowNull: false },
    emergencyContactName: { type: DataTypes.STRING(120), allowNull: true },
    emergencyContactPhone: { type: DataTypes.STRING(20), allowNull: true },
    trainerName: { type: DataTypes.STRING(120), allowNull: true },
  },
  { tableName: 'gym_profiles' },
);

Organization.hasMany(Customer, { foreignKey: 'organizationId' });
Customer.belongsTo(Organization, { foreignKey: 'organizationId' });
Branch.hasMany(Customer, { foreignKey: 'branchId' });
Customer.belongsTo(Branch, { foreignKey: 'branchId' });
Customer.hasOne(GymProfile, { foreignKey: 'customerId' });
GymProfile.belongsTo(Customer, { foreignKey: 'customerId' });

const Plan = sequelize.define(
  'Plan',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false },
    name: { type: DataTypes.STRING(120), allowNull: false },
    billingType: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'recurring' },
    period: { type: DataTypes.STRING(20), allowNull: false },
    price: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
    taxRate: { type: DataTypes.DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'active' },
  },
  { tableName: 'plans' },
);

const Subscription = sequelize.define(
  'Subscription',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: false },
    customerId: { type: DataTypes.UUID, allowNull: false },
    planId: { type: DataTypes.UUID, allowNull: false },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'active' },
    startsOn: { type: DataTypes.DATEONLY, allowNull: false },
    endsOn: { type: DataTypes.DATEONLY, allowNull: false },
  },
  { tableName: 'subscriptions' },
);

Organization.hasMany(Plan, { foreignKey: 'organizationId' });
Plan.belongsTo(Organization, { foreignKey: 'organizationId' });
Organization.hasMany(Subscription, { foreignKey: 'organizationId' });
Subscription.belongsTo(Organization, { foreignKey: 'organizationId' });
Customer.hasMany(Subscription, { foreignKey: 'customerId' });
Subscription.belongsTo(Customer, { foreignKey: 'customerId' });
Plan.hasMany(Subscription, { foreignKey: 'planId' });
Subscription.belongsTo(Plan, { foreignKey: 'planId' });

const ActivityLog = sequelize.define(
  'ActivityLog',
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    organizationId: { type: DataTypes.UUID, allowNull: true },
    actorUserId: { type: DataTypes.UUID, allowNull: true },
    actorName: { type: DataTypes.STRING(120), allowNull: false },
    actorRole: { type: DataTypes.STRING(32), allowNull: false },
    action: { type: DataTypes.STRING(60), allowNull: false },
    entityType: { type: DataTypes.STRING(40), allowNull: false },
    entityId: { type: DataTypes.UUID, allowNull: true },
    summary: { type: DataTypes.STRING(300), allowNull: false },
  },
  { tableName: 'activity_logs' },
);

Organization.hasMany(ActivityLog, { foreignKey: 'organizationId' });
ActivityLog.belongsTo(Organization, { foreignKey: 'organizationId' });
User.hasMany(ActivityLog, { foreignKey: 'actorUserId' });
ActivityLog.belongsTo(User, { foreignKey: 'actorUserId' });

module.exports = {
  sequelize,
  Organization,
  Branch,
  User,
  Customer,
  GymProfile,
  Plan,
  Subscription,
  ActivityLog,
};
