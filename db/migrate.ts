import { readFileSync } from "node:fs";
import path from "node:path";
import mysql from "mysql2/promise";
import { loadEnv } from "./env";

loadEnv();

async function main() {
  const host = process.env.DB_HOST ?? "localhost";
  const port = Number(process.env.DB_PORT ?? 3306);
  const user = process.env.DB_USER ?? "root";
  const password = process.env.DB_PASSWORD ?? "";
  const database = process.env.DB_NAME ?? "lumora";

  const bootstrapConnection = await mysql.createConnection({ host, port, user, password });
  await bootstrapConnection.query(
    `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
  );
  await bootstrapConnection.end();

  const connection = await mysql.createConnection({ host, port, user, password, database, multipleStatements: true });

  const schemaPath = path.resolve(process.cwd(), "db", "schema.sql");
  const schemaSql = readFileSync(schemaPath, "utf-8");

  console.log(`Applying schema to database "${database}"...`);
  await connection.query(schemaSql);
  console.log("Schema applied successfully.");

  await connection.end();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
