import type { Core } from "@strapi/strapi";
import { docs, todayStr } from "./library";

const LOCK_TABLE = "circulation_locks";
const dialect = (strapi: Core.Strapi) => String((strapi.db.connection as any).client.config.client);
const isMysql = (strapi: Core.Strapi) => /mysql/i.test(dialect(strapi));

/** All circulation writers lock the patron before copies or loan items. */
export async function lockDocument(strapi: Core.Strapi, uid: string, documentId: string, trx: any) {
  const metadata = strapi.db.metadata.get(uid as any);
  const column = (metadata.attributes.documentId as any)?.columnName ?? "document_id";
  await strapi.db.connection(metadata.tableName).where(column, documentId).transacting(trx).forUpdate();
}

/** MySQL không có advisory lock theo transaction, nên dùng một dòng khóa riêng (tạo bảng khi khởi động). */
export async function ensureCirculationLocks(strapi: Core.Strapi) {
  if (!isMysql(strapi)) return;
  try {
    const schema = strapi.db.connection.schema;
    if (!(await schema.hasTable(LOCK_TABLE))) {
      await schema.createTable(LOCK_TABLE, (table) => {
        table.string("name", 191).primary();
      });
    }
  } catch (e: any) {
    if (!/already exists/i.test(String(e?.message))) strapi.log.error(`Không tạo được bảng ${LOCK_TABLE}: ${e.message}`);
  }
}

/** Serialize code allocation within the caller's transaction (PostgreSQL advisory lock / MySQL row lock). */
export async function lockCodeAllocation(strapi: Core.Strapi, uid: string, trx: any) {
  const name = `library-code:${uid}`;
  if (isMysql(strapi)) {
    await strapi.db.connection.raw(`INSERT IGNORE INTO ${LOCK_TABLE} (name) VALUES (?)`, [name]).transacting(trx);
    await strapi.db.connection(LOCK_TABLE).where({ name }).transacting(trx).forUpdate();
  } else {
    await strapi.db.connection.raw("SELECT pg_advisory_xact_lock(hashtext(?))", [name]).transacting(trx);
  }
}

export async function circulationCode(strapi: Core.Strapi, uid: string, letters: string, trx: any) {
  await lockCodeAllocation(strapi, uid, trx);
  const prefix = `${letters}-${todayStr().replace(/-/g, "")}-`;
  let sequence = await docs(strapi, uid).count({ filters: { code: { $startsWith: prefix } } }) + 1;
  let code = `${prefix}${String(sequence).padStart(4, "0")}`;
  // A previous deletion must not make the next count collide with an existing code.
  while (await docs(strapi, uid).count({ filters: { code: { $eq: code } } })) {
    code = `${prefix}${String(++sequence).padStart(4, "0")}`;
  }
  return code;
}
