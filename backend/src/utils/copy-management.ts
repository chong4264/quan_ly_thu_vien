import type { Core } from "@strapi/strapi";
import { errors } from "@strapi/utils";
import { ACTIVE, docs, todayStr, UID } from "./library";
import { lockDocument, lockCodeAllocation } from "./circulation-locks";

const CONDITIONS = ["new", "good", "worn", "damaged"] as const;
const CIRCULATION_STATUSES = ["available", "borrowed", "processing", "lost"] as const;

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

export function createCopyManagement(strapi: Core.Strapi) {
  async function findCopy(documentId: string) {
    const copy = await docs(strapi, UID.copy).findOne({
      documentId,
      populate: { book: true, shelf: true },
    });
    if (!copy) throw new errors.NotFoundError("Không tìm thấy bản sao");
    return copy;
  }

  async function nextSequences() {
    const allCopies = await strapi.db.query(UID.copy).findMany({
      select: ["accessionNo", "barcode"],
    });
    const usedAcc = new Set(allCopies.map((c: any) => String(c.accessionNo || "").toUpperCase()));
    const usedBar = new Set(allCopies.map((c: any) => String(c.barcode || "").toUpperCase()));

    let accSeq = allCopies.length + 1;
    let barSeq = allCopies.length + 1;

    return {
      usedAcc,
      usedBar,
      nextAcc() {
        let code = `DKCB-${String(accSeq).padStart(4, "0")}`;
        while (usedAcc.has(code.toUpperCase())) {
          accSeq += 1;
          code = `DKCB-${String(accSeq).padStart(4, "0")}`;
        }
        usedAcc.add(code.toUpperCase());
        accSeq += 1;
        return code;
      },
      nextBarcode() {
        let code = `893${String(barSeq).padStart(10, "0")}`;
        while (usedBar.has(code.toUpperCase())) {
          barSeq += 1;
          code = `893${String(barSeq).padStart(10, "0")}`;
        }
        usedBar.add(code.toUpperCase());
        barSeq += 1;
        return code;
      },
    };
  }

  async function copyDto(copy: any, activeLoanMap: Map<string, any>) {
    const active = activeLoanMap.get(copy.documentId) || null;
    return {
      documentId: copy.documentId,
      accessionNo: copy.accessionNo,
      barcode: copy.barcode,
      condition: copy.condition || "good",
      circulationStatus: copy.circulationStatus || "available",
      importedAt: copy.importedAt || null,
      book: copy.book
        ? {
            documentId: copy.book.documentId,
            title: copy.book.title,
            author: copy.book.author,
            isbn: copy.book.isbn || "",
            edition: copy.book.edition || null,
          }
        : null,
      shelf: copy.shelf
        ? {
            documentId: copy.shelf.documentId,
            code: copy.shelf.code,
            zone: copy.shelf.zone || "",
            floor: copy.shelf.floor || "",
          }
        : null,
      activeLoan: active,
    };
  }

  return {
    async list(query: any) {
      const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
      const pageSize = Math.min(100, Math.max(1, Number.parseInt(query.pageSize, 10) || 10));
      const q = typeof query.q === "string" ? query.q.trim().slice(0, 120) : "";
      const shelf = typeof query.shelf === "string" ? query.shelf.trim() : "";
      const condition = typeof query.condition === "string" ? query.condition.trim() : "";
      const circulationStatus = typeof query.circulationStatus === "string" ? query.circulationStatus.trim() : "";
      const book = typeof query.book === "string" ? query.book.trim() : "";

      const clauses: any[] = [];
      if (q) {
        clauses.push({
          $or: [
            { accessionNo: { $containsi: q } },
            { barcode: { $containsi: q } },
            { book: { title: { $containsi: q } } },
            { book: { author: { $containsi: q } } },
            { book: { isbn: { $containsi: q } } },
          ],
        });
      }
      if (shelf) clauses.push({ shelf: { documentId: shelf } });
      if (condition) {
        if (!CONDITIONS.includes(condition as any)) fail("Bộ lọc tình trạng không hợp lệ");
        clauses.push({ condition });
      }
      if (circulationStatus) {
        if (!CIRCULATION_STATUSES.includes(circulationStatus as any)) fail("Bộ lọc trạng thái lưu thông không hợp lệ");
        clauses.push({ circulationStatus });
      }
      if (book) clauses.push({ book: { documentId: book } });

      const where = clauses.length ? { $and: clauses } : {};
      const repo = strapi.db.query(UID.copy);
      // Count rows in the database. Selecting only status fields through joined
      // relations can collapse copies with identical values into DISTINCT rows.
      const countStates = async (scope: any = {}) => {
        const count = (extra: any = {}) => repo.count({ where: { $and: [scope, extra] } });
        const [total, available, borrowed, processing, lost, damaged] = await Promise.all([
          count(), count({ circulationStatus: 'available' }), count({ circulationStatus: 'borrowed' }),
          count({ circulationStatus: 'processing' }), count({ circulationStatus: 'lost' }), count({ condition: 'damaged' }),
        ]);
        return { total, available, borrowed, processing, lost, damaged };
      };
      if (query.group === 'book') {
        const books = strapi.db.query(UID.book);
        const bookWhere = clauses.length ? { copies: where } : {};
        const total = await books.count({ where: bookWhere });
        const pageCount = Math.max(1, Math.ceil(total / pageSize));
        const currentPage = Math.min(page, pageCount);
        const titles = await books.findMany({
          where: bookWhere, select: ['documentId', 'title', 'author', 'isbn'],
          orderBy: [{ title: 'asc' }, { id: 'asc' }],
          offset: (currentPage - 1) * pageSize, limit: pageSize,
        });
        const data = await Promise.all(titles.map(async (book: any) => {
          const scope = { $and: [where, { book: { documentId: book.documentId } }] };
          return { ...book, ...await countStates(scope) };
        }));
        return { data, summary: await countStates(),
          meta: { pagination: { page: currentPage, pageSize, total, pageCount } } };
      }
      const [total, summary] = await Promise.all([
        repo.count({ where }),
        countStates(),
      ]);

      const pageCount = Math.max(1, Math.ceil(total / pageSize));
      const currentPage = Math.min(page, pageCount);
      const copies = await repo.findMany({
        where,
        populate: { book: true, shelf: true },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        offset: (currentPage - 1) * pageSize,
        limit: pageSize,
      });

      const copyIds = copies.map((c: any) => c.documentId);
      const activeItems = copyIds.length
        ? await docs(strapi, UID.loanItem).findMany({
            filters: {
              copy: { documentId: { $in: copyIds } },
              status: { $in: ACTIVE },
            },
            populate: {
              copy: { fields: ["documentId"] },
              loan: { populate: { patron: { fields: ["fullName", "studentCode"] } } },
            },
            limit: copyIds.length * 2,
          })
        : [];

      const activeLoanMap = new Map<string, any>();
      for (const item of activeItems) {
        const cid = item.copy?.documentId;
        if (!cid) continue;
        activeLoanMap.set(cid, {
          loanCode: item.loan?.code || "",
          dueDate: item.dueDate,
          patronName: item.loan?.patron?.fullName || "",
          studentCode: item.loan?.patron?.studentCode || "",
        });
      }

      const data = await Promise.all(copies.map((c: any) => copyDto(c, activeLoanMap)));
      return {
        data,
        summary,
        meta: { pagination: { page: currentPage, pageSize, total, pageCount } },
      };
    },

    async options() {
      const [books, shelves] = await Promise.all([
        docs(strapi, UID.book).findMany({
          populate: { shelf: { fields: ["documentId", "code"] } },
          sort: "title:asc",
          limit: 1000,
        }),
        docs(strapi, UID.shelf).findMany({
          sort: "code:asc",
          limit: 500,
        }),
      ]);
      return {
        books: books.map((b: any) => ({
          documentId: b.documentId,
          title: b.title,
          author: b.author,
          isbn: b.isbn || "",
          defaultShelfId: b.shelf?.documentId || "",
        })),
        shelves: shelves.map((s: any) => ({
          documentId: s.documentId,
          code: s.code,
          zone: s.zone || "",
          floor: s.floor || "",
        })),
      };
    },

    async history(documentId: string) {
      const copy = await findCopy(documentId);
      const items = await docs(strapi, UID.loanItem).findMany({
        filters: { copy: { documentId } },
        populate: {
          loan: { populate: { patron: { fields: ["fullName", "studentCode", "className"] } } },
        },
        sort: ["createdAt:desc", "id:desc"],
        limit: 100,
      });

      return {
        copy: {
          documentId: copy.documentId,
          accessionNo: copy.accessionNo,
          barcode: copy.barcode,
          bookTitle: copy.book?.title || "",
        },
        history: items.map((item: any) => ({
          documentId: item.documentId,
          loanCode: item.loan?.code || "",
          loanedAt: item.loan?.loanedAt || item.createdAt,
          dueDate: item.dueDate,
          returnedAt: item.returnedAt || null,
          returnCondition: item.returnCondition || null,
          status: item.status,
          fine: Number(item.fine || 0),
          patron: item.loan?.patron
            ? {
                fullName: item.loan.patron.fullName,
                studentCode: item.loan.patron.studentCode,
                className: item.loan.patron.className,
              }
            : null,
        })),
      };
    },

    async create(input: any) {
      if (!input || typeof input !== "object" || Array.isArray(input)) {
        fail("Dữ liệu bản sao không hợp lệ");
      }
      const bookId = text(input.book, "đầu sách", 80, true)!;
      const book = await docs(strapi, UID.book).findOne({
        documentId: bookId,
        populate: { shelf: true },
      });
      if (!book) fail("Đầu sách được chọn không tồn tại");

      let shelfId: string | null = book.shelf?.documentId ?? null;
      if (input.shelf !== undefined) {
        if (input.shelf) {
          const shelf = await docs(strapi, UID.shelf).findOne({ documentId: String(input.shelf) });
          if (!shelf) fail("Kệ sách được chọn không tồn tại");
          shelfId = shelf.documentId;
        } else {
          shelfId = null;
        }
      }

      const condition = input.condition || "new";
      if (!CONDITIONS.includes(condition)) fail("Tình trạng vật lý không hợp lệ");
      const circulationStatus = input.circulationStatus || "available";
      if (!["available", "processing"].includes(circulationStatus)) {
        fail("Trạng thái ban đầu chỉ có thể là Sẵn sàng hoặc Đang xử lý");
      }
      const importedAt =
        typeof input.importedAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.importedAt)
          ? input.importedAt
          : todayStr();

      const quantity = input.quantity == null ? 1 : Number(input.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
        fail("Số lượng bản sao tạo mới phải từ 1 đến 50");
      }

      return strapi.db.transaction(async ({ trx }) => {
        await lockCodeAllocation(strapi, UID.copy, trx);
        const seq = await nextSequences();
        const manualAcc = quantity === 1 ? text(input.accessionNo, "mã ĐKCB", 60) : null;
        const manualBar = quantity === 1 ? text(input.barcode, "mã vạch", 60) : null;
        // Generated codes are reserved by nextAcc/nextBarcode themselves.
        // Only manually entered values need the duplicate check here.
        if (manualAcc && seq.usedAcc.has(manualAcc.toUpperCase())) fail("Mã ĐKCB đã tồn tại");
        if (manualBar && seq.usedBar.has(manualBar.toUpperCase())) fail("Mã vạch (Barcode) đã tồn tại");
        const created: any[] = [];

        for (let i = 0; i < quantity; i++) {
          const accessionNo = manualAcc || seq.nextAcc();
          const barcode = manualBar || seq.nextBarcode();

          const row = await docs(strapi, UID.copy).create({
            data: {
              accessionNo,
              barcode,
              condition,
              circulationStatus,
              importedAt,
              book: book.documentId,
              shelf: shelfId,
            },
            populate: { book: true, shelf: true },
          });
          created.push(row);
        }

        return { data: created, count: created.length };
      });
    },

    async update(documentId: string, input: any) {
      if (!input || typeof input !== "object" || Array.isArray(input)) {
        fail("Dữ liệu cập nhật bản sao không hợp lệ");
      }

      return strapi.db.transaction(async ({ trx }) => {
        await lockCodeAllocation(strapi, UID.copy, trx);
        await lockDocument(strapi, UID.copy, documentId, trx);
        const existing = await findCopy(documentId);

        const activeLoanCount = await docs(strapi, UID.loanItem).count({
          filters: { copy: { documentId }, status: { $in: ACTIVE } },
        });

        const data: Record<string, any> = {};

        if (input.accessionNo !== undefined) {
          const accessionNo = text(input.accessionNo, "mã ĐKCB", 60, true)!;
          const dup = await docs(strapi, UID.copy).findMany({
            filters: { accessionNo: { $eqi: accessionNo }, documentId: { $ne: documentId } },
            limit: 1,
          });
          if (dup.length) fail("Mã ĐKCB đã tồn tại");
          data.accessionNo = accessionNo;
        }

        if (input.barcode !== undefined) {
          const barcode = text(input.barcode, "mã vạch", 60, true)!;
          const dup = await docs(strapi, UID.copy).findMany({
            filters: { barcode: { $eqi: barcode }, documentId: { $ne: documentId } },
            limit: 1,
          });
          if (dup.length) fail("Mã vạch (Barcode) đã tồn tại");
          data.barcode = barcode;
        }

        if (input.book !== undefined) {
          const bookId = text(input.book, "đầu sách", 80, true)!;
          const book = await docs(strapi, UID.book).findOne({ documentId: bookId });
          if (!book) fail("Đầu sách không tồn tại");
          data.book = book.documentId;
        }

        if (input.shelf !== undefined) {
          if (input.shelf) {
            const shelf = await docs(strapi, UID.shelf).findOne({ documentId: String(input.shelf) });
            if (!shelf) fail("Kệ sách không tồn tại");
            data.shelf = shelf.documentId;
          } else {
            data.shelf = null;
          }
        }

        if (input.condition !== undefined) {
          if (!CONDITIONS.includes(input.condition)) fail("Tình trạng vật lý không hợp lệ");
          data.condition = input.condition;
        }

        if (input.circulationStatus !== undefined) {
          if (!CIRCULATION_STATUSES.includes(input.circulationStatus)) {
            fail("Trạng thái lưu thông không hợp lệ");
          }
          if (activeLoanCount > 0 && input.circulationStatus === "available") {
            throw new errors.ApplicationError(
              "Bản sao đang có phiếu mượn hoạt động. Vui lòng xử lý tại Quầy trả sách."
            );
          }
          if (activeLoanCount === 0 && input.circulationStatus === "borrowed") {
            throw new errors.ApplicationError(
              "Không thể chuyển thủ công sang Đang mượn khi chưa có phiếu mượn."
            );
          }
          data.circulationStatus = input.circulationStatus;
        }

        if (input.importedAt !== undefined) {
          data.importedAt =
            typeof input.importedAt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.importedAt)
              ? input.importedAt
              : existing.importedAt;
        }

        const updated = await docs(strapi, UID.copy).update({
          documentId,
          data,
          populate: { book: true, shelf: true },
        });
        return { data: updated };
      });
    },

    async bulk(body: any) {
      const ids: string[] = Array.isArray(body?.ids)
        ? [...new Set<string>(body.ids.map(String).filter(Boolean))]
        : [];
      const action = String(body?.action || "");
      if (!ids.length || ids.length > 100) fail("Vui lòng chọn từ 1 đến 100 bản sao");

      return strapi.db.transaction(async ({ trx }) => {
        let shelfId: string | null = null;
        if (action === "move_shelf") {
          if (body?.shelfId) {
            const shelf = await docs(strapi, UID.shelf).findOne({ documentId: String(body.shelfId) });
            if (!shelf) fail("Kệ sách đích không tồn tại");
            shelfId = shelf.documentId;
          }
        }

        const updated: string[] = [];
        const skipped: { documentId: string; reason: string }[] = [];

        for (const id of ids) {
          await lockDocument(strapi, UID.copy, id, trx);
          const copy = await docs(strapi, UID.copy).findOne({ documentId: id });
          if (!copy) {
            skipped.push({ documentId: id, reason: "Không tìm thấy bản sao" });
            continue;
          }
          const activeLoanCount = await docs(strapi, UID.loanItem).count({
            filters: { copy: { documentId: id }, status: { $in: ACTIVE } },
          });

          if (action === "move_shelf") {
            await docs(strapi, UID.copy).update({ documentId: id, data: { shelf: shelfId } });
            updated.push(id);
          } else if (action === "mark_damaged") {
            await docs(strapi, UID.copy).update({
              documentId: id,
              data: {
                condition: "damaged",
                ...(activeLoanCount === 0 ? { circulationStatus: "processing" } : {}),
              },
            });
            updated.push(id);
          } else if (action === "mark_processing") {
            if (activeLoanCount > 0) {
              skipped.push({ documentId: id, reason: `${copy.accessionNo} đang được mượn` });
              continue;
            }
            await docs(strapi, UID.copy).update({ documentId: id, data: { circulationStatus: "processing" } });
            updated.push(id);
          } else if (action === "mark_available") {
            if (activeLoanCount > 0) {
              skipped.push({ documentId: id, reason: `${copy.accessionNo} đang được mượn` });
              continue;
            }
            await docs(strapi, UID.copy).update({ documentId: id, data: { circulationStatus: "available" } });
            updated.push(id);
          } else {
            fail("Hành động hàng loạt không hợp lệ");
          }
        }

        return { updated, skipped };
      });
    },

    async remove(documentId: string) {
      return strapi.db.transaction(async ({ trx }) => {
        await lockDocument(strapi, UID.copy, documentId, trx);
        await findCopy(documentId);
        const historyCount = await docs(strapi, UID.loanItem).count({
          filters: { copy: { documentId } },
        });
        if (historyCount > 0) {
          throw new errors.ApplicationError(
            "Bản sao đã có lịch sử mượn trả. Hãy chuyển sang Đang xử lý hoặc Báo mất để lưu vết."
          );
        }
        await docs(strapi, UID.copy).delete({ documentId });
        return { data: { documentId } };
      });
    },
  };
}
