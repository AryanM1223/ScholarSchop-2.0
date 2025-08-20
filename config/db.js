const { Sequelize } = require('sequelize');

// Database credentials are now hardcoded
const sequelize = new Sequelize(
  'HospitalDb', // DB_NAME
  'postgres',      // DB_USER
  'aryan',      // DB_PASS
  {
    host: 'localhost', // DB_HOST
    port: 6000,        // DB_PORT
    dialect: 'postgres',
    logging: false, // Set to true to see SQL queries in the console
  }
);

// Immediately-invoked async function to test the database connection
(async () => {
  try {
    // Authenticate with the database
    await sequelize.authenticate();
    console.log('Database connected successfully');
  } catch (error) {
    // Log any connection errors
    console.error('Database connection failed:', error);
  }
})();

// Export the sequelize instance for use in other parts of the application
module.exports = { sequelize };
