// ScholarSchop-2.0/models/auditLogModel.js
const { sequelize } = require('../config/db');
const { DataTypes } = require('sequelize');
const Admin = require('./adminModel'); 

const AuditLog = sequelize.define('AuditLog', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  loggedByAdminId: { // Admin who performed the action
    type: DataTypes.INTEGER,
    references: {
      model: Admin,
      key: 'id',
    },
    allowNull: true, 
  },
  adminUsername: { 
    type: DataTypes.STRING,
    allowNull: false,
  },
  action: { 
    type: DataTypes.STRING,
    allowNull: false,
  },
  details: { 
    type: DataTypes.TEXT,
    allowNull: true,
  },
  severity: { 
    type: DataTypes.ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'),
    defaultValue: 'LOW',
    allowNull: false,
  },
  ipAddress: {
    type: DataTypes.STRING,
    allowNull: true,
  },
}, {
  timestamps: true, 
  tableName: 'audit_logs',
});

AuditLog.belongsTo(Admin, { foreignKey: 'loggedByAdminId', as: 'admin' });

module.exports = AuditLog;