import pg from "pg";
import { env } from "../config/env.js";

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000
});

export function query(text, params = []) {
  return pool.query(text, params);
}

export async function closePool() {
  await pool.end();
}
