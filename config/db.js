const { Sequelize } = require("sequelize");
require("dotenv").config({ path: "./config/config.env" }); // load envs

const sequelize = new Sequelize(
  process.env.DB_NAME || "HospitalDb",   // DB_NAME
  process.env.DB_USER || "postgres",     // DB_USER
  process.env.DB_PASS || "aryan",        // DB_PASS
  {
<<<<<<< Updated upstream
    host: process.env.DB_HOST || "localhost", // DB_HOST
    port: process.env.DB_PORT || 5432,        // DB_PORT
    dialect: "postgres",
    logging: false, // true if you want SQL logs
  }
);

// Test connection
=======
    host: 'localhost', // DB_HOST
    port: 6000,        // DB_PORT
    dialect: 'postgres',
    logging: false, 
  }
);

>>>>>>> Stashed changes
(async () => {
  try {
    await sequelize.authenticate();
    console.log("✅ Database connected successfully");
  } catch (error) {
<<<<<<< Updated upstream
    console.error("❌ Database connection failed:", error.message);
=======
    console.error('Database connection failed:', error);
>>>>>>> Stashed changes
  }
})();

module.exports = { sequelize };

