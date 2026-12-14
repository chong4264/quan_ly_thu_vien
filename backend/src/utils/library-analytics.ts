import type { Core } from "@strapi/strapi";
import { ACTIVE, docs, getSettings, lateDays, todayStr, UID } from "./library";

const TZ = "Asia/Ho_Chi_Minh";

function vnDateStr(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(d);
}

function vnMonthKey(iso?: string | null): string {
  return vnDateStr(iso).slice(0, 7);
}

function vnHourDecimal(iso?: string | null): number | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return hour + minute / 60;
}

function lastNMonths(count = 6) {
  const now = new Date();
  const list: { key: string; label: string; shortLabel: string }[] = [];
  const vnNow = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(now);
  const [y, m] = vnNow.split("-").map(Number);

  for (let i = count - 1; i >= 0; i--) {
    const dt = new Date(Date.UTC(y, m - 1 - i, 1));
    const yy = dt.getUTCFullYear();
    const mm = dt.getUTCMonth() + 1;
    const key = `${yy}-${String(mm).padStart(2, "0")}`;
    list.push({
      key,
      label: `Tháng ${String(mm).padStart(2, "0")}/${yy}`,
      shortLabel: `T${mm}/${String(yy).slice(2)}`,
    });
  }
  return list;
}

function computeDateRange(range: string, from?: string, to?: string) {
  const today = todayStr();
  const [y, m] = today.split("-").map(Number);

  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from) && to && /^\d{4}-\d{2}-\d{2}$/.test(to)) {
    return { fromDate: from, toDate: to };
  }
  if (range === "month") {
    return { fromDate: `${y}-${String(m).padStart(2, "0")}-01`, toDate: today };
  }
  if (range === "quarter") {
    const dt = new Date(Date.UTC(y, m - 1, Number(today.slice(8, 10)) - 90));
    return { fromDate: dt.toISOString().slice(0, 10), toDate: today };
  }
  if (range === "year") {
    return { fromDate: `${y}-01-01`, toDate: today };
  }
  return { fromDate: "", toDate: "" };
}

export function createLibraryAnalytics(strapi: Core.Strapi) {
  return {
    async dashboard() {
      const today = todayStr();
      const thisMonth = today.slice(0, 7);
      const { finePerDay } = await getSettings(strapi);

      const [books, copies, patrons, categories, loanItems, loans, receipts] = await Promise.all([
        docs(strapi, UID.book).findMany({ fields: ["documentId", "createdAt"], limit: 10000 }),
        docs(strapi, UID.copy).findMany({ fields: ["documentId", "circulationStatus", "condition"], limit: 50000 }),
        docs(strapi, UID.patron).findMany({ fields: ["documentId", "cardStatus"], limit: 20000 }),
        docs(strapi, UID.category).findMany({ fields: ["documentId", "name"], limit: 500 }),
        docs(strapi, UID.loanItem).findMany({
          populate: {
            loan: { populate: { patron: { fields: ["documentId", "fullName", "studentCode", "className", "email"] } } },
            copy: { populate: { book: { populate: { category: { fields: ["documentId", "name"] } } } } },
          },
          limit: 50000,
        }),
        docs(strapi, UID.loan).findMany({
          populate: {
            patron: { fields: ["fullName", "studentCode", "className"] },
            librarian: { fields: ["username"] },
            loanItems: { populate: { copy: { populate: { book: { fields: ["title"] } } } } },
          },
          sort: ["loanedAt:desc", "id:desc"],
          limit: 20,
        }),
        docs(strapi, UID.returnReceipt).findMany({
          populate: {
            librarian: { fields: ["username"] },
            loanItem: {
              populate: {
                loan: { populate: { patron: { fields: ["fullName", "studentCode", "className"] } } },
                copy: { populate: { book: { fields: ["title"] } } },
              },
            },
          },
          sort: ["returnedAt:desc", "id:desc"],
          limit: 20,
        }),
      ]);

      const booksThisMonth = books.filter((b: any) => vnMonthKey(b.createdAt) === thisMonth).length;
      const availableCopies = copies.filter((c: any) => c.circulationStatus === "available").length;
      const borrowedCopies = copies.filter((c: any) => c.circulationStatus === "borrowed").length;
      const otherCopies = Math.max(0, copies.length - availableCopies - borrowedCopies);
      const activePatrons = patrons.filter((p: any) => p.cardStatus === "active" || p.cardStatus === "warning").length;

      const activeItems = loanItems.filter((i: any) => ACTIVE.includes(i.status));
      const overdueItems = activeItems.filter((i: any) => lateDays(i.dueDate, today) > 0);
      const collectedFines = loanItems
        .filter((i: any) => i.fineCollected)
        .reduce((sum: number, i: any) => sum + Number(i.fine || 0), 0);

      // Xu hướng 6 tháng gần nhất
      const months = lastNMonths(6);
      const monthBuckets = new Map(months.map((m) => [m.key, { ...m, borrowed: 0, returned: 0, overdue: 0 }]));
      for (const item of loanItems) {
        const loanMonth = vnMonthKey(item.loan?.loanedAt || item.createdAt);
        if (monthBuckets.has(loanMonth)) {
          monthBuckets.get(loanMonth)!.borrowed += 1;
        }
        if (item.returnedAt) {
          const retMonth = vnMonthKey(item.returnedAt);
          if (monthBuckets.has(retMonth)) {
            monthBuckets.get(retMonth)!.returned += 1;
          }
        }
        if (ACTIVE.includes(item.status) && lateDays(item.dueDate, today) > 0) {
          const dueMonth = String(item.dueDate || "").slice(0, 7);
          if (monthBuckets.has(dueMonth)) {
            monthBuckets.get(dueMonth)!.overdue += 1;
          }
        } else if (Number(item.lateDays || 0) > 0 && item.returnedAt) {
          const retMonth = vnMonthKey(item.returnedAt);
          if (monthBuckets.has(retMonth)) {
            monthBuckets.get(retMonth)!.overdue += 1;
          }
        }
      }

      // Top 5 thể loại
      const catCounts = new Map<string, number>();
      for (const item of loanItems) {
        const catName = item.copy?.book?.category?.name || "Chưa phân loại";
        catCounts.set(catName, (catCounts.get(catName) ?? 0) + 1);
      }
      const sortedCats = [...catCounts.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);
      const maxCatCount = sortedCats[0]?.count || 1;
      const topCategories = sortedCats.map((c) => ({
        ...c,
        percentage: Math.round((c.count / maxCatCount) * 100),
      }));

      // Giao dịch lưu thông gần nhất (ghép mượn + trả)
      const txList: any[] = [];
      for (const loan of loans) {
        const firstCopy = loan.loanItems?.[0]?.copy;
        const count = (loan.loanItems || []).length;
        txList.push({
          id: `loan-${loan.documentId}`,
          type: "borrow",
          code: loan.code,
          patronName: loan.patron?.fullName || "Độc giả",
          patronCode: loan.patron?.studentCode || "",
          className: loan.patron?.className || "",
          bookTitle: count > 1 ? `${firstCopy?.book?.title || "Tài liệu"} (+${count - 1} cuốn)` : firstCopy?.book?.title || "Tài liệu",
          accessionNo: firstCopy?.accessionNo || "",
          at: loan.loanedAt || loan.createdAt,
          librarian: loan.librarian?.username || "Thủ thư",
          statusText: "Mượn mới",
          isLate: false,
        });
      }
      for (const rec of receipts) {
        const item = rec.loanItem;
        const late = Number(item?.lateDays || 0);
        txList.push({
          id: `ret-${rec.documentId}`,
          type: "return",
          code: rec.code,
          patronName: item?.loan?.patron?.fullName || "Độc giả",
          patronCode: item?.loan?.patron?.studentCode || "",
          className: item?.loan?.patron?.className || "",
          bookTitle: item?.copy?.book?.title || "Tài liệu",
          accessionNo: item?.copy?.accessionNo || "",
          at: rec.returnedAt || rec.createdAt,
          librarian: rec.librarian?.username || "Thủ thư",
          statusText: late > 0 ? `Trả trễ (+${late}d)` : "Đã trả sách",
          isLate: late > 0,
        });
      }
      txList.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());

      // Cảnh báo quá hạn
      const overdueAlerts = overdueItems
        .map((item: any) => {
          const days = lateDays(item.dueDate, today);
          return {
            loanItemId: item.documentId,
            patronDocumentId: item.loan?.patron?.documentId || "",
            patronName: item.loan?.patron?.fullName || "Độc giả",
            studentCode: item.loan?.patron?.studentCode || "",
            className: item.loan?.patron?.className || "",
            email: item.loan?.patron?.email || "",
            bookTitle: item.copy?.book?.title || "Tài liệu",
            accessionNo: item.copy?.accessionNo || "",
            dueDate: item.dueDate,
            lateDays: days,
            estimatedFine: days * finePerDay,
          };
        })
        .sort((a: any, b: any) => b.lateDays - a.lateDays);

      const totalCopyCount = copies.length || 1;
      return {
        today,
        finePerDay,
        kpis: {
          totalBooks: books.length,
          booksThisMonth,
          totalCopies: copies.length,
          availableCopies,
          activePatrons,
          borrowingCount: activeItems.length,
          circulationRate: Math.round((borrowedCopies / totalCopyCount) * 1000) / 10,
          overdueCount: overdueItems.length,
          collectedFines,
        },
        monthlyTrend: [...monthBuckets.values()],
        topCategories,
        totalCategories: categories.length,
        inventoryBreakdown: {
          available: availableCopies,
          borrowed: borrowedCopies,
          other: otherCopies,
          availablePct: copies.length ? Math.round((availableCopies / copies.length) * 1000) / 10 : 0,
          borrowedPct: copies.length ? Math.round((borrowedCopies / copies.length) * 1000) / 10 : 0,
          otherPct: copies.length ? Math.round((otherCopies / copies.length) * 1000) / 10 : 0,
        },
        recentTransactions: txList.slice(0, 15),
        overdueAlerts,
      };
    },

    async reports(query: any) {
      const today = todayStr();
      const range = typeof query.range === "string" ? query.range : "year";
      const patronTypeFilter = typeof query.patronType === "string" ? query.patronType.trim() : "";
      const { fromDate, toDate } = computeDateRange(
        range,
        typeof query.from === "string" ? query.from : undefined,
        typeof query.to === "string" ? query.to : undefined
      );
      const { finePerDay } = await getSettings(strapi);

      const [patronTypes, loanItems] = await Promise.all([
        docs(strapi, UID.patronType).findMany({ sort: "name:asc", limit: 100 }),
        docs(strapi, UID.loanItem).findMany({
          populate: {
            loan: {
              populate: {
                patron: {
                  populate: { patronType: { fields: ["documentId", "name"] } },
                },
              },
            },
            copy: {
              populate: {
                book: {
                  populate: { category: { fields: ["documentId", "name"] } },
                },
              },
            },
          },
          limit: 50000,
        }),
      ]);

      const inDateRange = (iso?: string | null) => {
        if (!fromDate && !toDate) return true;
        const d = vnDateStr(iso);
        if (!d) return false;
        if (fromDate && d < fromDate) return false;
        if (toDate && d > toDate) return false;
        return true;
      };

      const matchesPatronType = (item: any) => {
        if (!patronTypeFilter) return true;
        return item.loan?.patron?.patronType?.documentId === patronTypeFilter;
      };

      const scopedItems = loanItems.filter((item: any) => matchesPatronType(item));
      const borrowedInRange = scopedItems.filter((item: any) => inDateRange(item.loan?.loanedAt || item.createdAt));
      const returnedInRange = scopedItems.filter((item: any) => item.returnedAt && inDateRange(item.returnedAt));
      const onTimeReturned = returnedInRange.filter((item: any) => Number(item.lateDays || 0) === 0);

      const overdueRecovered = returnedInRange.filter((item: any) => Number(item.lateDays || 0) > 0).length;
      const activeOverdueItems = scopedItems.filter(
        (item: any) => ACTIVE.includes(item.status) && lateDays(item.dueDate, today) > 0
      );

      const collectedFines = returnedInRange
        .filter((item: any) => item.fineCollected)
        .reduce((sum: number, item: any) => sum + Number(item.fine || 0), 0);

      // Xu hướng 6 tháng gần nhất
      const months = lastNMonths(6);
      const monthBuckets = new Map(months.map((m) => [m.key, { ...m, borrowed: 0, returned: 0, overdue: 0 }]));
      for (const item of scopedItems) {
        const loanMonth = vnMonthKey(item.loan?.loanedAt || item.createdAt);
        if (monthBuckets.has(loanMonth)) monthBuckets.get(loanMonth)!.borrowed += 1;
        if (item.returnedAt) {
          const retMonth = vnMonthKey(item.returnedAt);
          if (monthBuckets.has(retMonth)) monthBuckets.get(retMonth)!.returned += 1;
        }
        if (ACTIVE.includes(item.status) && lateDays(item.dueDate, today) > 0) {
          const dueMonth = String(item.dueDate || "").slice(0, 7);
          if (monthBuckets.has(dueMonth)) monthBuckets.get(dueMonth)!.overdue += 1;
        }
      }

      // Top 5 chuyên đề / thể loại
      const catCounts = new Map<string, number>();
      for (const item of borrowedInRange) {
        const name = item.copy?.book?.category?.name || "Chưa phân loại";
        catCounts.set(name, (catCounts.get(name) ?? 0) + 1);
      }
      const totalBorrowCount = borrowedInRange.length || 1;
      const topCategories = [...catCounts.entries()]
        .map(([name, count]) => ({
          name,
          count,
          percentage: Math.round((count / totalBorrowCount) * 1000) / 10,
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Tỷ lệ khai thác theo nhóm độc giả (tính trên phạm vi ngày, không lọc theo patronType để luôn thấy cơ cấu)
      const ptSource = loanItems.filter((item: any) => inDateRange(item.loan?.loanedAt || item.createdAt));
      const ptCounts = new Map<string, number>();
      for (const item of ptSource) {
        const name = item.loan?.patron?.patronType?.name || "Khác";
        ptCounts.set(name, (ptCounts.get(name) ?? 0) + 1);
      }
      const ptTotal = ptSource.length || 1;
      const patronTypeBreakdown = [...ptCounts.entries()]
        .map(([name, count]) => ({
          name,
          count,
          percentage: Math.round((count / ptTotal) * 100),
        }))
        .sort((a, b) => b.count - a.count);

      // Khung giờ giao dịch cao điểm trong ngày
      const hourSlots = [
        { label: "07:00 - 09:00", desc: "Đầu giờ sáng", from: 7, to: 9, count: 0 },
        { label: "09:00 - 11:30", desc: "Giữa buổi sáng", from: 9, to: 11.5, count: 0 },
        { label: "11:30 - 13:30", desc: "Nghỉ trưa", from: 11.5, to: 13.5, count: 0 },
        { label: "13:30 - 15:30", desc: "Đầu giờ chiều", from: 13.5, to: 15.5, count: 0 },
        { label: "15:30 - 18:00", desc: "Cuối buổi chiều", from: 15.5, to: 18, count: 0 },
      ];
      for (const item of borrowedInRange) {
        const h = vnHourDecimal(item.loan?.loanedAt || item.createdAt);
        if (h == null) continue;
        const slot = hourSlots.find((s) => h >= s.from && h < s.to);
        if (slot) slot.count += 1;
      }
      for (const item of returnedInRange) {
        const h = vnHourDecimal(item.returnedAt);
        if (h == null) continue;
        const slot = hourSlots.find((s) => h >= s.from && h < s.to);
        if (slot) slot.count += 1;
      }
      const maxSlot = Math.max(1, ...hourSlots.map((s) => s.count));
      const peakHours = hourSlots.map((s) => ({
        label: s.label,
        desc: s.desc,
        count: s.count,
        pct: Math.round((s.count / maxSlot) * 100),
      }));

      // Danh sách bạn đọc trễ hạn
      const overdueList = activeOverdueItems
        .map((item: any) => {
          const days = lateDays(item.dueDate, today);
          return {
            loanItemId: item.documentId,
            patronDocumentId: item.loan?.patron?.documentId || "",
            patronName: item.loan?.patron?.fullName || "Độc giả",
            studentCode: item.loan?.patron?.studentCode || "",
            className: item.loan?.patron?.className || "",
            cardStatus: item.loan?.patron?.cardStatus || "active",
            email: item.loan?.patron?.email || "",
            bookTitle: item.copy?.book?.title || "Tài liệu",
            publisher: item.copy?.book?.publisher || "",
            accessionNo: item.copy?.accessionNo || "",
            dueDate: item.dueDate,
            lateDays: days,
            estimatedFine: days * finePerDay,
          };
        })
        .sort((a: any, b: any) => b.lateDays - a.lateDays);

      return {
        range: { fromDate, toDate },
        finePerDay,
        patronTypes: patronTypes.map((pt: any) => ({ documentId: pt.documentId, name: pt.name })),
        kpis: {
          totalBorrowed: borrowedInRange.length,
          totalReturned: returnedInRange.length,
          onTimeRate: returnedInRange.length
            ? Math.round((onTimeReturned.length / returnedInRange.length) * 1000) / 10
            : 0,
          overdueTotal: overdueRecovered + activeOverdueItems.length,
          overdueRecovered,
          overdueActive: activeOverdueItems.length,
          collectedFines,
        },
        monthlyTrend: [...monthBuckets.values()],
        topCategories,
        patronTypeBreakdown,
        peakHours,
        overdueList,
      };
    },
  };
}
