require('dotenv').config();
const { sequelize } = require('../config/db'); // Import your existing Sequelize instance

module.exports = {
  development: {
    username: "postgres",
    password: "aryan",
    database: "HospitalDb",
    host: "localhost",
    port: 6000,
    dialect: "postgres",
    logging: false,
  },
  production: {
    username: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    host: process.env.DB_HOST,
    dialect: "postgres",
    logging: false,
  }
};
