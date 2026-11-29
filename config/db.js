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
  const match = dbUrl.match(/postgres(?:ql)?:\/\/[^\s'"<>]+/i);
  if (!match) {
    // Show only the first few characters so the log helps without leaking the password.
    const preview = JSON.stringify(dbUrl.slice(0, 14));
    throw new Error(
      `DATABASE_URL does not contain a postgresql:// URL. It is ${dbUrl.length} characters long and starts with ${preview}. ` +
        "Paste the full connection string from Neon (it starts with postgresql://)."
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
