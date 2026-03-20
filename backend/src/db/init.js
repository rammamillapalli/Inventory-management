import bcrypt from "bcryptjs";
import { PRODUCTS } from "../data/catalog.js";
import { config } from "../config.js";
import { query } from "./pool.js";

const seedTransactions = [
  ["2026-03-17", "zigzag-80mm", "Red", "production", 1800],
  ["2026-03-17", "square-60mm", "White", "production", 1200],
  ["2026-03-18", "waves", "Yellow", "production", 900],
  ["2026-03-18", "kerbs", "Black", "production", 400],
  ["2026-03-19", "zigzag-80mm", "Red", "delivery", 650],
  ["2026-03-19", "square-60mm", "White", "delivery", 300],
  ["2026-03-20", "drain-sassur", "Black", "production", 250],
  ["2026-03-20", "waves", "Yellow", "delivery", 150]
];

async function createTables() {
  await query(`CREATE EXTENSION IF NOT EXISTS pgcrypto;`);

  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS transactions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      transaction_date DATE NOT NULL,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
      color TEXT NOT NULL CHECK (color IN ('White', 'Red', 'Yellow', 'Black')),
      type TEXT NOT NULL CHECK (type IN ('production', 'delivery')),
      quantity INTEGER NOT NULL CHECK (quantity > 0),
      notes TEXT DEFAULT '',
      created_by UUID REFERENCES users(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
      metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await query(`CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date);`);
  await query(`CREATE INDEX IF NOT EXISTS idx_transactions_product_color ON transactions(product_id, color);`);
}

async function seedProducts() {
  for (const product of PRODUCTS) {
    await query(
      `
        INSERT INTO products (id, name, category)
        VALUES ($1, $2, $3)
        ON CONFLICT (id) DO UPDATE
        SET name = EXCLUDED.name,
            category = EXCLUDED.category,
            active = TRUE;
      `,
      [product.id, product.name, product.category]
    );
  }
}

async function seedAdmin() {
  const existing = await query("SELECT id FROM users WHERE email = $1 LIMIT 1", [config.adminEmail]);

  if (existing.rowCount > 0) {
    return existing.rows[0].id;
  }

  const passwordHash = await bcrypt.hash(config.adminPassword, 10);
  const inserted = await query(
    `
      INSERT INTO users (email, password_hash, full_name, role)
      VALUES ($1, $2, $3, 'admin')
      RETURNING id;
    `,
    [config.adminEmail, passwordHash, "System Administrator"]
  );

  return inserted.rows[0].id;
}

async function seedTransactionsIfEmpty(adminUserId) {
  const existing = await query("SELECT COUNT(*)::int AS count FROM transactions");

  if (existing.rows[0].count > 0) {
    return;
  }

  for (const [date, productId, color, type, quantity] of seedTransactions) {
    await query(
      `
        INSERT INTO transactions (transaction_date, product_id, color, type, quantity, created_by)
        VALUES ($1, $2, $3, $4, $5, $6);
      `,
      [date, productId, color, type, quantity, adminUserId]
    );
  }
}

export async function initializeDatabase() {
  await createTables();
  await seedProducts();
  const adminUserId = await seedAdmin();
  await seedTransactionsIfEmpty(adminUserId);
}
