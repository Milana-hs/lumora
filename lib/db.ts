import mysql from "mysql2/promise";

declare global {
  var __lumoraPool: mysql.Pool | undefined;
}

function createPool() {
  return mysql.createPool({
    host: process.env.DB_HOST ?? "localhost",
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? "root",
    password: process.env.DB_PASSWORD ?? "",
    database: process.env.DB_NAME ?? "lumora",
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: true,
  });
}

// Reuse a single pool across hot reloads in dev (Next.js re-evaluates modules per request in dev).
export const pool = globalThis.__lumoraPool ?? createPool();
if (process.env.NODE_ENV !== "production") {
  globalThis.__lumoraPool = pool;
}

export async function query<T = unknown>(
  sql: string,
  params: ReadonlyArray<unknown> = []
): Promise<T[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [rows] = await pool.query(sql, params as any[]);
  return rows as T[];
}

export async function queryOne<T = unknown>(
  sql: string,
  params: ReadonlyArray<unknown> = []
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export async function withTransaction<T>(
  fn: (conn: mysql.PoolConnection) => Promise<T>
): Promise<T> {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
