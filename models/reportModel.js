const { sequelize } = require('../config/db');
const { DataTypes } = require('sequelize');
const User = require('./userModel');
const Item = require('./itemModel');
const Admin = require('./adminModel');

const Report = sequelize.define('report', {
    id:{
        type:DataTypes.INTEGER,
        autoIncrement:true,
        primaryKey:true,
    },
    userId:{
        type:DataTypes.INTEGER,
        references:{
            model:User,
            key:'id'
        },
        allowNull:false,
    },
    itemId:{
        type:DataTypes.INTEGER,
        references:{
            model:Item,
            key:'id',
        },
        allowNull:false
    },
    complaint:{
        type:DataTypes.STRING,
        allowNull:false
    },
    status: {
        type: DataTypes.ENUM('pending', 'resolved', 'dismissed'),
        defaultValue: 'pending',
        allowNull: false
    },
    resolvedBy: {
        type: DataTypes.INTEGER,
        references: {
            model: Admin,
            key: 'id'
        },
        allowNull: true
    },
    resolvedAt: {
        type: DataTypes.DATE,
        allowNull: true
    },
    adminNotes: {
        type: DataTypes.TEXT,
        allowNull: true
    },
    action: {
        type: DataTypes.ENUM('none', 'item_banned', 'user_warned', 'user_banned'),
        defaultValue: 'none',
        allowNull: false
    }
}, {
    timestamps:true
});

Report.belongsTo(User, { foreignKey: 'userId', as: 'reporter' });
Report.belongsTo(Item, { foreignKey: 'itemId' });
Report.belongsTo(Admin, { foreignKey: 'resolvedBy', as: 'resolver' });

module.exports = Report;