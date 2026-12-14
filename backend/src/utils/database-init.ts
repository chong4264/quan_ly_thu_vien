import type { Core } from "@strapi/strapi";

/** Với MySQL: tự tạo database (utf8mb4) nếu chưa có. PostgreSQL phải tạo database thủ công. */
export async function createMysqlDatabaseIfMissing(strapi: Core.Strapi) {
  const db = strapi.config.get("database.connection") as any;
  if (!/mysql/i.test(String(db?.client))) return;
  const { host, port, user, password, database } = db.connection ?? {};
  try {
    // Tên module nằm trong biến để PostgreSQL không cần cài mysql2.
    const moduleName = "mysql2/promise";
    const mysql = await import(moduleName);
    const connection = await mysql.createConnection({
      host,
      port,
      user,
      password,
    });
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${String(database).replace(/`/g, "")}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`,
    );
    await connection.end();
    console.log(
      `[Database Init] Đã kiểm tra/khởi tạo database '${database}' thành công.`,
    );
  } catch (error: any) {
    console.error(
      "[Database Init Error]:",
      error.message,
      "- đã cài mysql2 chưa? (npm i mysql2)",
    );
  }
}
