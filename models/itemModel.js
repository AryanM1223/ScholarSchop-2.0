const { sequelize } = require('../config/db');
const { DataTypes } = require('sequelize');
const User = require('./userModel');

const Item = sequelize.define('item', {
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
  title: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  description: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  price: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },

  imageUrl: {
    type: DataTypes.ARRAY(DataTypes.STRING),

    allowNull: false,
    get() { 
      const value = this.getDataValue('imageUrls');
      return value ? JSON.parse(value) : [];
    },
    set(value) { 
      this.setDataValue('imageUrls', JSON.stringify(value));
    },
  },
  category: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  isAvailable: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
  },
}, {
  timestamps: true, 
});

Item.belongsTo(User, { foreignKey: 'userId' });

module.exports = Item;