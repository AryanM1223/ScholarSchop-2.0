const { sequelize } = require('../config/db');
const { DataTypes } = require('sequelize');
const User = require('./userModel');
const Admin = require('./adminModel');

const UserReport = sequelize.define('userReport', {
    id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
    },
    reporterId: {
        type: DataTypes.INTEGER,
        references: {
            model: User,
            key: 'id'
        },
        allowNull: false,
    },
    reportedUserId: {
        type: DataTypes.INTEGER,
        references: {
            model: User,
            key: 'id'
        },
        allowNull: false,
    },
    itemId: {
        type: DataTypes.INTEGER,
        references: {
            model: 'items', // Use table name as string to avoid circular dependency
            key: 'id',
        },
        allowNull: true, // Optional: to link to the item where the chat happened
    },
    roomId: {
        type: DataTypes.STRING,
        allowNull: true, // To identify the specific chat room
    },
    type: {
        type: DataTypes.ENUM('harassment', 'spam', 'inappropriate_behavior', 'scam', 'fake_profile', 'other'),
        defaultValue: 'other',
        allowNull: false
    },
    complaint: {
        type: DataTypes.TEXT,
        allowNull: false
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
        type: DataTypes.ENUM('none', 'user_warned', 'user_suspended', 'user_banned'),
        defaultValue: 'none',
        allowNull: false
    }
}, {
    timestamps: true
});

// Associations
UserReport.belongsTo(User, { foreignKey: 'reporterId', as: 'reporter' });
UserReport.belongsTo(User, { foreignKey: 'reportedUserId', as: 'reportedUser' });
UserReport.belongsTo(Admin, { foreignKey: 'resolvedBy', as: 'resolver' });

module.exports = UserReport;
