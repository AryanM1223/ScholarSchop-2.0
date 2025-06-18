const { Sequelize } = require('sequelize');


const sequelize = new Sequelize('HospitalDb', 'postgres', 'aryan', {
  host: 'localhost',
  port: 6000,
  dialect: 'postgres',
  logging: false, 
});


(async () => {
  try {
    await sequelize.authenticate();
    console.log('Database connected successfully');
  } catch (error) {
    console.error('Database connection failed:', error);
  }
})();

module.exports = { sequelize };
