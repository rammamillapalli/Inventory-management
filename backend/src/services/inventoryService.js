import { COLORS, PRODUCTS } from "../data/catalog.js";
import { query } from "../db/pool.js";

const PRODUCT_MAP = new Map(PRODUCTS.map((product) => [product.id, product]));
const TYPE_VALUES = new Set(["production", "delivery"]);

function normalizeQuantity(value) {
  return Number.parseInt(value, 10);
}

function validatePayload(payload) {
  const quantity = normalizeQuantity(payload.quantity);

  if (!payload.date) {
    return "Date is required.";
  }

  if (!PRODUCT_MAP.has(payload.productId)) {
    return "Invalid product selected.";
  }

  if (!COLORS.includes(payload.color)) {
    return "Invalid color selected.";
  }

  if (!TYPE_VALUES.has(payload.type)) {
    return "Invalid transaction type.";
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    return "Quantity must be a positive whole number.";
  }

  return null;
}

function toTransactionRow(row) {
  return {
    id: row.id,
    date: row.date,
    productId: row.product_id,
    productName: row.product_name,
    category: row.category,
    color: row.color,
    type: row.type,
    quantity: row.quantity,
    notes: row.notes ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    createdBy: row.created_by_name ?? "System"
  };
}

function buildFilterWhere(filters) {
  const conditions = [];
  const values = [];

  if (filters.month) {
    values.push(Number(filters.month));
    conditions.push(`EXTRACT(MONTH FROM t.transaction_date) = $${values.length}`);
  }

  if (filters.year) {
    values.push(Number(filters.year));
    conditions.push(`EXTRACT(YEAR FROM t.transaction_date) = $${values.length}`);
  }

  if (filters.from) {
    values.push(filters.from);
    conditions.push(`t.transaction_date >= $${values.length}`);
  }

  if (filters.to) {
    values.push(filters.to);
    conditions.push(`t.transaction_date <= $${values.length}`);
  }

  if (filters.productId) {
    values.push(filters.productId);
    conditions.push(`t.product_id = $${values.length}`);
  }

  if (filters.color) {
    values.push(filters.color);
    conditions.push(`t.color = $${values.length}`);
  }

  if (filters.type) {
    values.push(filters.type);
    conditions.push(`t.type = $${values.length}`);
  }

  return {
    whereClause: conditions.length ? `WHERE ${conditions.join(" AND ")}` : "",
    values
  };
}

async function writeAuditLog(action, entityType, entityId, actorId, metadata) {
  await query(
    `
      INSERT INTO audit_logs (action, entity_type, entity_id, actor_id, metadata)
      VALUES ($1, $2, $3, $4, $5::jsonb);
    `,
    [action, entityType, entityId, actorId ?? null, JSON.stringify(metadata ?? {})]
  );
}

export function getCatalog() {
  return { products: PRODUCTS, colors: COLORS };
}

export async function listTransactions(filters = {}) {
  const { whereClause, values } = buildFilterWhere(filters);
  const result = await query(
    `
      SELECT
        t.id,
        t.transaction_date::text AS date,
        t.product_id,
        p.name AS product_name,
        p.category,
        t.color,
        t.type,
        t.quantity,
        t.notes,
        t.created_at,
        t.updated_at,
        u.full_name AS created_by_name
      FROM transactions t
      JOIN products p ON p.id = t.product_id
      LEFT JOIN users u ON u.id = t.created_by
      ${whereClause}
      ORDER BY t.transaction_date DESC, t.created_at DESC;
    `,
    values
  );

  return result.rows.map(toTransactionRow);
}

export async function addTransaction(payload, actorId) {
  const error = validatePayload(payload);

  if (error) {
    return { error };
  }

  const result = await query(
    `
      INSERT INTO transactions (transaction_date, product_id, color, type, quantity, notes, created_by)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING
        id,
        transaction_date::text AS date,
        product_id,
        color,
        type,
        quantity,
        notes,
        created_at,
        updated_at;
    `,
    [payload.date, payload.productId, payload.color, payload.type, normalizeQuantity(payload.quantity), payload.notes ?? "", actorId]
  );

  const inserted = result.rows[0];
  await writeAuditLog("create", "transaction", inserted.id, actorId, inserted);

  return {
    transaction: {
      ...toTransactionRow({ ...inserted, product_name: PRODUCT_MAP.get(inserted.product_id)?.name, category: PRODUCT_MAP.get(inserted.product_id)?.category, created_by_name: "You" })
    }
  };
}

export async function editTransaction(id, payload, actorId) {
  const error = validatePayload(payload);

  if (error) {
    return { error };
  }

  const result = await query(
    `
      UPDATE transactions
      SET
        transaction_date = $2,
        product_id = $3,
        color = $4,
        type = $5,
        quantity = $6,
        notes = $7,
        updated_at = NOW()
      WHERE id = $1
      RETURNING
        id,
        transaction_date::text AS date,
        product_id,
        color,
        type,
        quantity,
        notes,
        created_at,
        updated_at;
    `,
    [id, payload.date, payload.productId, payload.color, payload.type, normalizeQuantity(payload.quantity), payload.notes ?? ""]
  );

  if (result.rowCount === 0) {
    return { error: "Transaction not found." };
  }

  await writeAuditLog("update", "transaction", id, actorId, result.rows[0]);

  return {
    transaction: toTransactionRow({
      ...result.rows[0],
      product_name: PRODUCT_MAP.get(result.rows[0].product_id)?.name,
      category: PRODUCT_MAP.get(result.rows[0].product_id)?.category,
      created_by_name: "You"
    })
  };
}

export async function removeTransaction(id, actorId) {
  const deleted = await query(
    `
      DELETE FROM transactions
      WHERE id = $1
      RETURNING id, transaction_date::text AS date, product_id, color, type, quantity;
    `,
    [id]
  );

  if (deleted.rowCount === 0) {
    return false;
  }

  await writeAuditLog("delete", "transaction", id, actorId, deleted.rows[0]);
  return true;
}

export async function getDashboard(threshold = 500) {
  const summaryResult = await query(
    `
      SELECT
        COALESCE(SUM(CASE WHEN type = 'production' THEN quantity ELSE 0 END), 0)::int AS total_produced,
        COALESCE(SUM(CASE WHEN type = 'delivery' THEN quantity ELSE 0 END), 0)::int AS total_delivered,
        COUNT(DISTINCT product_id || ':' || color)::int AS sku_count
      FROM transactions;
    `
  );

  const productResult = await query(
    `
      SELECT
        t.product_id,
        p.name AS product_name,
        p.category,
        t.color,
        COALESCE(SUM(CASE WHEN t.type = 'production' THEN t.quantity ELSE -t.quantity END), 0)::int AS stock
      FROM transactions t
      JOIN products p ON p.id = t.product_id
      GROUP BY t.product_id, p.name, p.category, t.color
      ORDER BY stock DESC, p.name ASC;
    `
  );

  const colorResult = await query(
    `
      SELECT
        color,
        COALESCE(SUM(CASE WHEN type = 'production' THEN quantity ELSE -quantity END), 0)::int AS stock
      FROM transactions
      GROUP BY color
      ORDER BY color ASC;
    `
  );

  const summary = summaryResult.rows[0];
  const stockByProduct = productResult.rows.map((row) => ({
    productId: row.product_id,
    productName: row.product_name,
    category: row.category,
    color: row.color,
    stock: row.stock
  }));

  return {
    summary: {
      totalProduced: summary.total_produced,
      totalDelivered: summary.total_delivered,
      currentStock: summary.total_produced - summary.total_delivered,
      skuCount: summary.sku_count
    },
    stockByProduct,
    stockByColor: colorResult.rows.map((row) => ({ color: row.color, stock: row.stock })),
    lowStock: stockByProduct.filter((item) => item.stock <= Number(threshold)).sort((a, b) => a.stock - b.stock)
  };
}

export async function getReport(filters = {}) {
  const { whereClause, values } = buildFilterWhere(filters);
  const result = await query(
    `
      SELECT
        t.transaction_date::text AS date,
        p.name AS product,
        t.color,
        COALESCE(SUM(CASE WHEN t.type = 'production' THEN t.quantity ELSE 0 END), 0)::int AS produced,
        COALESCE(SUM(CASE WHEN t.type = 'delivery' THEN t.quantity ELSE 0 END), 0)::int AS delivered,
        COALESCE(SUM(CASE WHEN t.type = 'production' THEN t.quantity ELSE -t.quantity END), 0)::int AS balance
      FROM transactions t
      JOIN products p ON p.id = t.product_id
      ${whereClause}
      GROUP BY t.transaction_date, p.name, t.color
      ORDER BY t.transaction_date DESC, p.name ASC;
    `,
    values
  );

  return result.rows;
}

export function convertRowsToCsv(rows) {
  const header = ["Date", "Product", "Color", "Produced", "Delivered", "Balance"];
  const lines = rows.map((row) =>
    [row.date, row.product, row.color, row.produced, row.delivered, row.balance]
      .map((value) => `"${String(value).replaceAll("\"", "\"\"")}"`)
      .join(",")
  );

  return [header.join(","), ...lines].join("\n");
}

export async function getAuditLog(limit = 50) {
  const result = await query(
    `
      SELECT
        a.id,
        a.action,
        a.entity_type AS "entityType",
        a.entity_id AS "entityId",
        a.metadata,
        a.created_at AS "createdAt",
        COALESCE(u.full_name, 'System') AS "actorName"
      FROM audit_logs a
      LEFT JOIN users u ON u.id = a.actor_id
      ORDER BY a.created_at DESC
      LIMIT $1;
    `,
    [limit]
  );

  return result.rows;
}
