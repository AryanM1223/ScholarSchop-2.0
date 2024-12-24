const { sequelize } = require('../config/db');
const { DataTypes } = require('sequelize');
const User = require('./userModel'); 
const Item = require('./itemModel');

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


},{
    timestamps:true
})

Report.belongsTo(User, { foreignKey: 'userId' });
Report.belongsTo(Item, { foreignKey: 'itemId' });

module.exports = Report;