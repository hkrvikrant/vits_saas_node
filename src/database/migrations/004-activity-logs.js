const { DataTypes } = require('sequelize');

module.exports = async function up(queryInterface, transaction) {
  await queryInterface.createTable(
    'activity_logs',
    {
      id: {
        type: DataTypes.UUID,
        primaryKey: true,
        defaultValue: DataTypes.UUIDV4,
      },
      organization_id: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'organizations', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      actor_user_id: {
        type: DataTypes.UUID,
        allowNull: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      actor_name: { type: DataTypes.STRING(120), allowNull: false },
      actor_role: { type: DataTypes.STRING(32), allowNull: false },
      action: { type: DataTypes.STRING(60), allowNull: false },
      entity_type: { type: DataTypes.STRING(40), allowNull: false },
      entity_id: { type: DataTypes.UUID, allowNull: true },
      summary: { type: DataTypes.STRING(300), allowNull: false },
      created_at: { type: DataTypes.DATE, allowNull: false },
      updated_at: { type: DataTypes.DATE, allowNull: false },
    },
    { transaction },
  );

  await queryInterface.addIndex('activity_logs', ['created_at'], { transaction });
  await queryInterface.addIndex('activity_logs', ['organization_id'], { transaction });
};
