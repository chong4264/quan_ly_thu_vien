import type { Core } from "@strapi/strapi";
import { errors } from "@strapi/utils";
import { docs, getSettings, UID } from "./library";
import { lockDocument } from "./circulation-locks";

const REMIND_FREQUENCIES = ["daily", "every_2_days", "every_3_days", "weekly"] as const;

export const DEFAULT_LIBRARY_SETTINGS = {
  finePerDay: 1000,
  scratchedCompensationAmount: 20000,
  damagedCompensationAmount: 50000,
  lostCompensationRate: 100,
  autoLockAfterDays: 30,
  remindBeforeDays: 2,
  overdueRemindEvery: "daily",
} as const;

function fail(message: string): never {
  throw new errors.ValidationError(message);
}

function intRange(value: unknown, label: string, min: number, max: number): number {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) {
    fail(`${label} phải là số nguyên từ ${min} đến ${max}`);
  }
  return n;
}

function nonNegNumber(value: unknown, label: string, max = 100000000): number {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > max) {
    fail(`${label} phải là số không âm hợp lệ`);
  }
  return Math.round(n);
}

export function createSettingsManagement(strapi: Core.Strapi) {
  async function loadAll() {
    const [existingSetting, current, patronTypes, patrons] = await Promise.all([
      docs(strapi, UID.setting).findFirst(),
      getSettings(strapi),
      docs(strapi, UID.patronType).findMany({ sort: "name:asc", limit: 200 }),
      docs(strapi, UID.patron).findMany({
        populate: { patronType: { fields: ["documentId"] } },
        limit: 10000,
      }),
    ]);

    const patronCountMap = new Map<string, number>();
    for (const p of patrons) {
      const tid = p.patronType?.documentId;
      if (tid) patronCountMap.set(tid, (patronCountMap.get(tid) ?? 0) + 1);
    }

    return {
      settings: {
        finePerDay: current.finePerDay,
        scratchedCompensationAmount: current.scratchedCompensationAmount,
        damagedCompensationAmount: current.damagedCompensationAmount,
        lostCompensationRate: current.lostRate,
        autoLockAfterDays: current.autoLockAfterDays,
        remindBeforeDays: current.remindBeforeDays,
        overdueRemindEvery: current.overdueRemindEvery,
        updatedAt: existingSetting?.updatedAt || null,
      },
      patronTypes: patronTypes.map((pt: any) => ({
        documentId: pt.documentId,
        name: pt.name,
        maxBooks: Number(pt.maxBooks),
        loanDays: Number(pt.loanDays),
        maxRenewals: Number(pt.maxRenewals),
        renewDays: Number(pt.renewDays),
        patronCount: patronCountMap.get(pt.documentId) ?? 0,
      })),
    };
  }

  function validateSettingsInput(input: any) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      fail("Dữ liệu cấu hình không hợp lệ");
    }
    const finePerDay = nonNegNumber(input.finePerDay, "Mức phạt quá hạn", 10000000);
    const scratchedCompensationAmount = nonNegNumber(
      input.scratchedCompensationAmount,
      "Mức bồi thường làm trầy/rách nhẹ",
      100000000
    );
    const damagedCompensationAmount = nonNegNumber(
      input.damagedCompensationAmount,
      "Mức bồi thường hư hỏng nặng",
      100000000
    );
    const lostCompensationRate = intRange(input.lostCompensationRate, "Tỷ lệ bồi thường mất sách (%)", 0, 500);
    const autoLockAfterDays = intRange(input.autoLockAfterDays, "Số ngày trễ tự động khóa thẻ", 1, 365);
    const remindBeforeDays = intRange(input.remindBeforeDays, "Số ngày cảnh báo trước hạn", 0, 30);
    const overdueRemindEvery = String(input.overdueRemindEvery || "daily");
    if (!REMIND_FREQUENCIES.includes(overdueRemindEvery as any)) {
      fail("Tần suất nhắc nợ quá hạn không hợp lệ");
    }

    return {
      finePerDay,
      scratchedCompensationAmount,
      damagedCompensationAmount,
      lostCompensationRate,
      autoLockAfterDays,
      remindBeforeDays,
      overdueRemindEvery,
    };
  }

  function validatePatronTypeInput(input: any) {
    if (!input || typeof input !== "object" || Array.isArray(input)) {
      fail("Dữ liệu nhóm độc giả không hợp lệ");
    }
    if (typeof input.name !== "string" || !input.name.trim()) {
      fail("Vui lòng nhập tên nhóm độc giả");
    }
    const name = input.name.trim();
    if (name.length > 100) fail("Tên nhóm độc giả tối đa 100 ký tự");

    return {
      name,
      maxBooks: intRange(input.maxBooks, "Số sách mượn tối đa", 1, 50),
      loanDays: intRange(input.loanDays, "Thời hạn mượn tiêu chuẩn", 1, 365),
      maxRenewals: intRange(input.maxRenewals, "Số lần gia hạn tối đa", 0, 10),
      renewDays: intRange(input.renewDays, "Số ngày cộng thêm mỗi lần gia hạn", 1, 90),
    };
  }

  return {
    async getManage() {
      return loadAll();
    },

    async updateManage(body: any) {
      const settingsInput = body?.settings;
      const patronTypesInput = Array.isArray(body?.patronTypes) ? body.patronTypes : null;

      await strapi.db.transaction(async ({ trx }) => {
        if (settingsInput) {
          const data = validateSettingsInput(settingsInput);
          const existing = await docs(strapi, UID.setting).findFirst();
          if (existing) {
            await docs(strapi, UID.setting).update({ documentId: existing.documentId, data });
          } else {
            await docs(strapi, UID.setting).create({ data });
          }
        }

        if (patronTypesInput) {
          for (const item of patronTypesInput) {
            if (!item?.documentId) continue;
            await lockDocument(strapi, UID.patronType, item.documentId, trx);
            const data = validatePatronTypeInput(item);
            const dup = await docs(strapi, UID.patronType).findMany({
              filters: { name: { $eqi: data.name }, documentId: { $ne: item.documentId } },
              limit: 1,
            });
            if (dup.length) fail(`Tên nhóm độc giả "${data.name}" đã tồn tại`);
            await docs(strapi, UID.patronType).update({
              documentId: item.documentId,
              data,
            });
          }
        }
      });

      return loadAll();
    },

    async resetDefaults() {
      const existing = await docs(strapi, UID.setting).findFirst();
      if (existing) {
        await docs(strapi, UID.setting).update({
          documentId: existing.documentId,
          data: { ...DEFAULT_LIBRARY_SETTINGS },
        });
      } else {
        await docs(strapi, UID.setting).create({
          data: { ...DEFAULT_LIBRARY_SETTINGS },
        });
      }
      return loadAll();
    },

    async savePatronType(input: any, documentId?: string) {
      return strapi.db.transaction(async ({ trx }) => {
        if (documentId) await lockDocument(strapi, UID.patronType, documentId, trx);
        const data = validatePatronTypeInput(input);
        const dup = await docs(strapi, UID.patronType).findMany({
          filters: {
            name: { $eqi: data.name },
            ...(documentId ? { documentId: { $ne: documentId } } : {}),
          },
          limit: 1,
        });
        if (dup.length) fail("Tên nhóm độc giả đã tồn tại");

        const saved = documentId
          ? await docs(strapi, UID.patronType).update({ documentId, data })
          : await docs(strapi, UID.patronType).create({ data });
        return { data: saved };
      });
    },

    async removePatronType(documentId: string) {
      return strapi.db.transaction(async ({ trx }) => {
        await lockDocument(strapi, UID.patronType, documentId, trx);
        const existing = await docs(strapi, UID.patronType).findOne({ documentId });
        if (!existing) throw new errors.NotFoundError("Không tìm thấy nhóm độc giả");
        const count = await docs(strapi, UID.patron).count({
          filters: { patronType: { documentId } },
        });
        if (count > 0) {
          throw new errors.ApplicationError(
            `Nhóm độc giả đang có ${count} hồ sơ độc giả. Vui lòng chuyển nhóm trước khi xóa.`
          );
        }
        await docs(strapi, UID.patronType).delete({ documentId });
        return { data: { documentId } };
      });
    },

    async sendTestEmail(toEmail: string) {
      if (typeof toEmail !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail.trim())) {
        fail("Vui lòng nhập địa chỉ email nhận thử hợp lệ");
      }
      await (strapi.plugin("email").service("email") as any).send({
        to: toEmail.trim(),
        subject: "[Thư viện] Email kiểm tra cấu hình thông báo",
        text: "Đây là email kiểm tra từ hệ thống Quản lý Thư viện. Kênh gửi email đang hoạt động bình thường.",
      });
      return { ok: true, to: toEmail.trim() };
    },
  };
}
