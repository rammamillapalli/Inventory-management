import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: Number(process.env.PORT ?? 4000),
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  databaseUrl: process.env.DATABASE_URL ?? "",
  databaseSsl: process.env.DATABASE_SSL === "true",
  jwtSecret: process.env.JWT_SECRET ?? "change-this-secret-before-production",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "12h",
  adminEmail: process.env.ADMIN_EMAIL ?? "admin@raghuramayya.com",
  adminPassword: process.env.ADMIN_PASSWORD ?? "ChangeMe123!",
  autoInitDb: process.env.AUTO_INIT_DB !== "false",
  nodeEnv: process.env.NODE_ENV ?? "development"
};
