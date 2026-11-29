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

// Tolerate common copy-paste mistakes: surrounding quotes, "psql '...'",
// or "DATABASE_URL=..." pasted into the value box.
let dbUrl = process.env.DATABASE_URL;
if (dbUrl) {
  const match = dbUrl.match(/postgres(?:ql)?:\/\/[^\s'"]+/);
  if (!match) {
    throw new Error(
      "DATABASE_URL is set but does not contain a postgresql:// URL. Check the value in your host's environment settings."
    );
  }
  dbUrl = match[0];
}

const sequelize = dbUrl
  ? new Sequelize(dbUrl, options)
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
