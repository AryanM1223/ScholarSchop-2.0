const { Sequelize } = require('sequelize');


const sequelize = new Sequelize('ScholarShop', 'postgres', '1234', {
  host: 'localhost',
  port: 5432,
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