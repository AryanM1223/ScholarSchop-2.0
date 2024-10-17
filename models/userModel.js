const { Model, DataTypes } = require('sequelize');
const sequelize = require('../db/db'); 

class User extends Model {}

User.init({
  username: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: {
      isEmail: true,
    }
  },
  password: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  clgYear: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: {
      min: 1,
      max: 4
    }
  },
  listedItem: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4
  },
  rating: {
    type: DataTypes.INTEGER,
    validate: {
      min: 1,
      max: 5
    }
  }
}, {
  sequelize,
  modelName: 'User'
});

module.exports = User;
