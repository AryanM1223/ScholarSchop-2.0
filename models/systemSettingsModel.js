
const { sequelize } = require('../config/db');
const { DataTypes } = require('sequelize');

const SystemSettings = sequelize.define('SystemSettings', {
  key: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    primaryKey: true
  },
  value: {
    type: DataTypes.JSON,
    allowNull: false
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  dataType: {
    type: DataTypes.ENUM('boolean', 'number', 'string', 'object'),
    allowNull: false,
    defaultValue: 'string'
  }
}, {
  timestamps: true,
  tableName: 'system_settings'
});

module.exports = SystemSettings;