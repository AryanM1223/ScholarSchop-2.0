const { sequelize } = require('../config/db');
const { DataTypes } = require('sequelize');
const User = require('./userModel');
const Item = require('./itemModel');

const Chat = sequelize.define('chat', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  userId: {
    type: DataTypes.INTEGER,
    references: {
      model: User,
      key: 'id',
    },
    allowNull: false,
  },
  itemId: {
    type: DataTypes.INTEGER,
    references: {
      model: Item,
      key: 'id',
    },
    allowNull: false,
  },
  recieverId: {
    type: DataTypes.INTEGER,
    references: {
      model: User,
      key: 'id',
    },
    allowNull: false,
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  timestamp: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  timestamps: true, 
});




module.exports = Chat;
