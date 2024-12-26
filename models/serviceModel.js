const { sequelize } = require('../config/db');
const { DataTypes } = require('sequelize');
const User = require('./userModel');

const Service = sequelize.define("service",{
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    userId: {
        type: DataTypes.INTEGER,
        references: {
            model: User,
            key: "id",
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
    category: {
        type: DataTypes.STRING,
        allowNull: false,
    },
},{
    timestamps: true,
});

Service.belongsTo(User, {foreignKey:"userId"});

module.exports = Service;