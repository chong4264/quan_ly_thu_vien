import type { Core } from "@strapi/strapi";
import { errors } from "@strapi/utils";
import { docs, UID } from "./library";
import { lockDocument } from "./circulation-locks";

const CATEGORY_STATUSES = ["active", "inactive"] as const;

function fail(message: string): never {
  throw new errors.ValidationError(message);
}

function text(value: unknown, label: string, max: number, required = false): string | null {
  if (value == null || value === "") {
    if (required) fail(`Vui lòng nhập ${label}`);
    return null;
  }
  if (typeof value !== "string") fail(`${label} không hợp lệ`);
  const trimmed = value.trim();
  if (required && !trimmed) fail(`Vui lòng nhập ${label}`);
  if (trimmed.length > max) fail(`${label} không được vượt quá ${max} ký tự`);
  return trimmed || null;
}

export function createCategoryManagement(strapi: Core.Strapi) {
  async function findCategory(documentId: string) {
    const row = await docs(strapi, UID.category).findOne({
      documentId,
      populate: { shelf: true },
    });
    if (!row) throw new errors.NotFoundError("Không tìm thấy thể loại");
    return row;
  }

  async function validateCategory(input: any, existing?: any) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      fail("Dữ liệu thể loại không hợp lệ");
    }
    const code = text(input.code, "mã thể loại", 50, true)!.toUpperCase();
    const ddcCode = text(input.ddcCode, "mã phân loại DDC", 50, true)!;
    const name = text(input.name, "tên thể loại", 150, true)!;
    const ddcClass = text(input.ddcClass, "đại lớp DDC", 150);
    const note = text(input.note, "ghi chú", 1000);
    const status = input.status || "active";
    if (!CATEGORY_STATUSES.includes(status)) {
      fail("Trạng thái thể loại không hợp lệ");
    }

    let shelf: string | null = null;
    if (input.shelf) {
      const shelfDoc = await docs(strapi, UID.shelf).findOne({ documentId: String(input.shelf) });
      if (!shelfDoc) fail("Kệ sách được chọn không tồn tại");
      shelf = shelfDoc.documentId;
    }

    const dup = await docs(strapi, UID.category).findMany({
      filters: {
        code: { $eqi: code },
        ...(existing ? { documentId: { $ne: existing.documentId } } : {}),
      },
      limit: 1,
    });
    if (dup.length) fail("Mã thể loại đã tồn tại");

    return { code, ddcCode, name, ddcClass, note, status, shelf };
  }

  return {
    async list(query: any) {
      const q = typeof query.q === "string" ? query.q.trim().toLowerCase() : "";
      const status = typeof query.status === "string" ? query.status.trim() : "";
      const shelfFilter = typeof query.shelf === "string" ? query.shelf.trim() : "";
      const ddcGroup = typeof query.ddcGroup === "string" ? query.ddcGroup.trim() : "";

      const [categories, books, copies, shelves] = await Promise.all([
        docs(strapi, UID.category).findMany({
          populate: { shelf: true },
          sort: ["code:asc", "name:asc"],
          limit: 500,
        }),
        docs(strapi, UID.book).findMany({
          populate: { category: { fields: ["documentId"] } },
          limit: 5000,
        }),
        docs(strapi, UID.copy).findMany({
          populate: { book: { fields: ["documentId"] } },
          limit: 20000,
        }),
        docs(strapi, UID.shelf).findMany({ sort: "code:asc", limit: 500 }),
      ]);

      const copiesByBook = new Map<string, number>();
      for (const copy of copies) {
        const bookDocId = copy.book?.documentId;
        if (bookDocId) copiesByBook.set(bookDocId, (copiesByBook.get(bookDocId) ?? 0) + 1);
      }

      const bookCountByCat = new Map<string, number>();
      const copyCountByCat = new Map<string, number>();
      let classifiedBooks = 0;

      for (const book of books) {
        const catId = book.category?.documentId;
        if (!catId) continue;
        classifiedBooks += 1;
        bookCountByCat.set(catId, (bookCountByCat.get(catId) ?? 0) + 1);
        copyCountByCat.set(catId, (copyCountByCat.get(catId) ?? 0) + (copiesByBook.get(book.documentId) ?? 0));
      }

      const enriched = categories.map((cat: any) => ({
        documentId: cat.documentId,
        code: cat.code,
        ddcCode: cat.ddcCode,
        name: cat.name,
        ddcClass: cat.ddcClass || "",
        note: cat.note || "",
        status: cat.status || "active",
        shelf: cat.shelf
          ? {
              documentId: cat.shelf.documentId,
              code: cat.shelf.code,
              zone: cat.shelf.zone || "",
              floor: cat.shelf.floor || "",
            }
          : null,
        bookCount: bookCountByCat.get(cat.documentId) ?? 0,
        copyCount: copyCountByCat.get(cat.documentId) ?? 0,
      }));

      const topCategory = [...enriched].sort((a, b) => b.bookCount - a.bookCount)[0] || null;
      const summary = {
        totalCategories: enriched.length,
        activeCategories: enriched.filter((c: any) => c.status === "active").length,
        totalBooks: books.length,
        classifiedBooks,
        totalCopies: copies.length,
        totalShelves: shelves.length,
        topCategory: topCategory
          ? {
              name: topCategory.name,
              ddcCode: topCategory.ddcCode,
              bookCount: topCategory.bookCount,
              copyCount: topCategory.copyCount,
            }
          : null,
      };

      const filtered = enriched.filter((item: any) => {
        if (status && item.status !== status) return false;
        if (shelfFilter && item.shelf?.documentId !== shelfFilter) return false;
        if (ddcGroup) {
          const lead = String(item.ddcCode || "").trim()[0];
          if (lead !== ddcGroup[0]) return false;
        }
        if (q) {
          const hay = [
            item.code,
            item.ddcCode,
            item.name,
            item.ddcClass,
            item.note,
            item.shelf?.code,
            item.shelf?.zone,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      return { data: filtered, summary, shelves };
    },

    async save(input: any, documentId?: string) {
      return strapi.db.transaction(async ({ trx }) => {
        if (documentId) await lockDocument(strapi, UID.category, documentId, trx);
        const existing = documentId ? await findCategory(documentId) : undefined;
        const data = await validateCategory(input, existing);
        const saved = existing
          ? await docs(strapi, UID.category).update({ documentId, data, populate: { shelf: true } })
          : await docs(strapi, UID.category).create({ data, populate: { shelf: true } });
        return { data: saved };
      });
    },

    async remove(documentId: string) {
      return strapi.db.transaction(async ({ trx }) => {
        await lockDocument(strapi, UID.category, documentId, trx);
        await findCategory(documentId);
        const bookCount = await docs(strapi, UID.book).count({
          filters: { category: { documentId } },
        });
        if (bookCount > 0) {
          throw new errors.ApplicationError(
            `Thể loại đang có ${bookCount} đầu sách. Hãy chuyển thể loại cho sách trước hoặc đổi trạng thái sang Ngừng sử dụng.`
          );
        }
        await docs(strapi, UID.category).delete({ documentId });
        return { data: { documentId } };
      });
    },
  };
}

export function createShelfManagement(strapi: Core.Strapi) {
  async function findShelf(documentId: string) {
    const row = await docs(strapi, UID.shelf).findOne({ documentId });
    if (!row) throw new errors.NotFoundError("Không tìm thấy kệ sách");
    return row;
  }

  async function validateShelf(input: any, existing?: any) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      fail("Dữ liệu kệ sách không hợp lệ");
    }
    const code = text(input.code, "mã kệ sách", 50, true)!.toUpperCase();
    const zone = text(input.zone, "khu vực", 100);
    const floor = text(input.floor, "tầng", 50);
    const description = text(input.description, "mô tả", 500);

    const dup = await docs(strapi, UID.shelf).findMany({
      filters: {
        code: { $eqi: code },
        ...(existing ? { documentId: { $ne: existing.documentId } } : {}),
      },
      limit: 1,
    });
    if (dup.length) fail("Mã kệ sách đã tồn tại");

    return { code, zone, floor, description };
  }

  return {
    async list() {
      const [shelves, categories, books, copies] = await Promise.all([
        docs(strapi, UID.shelf).findMany({ sort: "code:asc", limit: 500 }),
        docs(strapi, UID.category).findMany({ populate: { shelf: { fields: ["documentId"] } }, limit: 1000 }),
        docs(strapi, UID.book).findMany({ populate: { shelf: { fields: ["documentId"] } }, limit: 5000 }),
        docs(strapi, UID.copy).findMany({ populate: { shelf: { fields: ["documentId"] } }, limit: 20000 }),
      ]);

      const countBy = (rows: any[]) => {
        const map = new Map<string, number>();
        for (const r of rows) {
          const id = r.shelf?.documentId;
          if (id) map.set(id, (map.get(id) ?? 0) + 1);
        }
        return map;
      };
      const catCounts = countBy(categories);
      const bookCounts = countBy(books);
      const copyCounts = countBy(copies);

      return {
        data: shelves.map((s: any) => ({
          documentId: s.documentId,
          code: s.code,
          zone: s.zone || "",
          floor: s.floor || "",
          description: s.description || "",
          categoryCount: catCounts.get(s.documentId) ?? 0,
          bookCount: bookCounts.get(s.documentId) ?? 0,
          copyCount: copyCounts.get(s.documentId) ?? 0,
        })),
      };
    },

    async save(input: any, documentId?: string) {
      return strapi.db.transaction(async ({ trx }) => {
        if (documentId) await lockDocument(strapi, UID.shelf, documentId, trx);
        const existing = documentId ? await findShelf(documentId) : undefined;
        const data = await validateShelf(input, existing);
        const saved = existing
          ? await docs(strapi, UID.shelf).update({ documentId, data })
          : await docs(strapi, UID.shelf).create({ data });
        return { data: saved };
      });
    },

    async remove(documentId: string) {
      return strapi.db.transaction(async ({ trx }) => {
        await lockDocument(strapi, UID.shelf, documentId, trx);
        await findShelf(documentId);
        const [cats, books, copies] = await Promise.all([
          docs(strapi, UID.category).count({ filters: { shelf: { documentId } } }),
          docs(strapi, UID.book).count({ filters: { shelf: { documentId } } }),
          docs(strapi, UID.copy).count({ filters: { shelf: { documentId } } }),
        ]);
        if (cats || books || copies) {
          throw new errors.ApplicationError(
            "Kệ sách đang được gán cho thể loại, đầu sách hoặc bản sao. Vui lòng chuyển sang kệ khác trước khi xóa."
          );
        }
        await docs(strapi, UID.shelf).delete({ documentId });
        return { data: { documentId } };
      });
    },
  };
}
