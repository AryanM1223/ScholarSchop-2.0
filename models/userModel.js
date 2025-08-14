const { sequelize } = require('../config/db');
const { DataTypes } = require('sequelize');
const jwt = require('jsonwebtoken');

const User = sequelize.define('User', {
  userName: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },
  phoneNumber: { 
    type: DataTypes.STRING, 
    allowNull: true,
    unique: true
  },
  googleId: {
    type: DataTypes.STRING,
    allowNull: true,
    unique: true,
  },
  password: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  profilePicUrl: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  isVerified: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  timestamps: true,
});

User.prototype.getJWTToken = function (expiresIn, secret) {
  return jwt.sign({ id: this.id, role: this.role }, secret, { expiresIn });
};

module.exports = User;
