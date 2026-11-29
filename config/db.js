const { Sequelize } = require("sequelize");
require("dotenv").config({ path: "./config/config.env" });

// Cloud Postgres providers (Neon, Render, Supabase, Railway) give you one DATABASE_URL.
// For local dev you can still use the separate DB_* variables instead.
const useSSL =
  process.env.DB_SSL === "true" ||
  (process.env.DB_SSL !== "false" && !!process.env.DATABASE_URL);

const options = {
  dialect: "postgres",
  logging: false,
  dialectOptions: useSSL
    ? { ssl: { require: true, rejectUnauthorized: false } }
    : {},
};

const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, options)
  : new Sequelize(
      process.env.DB_NAME || "scholarshop",
      process.env.DB_USER || "postgres",
      process.env.DB_PASS || "postgres",
      {
        ...options,
        host: process.env.DB_HOST || "localhost",
        port: process.env.DB_PORT || 5432,
      }
    );

module.exports = { sequelize };
