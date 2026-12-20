import { factories, type Core } from "@strapi/strapi";
import { ACTIVE, UID, docs, getSettings, lateDays, todayStr } from "../../../utils/library";

const STAT_UID = "api::stat.stat";

interface MonthBucket {
  key: string;
  label: string;
  startIso: string;
  endIso: string;
  loans: number;
  returns: number;
  overdue: number;
}

function buildRecentMonths(today: string, count = 6): MonthBucket[] {
  const [year, month] = today.split("-").map(Number);
  const buckets: MonthBucket[] = [];
  for (let offset = count - 1; offset >= 0; offset--) {
    const d = new Date(Date.UTC(year, month - 1 - offset, 1));
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth() + 1;
    const mm = String(m).padStart(2, "0");
    const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
    buckets.push({
      key: `${y}-${mm}`,
      label: `Tháng ${mm}`,
      startIso: `${y}-${mm}-01T00:00:00+07:00`,
      endIso: `${y}-${mm}-${String(lastDay).padStart(2, "0")}T23:59:59.999+07:00`,
      loans: 0,
      returns: 0,
      overdue: 0,
    });
  }
  return buckets;
}

const initialsOf = (name?: string | null) => {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "ĐG";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const librarianLabel = (user: any) => {
  if (!user) return "Hệ thống";
  return user.fullName || user.username || user.email || "Thủ thư";
};

export function createStatService(strapi: Core.Strapi) {
  async function recentTransactions(query: any = {}) {
    const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
    const pageSize = Math.min(50, Math.max(1, Number.parseInt(query.pageSize, 10) || 5));
    const typeFilter = typeof query.type === "string" ? query.type : "all";
    const q = typeof query.q === "string" ? query.q.trim().toLowerCase() : "";

    const [loans, receipts] = await Promise.all([
      typeFilter === "return"
        ? Promise.resolve([])
        : strapi.db.query(UID.loan).findMany({
            populate: {
              patron: true,
              librarian: true,
              loanItems: { populate: { copy: { populate: { book: true } } } },
            },
            orderBy: [{ loanedAt: "desc" }, { id: "desc" }],
            limit: 60,
          }),
      typeFilter === "checkout"
        ? Promise.resolve([])
        : strapi.db.query(UID.returnReceipt).findMany({
            populate: {
              librarian: true,
              loanItem: {
                populate: {
                  loan: { populate: { patron: true } },
                  copy: { populate: { book: true } },
                },
              },
            },
            orderBy: [{ returnedAt: "desc" }, { id: "desc" }],
            limit: 60,
          }),
    ]);

    const rows: any[] = [];

    for (const loan of loans) {
      const items = loan.loanItems || [];
      const firstBook = items[0]?.copy?.book?.title || "Tài liệu thư viện";
      const firstAcc = items[0]?.copy?.accessionNo || "";
      const extra = items.length > 1 ? ` (+${items.length - 1} cuốn)` : "";
      rows.push({
        id: `loan-${loan.documentId}`,
        type: "checkout",
        code: loan.code,
        patronName: loan.patron?.fullName || "Độc giả",
        initials: initialsOf(loan.patron?.fullName),
        studentCode: loan.patron?.studentCode || "",
        className: loan.patron?.className || "—",
        bookTitle: `${firstBook}${extra}`,
        accessionNo: firstAcc,
        timestamp: loan.loanedAt || loan.createdAt,
        librarianName: librarianLabel(loan.librarian),
        statusLabel: "Mượn mới",
        statusTone: "primary",
      });
    }

    for (const receipt of receipts) {
      const item = receipt.loanItem;
      const patron = item?.loan?.patron;
      const late = Number(item?.lateDays || 0);
      rows.push({
        id: `return-${receipt.documentId}`,
        type: "return",
        code: receipt.code,
        patronName: patron?.fullName || "Độc giả",
        initials: initialsOf(patron?.fullName),
        studentCode: patron?.studentCode || "",
        className: patron?.className || "—",
        bookTitle: item?.copy?.book?.title || "Tài liệu thư viện",
        accessionNo: item?.copy?.accessionNo || "",
        timestamp: receipt.returnedAt || receipt.createdAt,
        librarianName: librarianLabel(receipt.librarian),
        statusLabel: late > 0 ? `Trả trễ hạn (+${late}d)` : "Đã trả sách",
        statusTone: late > 0 ? "error" : "secondary",
      });
    }

    const filtered = rows
      .filter((row) => {
        if (!q) return true;
        return [row.patronName, row.studentCode, row.className, row.bookTitle, row.accessionNo, row.code]
          .some((v) => String(v || "").toLowerCase().includes(q));
      })
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    const total = filtered.length;
    const pageCount = Math.max(1, Math.ceil(total / pageSize));
    const currentPage = Math.min(page, pageCount);
    const start = (currentPage - 1) * pageSize;

    return {
      data: filtered.slice(start, start + pageSize),
      meta: {
        pagination: {
          page: currentPage,
          pageSize,
          total,
          pageCount,
        },
      },
    };
  }

  return {
    recentTransactions,
    async dashboard() {
      const today = todayStr();
      const [year, month] = today.split("-");
      const monthStartIso = `${year}-${month}-01T00:00:00+07:00`;
      const settings = await getSettings(strapi);

      const [
        totalBooks,
        newBooksThisMonth,
        totalCopies,
        availableCopies,
        borrowedCopies,
        processingCopies,
        lostCopies,
        totalPatrons,
        activePatrons,
        totalCategories,
        pendingRequests,
      ] = await Promise.all([
        docs(strapi, UID.book).count({}),
        docs(strapi, UID.book).count({ filters: { createdAt: { $gte: monthStartIso } } }),
        docs(strapi, UID.copy).count({}),
        docs(strapi, UID.copy).count({ filters: { circulationStatus: "available" } }),
        docs(strapi, UID.copy).count({ filters: { circulationStatus: "borrowed" } }),
        docs(strapi, UID.copy).count({ filters: { circulationStatus: "processing" } }),
        docs(strapi, UID.copy).count({ filters: { circulationStatus: "lost" } }),
        docs(strapi, UID.patron).count({}),
        docs(strapi, UID.patron).count({ filters: { cardStatus: "active" } }),
        docs(strapi, UID.category).count({}),
        (strapi.contentTypes as Record<string, any>)["api::loan-request.loan-request"]
          ? docs(strapi, "api::loan-request.loan-request").count({ filters: { status: "pending" } })
          : Promise.resolve(0),
      ]);

      const issueCopies = processingCopies + lostCopies;
      const pct = (part: number, total: number) =>
        total > 0 ? Number(((part / total) * 100).toFixed(1)) : 0;

      // Active loan items + returned items for accurate fines, overdue, trends, and category ranking
      const allItems: any[] = await strapi.db.query(UID.loanItem).findMany({
        populate: {
          loan: { populate: { patron: true, librarian: true } },
          copy: { populate: { book: { populate: { category: true } } } },
        },
        limit: 10000,
      });

      const activeItems = allItems.filter((item) => ACTIVE.includes(item.status));
      const overdueActive = activeItems
        .filter((item) => item.dueDate && item.dueDate < today)
        .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)));

      let collectedFine = 0;
      let unpaidFine = 0;
      const categoryCounts = new Map<string, { documentId: string; name: string; code: string; count: number }>();

      const months = buildRecentMonths(today, 6);
      const monthMap = new Map(months.map((m) => [m.key, m]));

      for (const item of allItems) {
        const fine = Number(item.fine || 0);
        if (ACTIVE.includes(item.status)) {
          const days = lateDays(item.dueDate, today);
          if (days > 0) unpaidFine += days * settings.finePerDay;
        } else if (fine > 0) {
          if (item.fineCollected) collectedFine += fine;
          else unpaidFine += fine;
        }

        const cat = item.copy?.book?.category;
        if (cat?.documentId) {
          const current = categoryCounts.get(cat.documentId) ?? {
            documentId: cat.documentId,
            name: cat.name || "Khác",
            code: cat.code || "",
            count: 0,
          };
          current.count += 1;
          categoryCounts.set(cat.documentId, current);
        }

        const loanedAt = item.loan?.loanedAt || item.createdAt;
        if (loanedAt) {
          const key = todayStr(new Date(loanedAt)).slice(0, 7);
          const bucket = monthMap.get(key);
          if (bucket) bucket.loans += 1;
        }

        if (item.returnedAt) {
          const retKey = todayStr(new Date(item.returnedAt)).slice(0, 7);
          const bucket = monthMap.get(retKey);
          if (bucket) bucket.returns += 1;
        }

        if (item.dueDate) {
          const dueKey = String(item.dueDate).slice(0, 7);
          const bucket = monthMap.get(dueKey);
          if (bucket) {
            const wasLate =
              (item.returnedAt && todayStr(new Date(item.returnedAt)) > item.dueDate) ||
              (ACTIVE.includes(item.status) && item.dueDate < today);
            if (wasLate) bucket.overdue += 1;
          }
        }
      }

      const topCategories = [...categoryCounts.values()]
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      const peakMonth = months.reduce(
        (best, cur) => (cur.loans > best.loans ? cur : best),
        months[0],
      );

      const urgentOverdueItems = overdueActive.slice(0, 10).map((item) => {
        const days = lateDays(item.dueDate, today);
        return {
          loanItemId: item.documentId,
          loanCode: item.loan?.code || "",
          patronId: item.loan?.patron?.documentId || "",
          patronName: item.loan?.patron?.fullName || "Độc giả",
          studentCode: item.loan?.patron?.studentCode || "",
          className: item.loan?.patron?.className || "Chưa cập nhật",
          email: item.loan?.patron?.email || null,
          bookTitle: item.copy?.book?.title || "Tài liệu",
          accessionNo: item.copy?.accessionNo || "",
          dueDate: item.dueDate,
          lateDays: days,
          estimatedFine: days * settings.finePerDay,
        };
      });

      const recent = await recentTransactions({ page: 1, pageSize: 5 });

      const payload = {
        generatedAt: new Date().toISOString(),
        today,
        kpi: {
          totalBooks,
          newBooksThisMonth,
          totalCopies,
          availableCopies,
          borrowedCopies,
          issueCopies,
          totalPatrons,
          activePatrons,
          borrowingItems: activeItems.length,
          circulationRate: pct(borrowedCopies, totalCopies),
          overdueItems: overdueActive.length,
          collectedFine,
          unpaidFine,
          pendingRequests,
        },
        monthlyTrend: {
          months: months.map(({ key, label, loans, returns, overdue }) => ({
            key,
            label,
            loans,
            returns,
            overdue,
          })),
          peakMonth: peakMonth ? { key: peakMonth.key, label: peakMonth.label, loans: peakMonth.loans } : null,
        },
        topCategories: {
          totalCategories,
          items: topCategories,
        },
        inventoryDistribution: {
          total: totalCopies,
          available: { count: availableCopies, percent: pct(availableCopies, totalCopies) },
          borrowed: { count: borrowedCopies, percent: pct(borrowedCopies, totalCopies) },
          issue: { count: issueCopies, percent: pct(issueCopies, totalCopies) },
        },
        urgentOverdue: {
          total: overdueActive.length,
          over7DaysCount: overdueActive.filter((i) => lateDays(i.dueDate, today) > 7).length,
          finePerDay: settings.finePerDay,
          items: urgentOverdueItems,
        },
        recentTransactions: recent,
      };

      const snapshot = await saveDailySnapshot(strapi, payload);

      return {
        ...payload,
        snapshotId: snapshot.documentId,
      };
    },
    async snapshot() {
      const result = await this.dashboard();
      const existing = await docs(strapi, STAT_UID).findFirst({
        filters: { snapshotDate: { $eq: result.today } },
      });
      return { data: existing, dashboard: result };
    },
  };
}

async function saveDailySnapshot(strapi: Core.Strapi, payload: {
  generatedAt: string;
  today: string;
  kpi: Record<string, number>;
  monthlyTrend: unknown;
  topCategories: unknown;
  inventoryDistribution: unknown;
  urgentOverdue: unknown;
}) {
  return strapi.db.transaction(async ({ trx }) => {
    await strapi.db.connection
      .raw("SELECT pg_advisory_xact_lock(hashtext(?))", [`stat-snapshot:${payload.today}`])
      .transacting(trx);

    const existing = await docs(strapi, STAT_UID).findFirst({
      filters: { snapshotDate: { $eq: payload.today } },
    });

    const data = {
      snapshotDate: payload.today,
      generatedAt: payload.generatedAt,
      ...payload.kpi,
      monthlyTrend: payload.monthlyTrend,
      topCategories: payload.topCategories,
      inventoryDistribution: payload.inventoryDistribution,
      urgentOverdue: payload.urgentOverdue,
    };

    if (existing) {
      return docs(strapi, STAT_UID).update({ documentId: existing.documentId, data });
    }
    return docs(strapi, STAT_UID).create({ data });
  });
}

export default factories.createCoreService(STAT_UID, ({ strapi }) => createStatService(strapi));
