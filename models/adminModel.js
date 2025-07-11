const { sequelize } = require('../config/db');
const { DataTypes } = require('sequelize');
const jwt = require('jsonwebtoken');

const Admin = sequelize.define('Admin', {
  username: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  password: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  roleLevel: {
    type: DataTypes.ENUM('super_admin', 'moderator', 'analyst'),
    allowNull: false,
    defaultValue: 'analyst',
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  },
  lastLogin: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  refreshToken: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  timestamps: true,
  tableName: 'admins',
});

Admin.prototype.getJWTToken = function (expiresIn, secret) {
  return jwt.sign({ 
    id: this.id, 
    username: this.username,
    roleLevel: this.roleLevel,
    type: 'admin'
  }, secret, { expiresIn });
};

module.exports = Admin;
