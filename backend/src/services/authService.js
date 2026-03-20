import bcrypt from "bcryptjs";
import { query } from "../db/pool.js";
import { signAuthToken } from "../utils/auth.js";

export async function login(payload) {
  const email = String(payload.email ?? "").trim().toLowerCase();
  const password = String(payload.password ?? "");

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  const result = await query(
    `
      SELECT id, email, password_hash, full_name, role
      FROM users
      WHERE email = $1
      LIMIT 1;
    `,
    [email]
  );

  const user = result.rows[0];

  if (!user) {
    return { error: "Invalid email or password." };
  }

  const passwordOk = await bcrypt.compare(password, user.password_hash);

  if (!passwordOk) {
    return { error: "Invalid email or password." };
  }

  return {
    token: signAuthToken(user),
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role
    }
  };
}

export async function getUserById(id) {
  const result = await query(
    `
      SELECT id, email, full_name, role
      FROM users
      WHERE id = $1
      LIMIT 1;
    `,
    [id]
  );

  return result.rows[0] ?? null;
}
