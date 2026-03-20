import { Pool } from "pg";
import { config } from "../config.js";

if (!config.databaseUrl) {
  throw new Error("DATABASE_URL is required. Add it to backend/.env or your hosting environment.");
}

const shouldUseSsl =
  config.databaseSsl ||
  config.nodeEnv === "production" ||
  config.databaseUrl.includes("render.com") ||
  config.databaseUrl.includes("postgres.render.com");

export const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: shouldUseSsl
    ? {
        rejectUnauthorized: false
      }
    : false
});

export async function query(text, params = []) {
  return pool.query(text, params);
}
