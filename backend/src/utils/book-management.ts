import type { Core } from "@strapi/strapi";
import { errors } from "@strapi/utils";

const BOOK = "api::book.book";
const COPY = "api::copy.copy";

/** Tự tạo role Reader nếu chưa tồn tại */
export async function ensureReaderRole(strapi: Core.Strapi) {
  await strapi.db.transaction(async ({ trx }) => {
    const roles = strapi.db.query("plugin::users-permissions.role");

    // Khóa role authenticated để tránh tạo trùng khi bootstrap
    const roleTable = strapi.db.metadata.get(
      "plugin::users-permissions.role",
    ).tableName;

    await strapi.db
      .connection(roleTable)
      .where({ type: "authenticated" })
      .transacting(trx)
      .forUpdate();

    let role = await roles.findOne({
      where: { type: "reader" },
    });

    if (!role) {
      role = await roles.create({
        data: {
          name: "Độc giả",
          type: "reader",
          description: "Tài khoản dành cho độc giả thư viện",
        },
      });

      console.log("✅ Đã tạo role Reader");
    } else {
      console.log("ℹ️ Role Reader đã tồn tại");
    }
  });
}

export function registerBookManagement(strapi: Core.Strapi) {
  strapi.documents.use(async (context, next) => {
    if (context.uid !== BOOK) return next();

    if (context.action === "create" || context.action === "update") {
      const data = (context.params.data ?? {}) as Record<string, unknown>;
      for (const field of ["title", "author"]) {
        if (data[field] === undefined) continue;
        if (typeof data[field] !== "string" || !data[field].trim()) {
          throw new errors.ValidationError(
            field === "title"
              ? "Vui lòng nhập tên đầu sách"
              : "Vui lòng nhập tác giả",
          );
        }
        data[field] = data[field].trim();
      }
      if (typeof data.isbn === "string") data.isbn = data.isbn.trim() || null;
      for (const field of ["publishYear", "pages", "edition", "price"]) {
        const value = data[field];
        if (value === undefined || value === null) continue;
        if (value === "") {
          data[field] = null;
          continue;
        }
        const number = Number(value);
        if (
          !Number.isFinite(number) ||
          number < (field === "price" ? 0 : 1) ||
          (field !== "price" && !Number.isInteger(number))
        ) {
          throw new errors.ValidationError(
            "Năm xuất bản, số trang, lần tái bản phải là số nguyên dương và giá sách phải không âm",
          );
        }
      }
    }

    if (context.action !== "delete") return next();
    const documentId = context.params.documentId;
    return strapi.db.transaction(async ({ trx }) => {
      // The book row lock also serializes concurrent copy links through their foreign key.
      const metadata = strapi.db.metadata.get(BOOK);
      const documentColumn = metadata.attributes.documentId as {
        columnName: string;
      };
      await strapi.db
        .connection(metadata.tableName)
        .where(documentColumn.columnName, documentId)
        .transacting(trx)
        .forUpdate();
      const copies = await strapi.db.query(COPY).count({
        where: { book: { documentId } },
      });
      if (copies > 0) {
        throw new errors.ApplicationError(
          "Đầu sách đang có bản sao. Hãy xử lý bản sao trước hoặc chuyển trạng thái đầu sách sang Ngừng lưu hành.",
        );
      }
      if (
        await strapi.db.query("api::loan-request.loan-request" as any).count({
          where: { book: { documentId } },
        })
      ) {
        throw new errors.ApplicationError(
          "Đầu sách đã có lịch sử yêu cầu mượn. Hãy chuyển sang Ngừng lưu hành để giữ lịch sử.",
        );
      }
      return next();
    });
  });
}

export async function ensureLibrarianRole(strapi: Core.Strapi) {
  await strapi.db.transaction(async ({ trx }) => {
    const roles = strapi.db.query("plugin::users-permissions.role");
    // Serialize bootstrap on an existing role so concurrent starts do not duplicate setup.
    const roleTable = strapi.db.metadata.get(
      "plugin::users-permissions.role",
    ).tableName;
    await strapi.db
      .connection(roleTable)
      .where({ type: "authenticated" })
      .transacting(trx)
      .forUpdate();
    let role = await roles.findOne({ where: { type: "librarian" } });
    if (!role) {
      role = await roles.create({
        data: {
          name: "Thủ thư",
          type: "librarian",
          description: "Quản lý đầu sách và nghiệp vụ mượn trả",
        },
      });
    }
    const actions = [
      "plugin::users-permissions.user.me",
      ...["find", "findOne", "create", "update", "delete"].map(
        (action) => `api::book.book.${action}`,
      ),
      "api::category.category.find",
      "api::category.category.findOne",
      "api::shelf.shelf.find",
      "api::shelf.shelf.findOne",
      "api::patron.patron.lookup",
      "api::copy.copy.lookup",
      "api::loan.loan.checkout",
      "api::loan.loan.returnBook",
      "api::loan.loan.shiftHistory",
      "api::loan-item.loan-item.byPatron",
      "api::loan-item.loan-item.renew",
      "api::loan-item.loan-item.bulkRenew",
      "api::return-receipt.return-receipt.shiftHistory",
      ...STAFF_MANAGEMENT_ACTIONS,
    ];
    const permissions = strapi.db.query("plugin::users-permissions.permission");
    for (const action of actions) {
      if (
        !(await permissions.findOne({
          where: { action, role: { id: role.id } },
        }))
      ) {
        await permissions.create({ data: { action, role: role.id } });
      }
    }
    const users = strapi.db.query("plugin::users-permissions.user");
    const demo = await users.findOne({
      where: {
        email: "thuthu@truonghoc.edu.vn",
        username: "thuthu",
        provider: "local",
      },
      populate: ["role"],
    });
    if (demo?.role?.type === "authenticated") {
      await users.update({ where: { id: demo.id }, data: { role: role.id } });
    }
  });
}

// Các action nghiệp vụ quầy chỉ dành cho thủ thư, không cấp cho tài khoản độc giả.
const STAFF_MANAGEMENT_ACTIONS = [
  "api::book.book.create",
  "api::book.book.update",
  "api::book.book.delete",
  ...[
    "staffList",
    "staffFind",
    "staffCreate",
    "staffUpdate",
    "staffDelete",
    "staffOptions",
    "staffToggleLock",
  ].map((action) => `api::patron.patron.${action}`),
  ...["adminList", "fulfill", "reject"].map(
    (action) => `api::loan-request.loan-request.${action}`,
  ),
  ...[
    "getStatusCounts",
    "getAdminList",
    "getPrintData",
    "dashboard",
    "reports",
  ].map((action) => `api::loan.loan.${action}`),
  ...[
    "create",
    "update",
    "delete",
    "manageList",
    "manageCreate",
    "manageUpdate",
    "manageDelete",
  ].map((action) => `api::category.category.${action}`),
  ...[
    "create",
    "update",
    "delete",
    "manageList",
    "manageCreate",
    "manageUpdate",
    "manageDelete",
  ].map((action) => `api::shelf.shelf.${action}`),
  ...[
    "find",
    "findOne",
    "create",
    "update",
    "delete",
    "lookup",
    "manageList",
    "manageOptions",
    "manageHistory",
    "manageCreate",
    "manageUpdate",
    "manageBulk",
    "manageDelete",
  ].map((action) => `api::copy.copy.${action}`),
  ...[
    "find",
    "update",
    "manageGet",
    "manageUpdate",
    "manageReset",
    "testEmail",
  ].map((action) => `api::library-setting.library-setting.${action}`),
  ...[
    "find",
    "findOne",
    "create",
    "update",
    "delete",
    "manageCreate",
    "manageUpdate",
    "manageDelete",
  ].map((action) => `api::patron-type.patron-type.${action}`),
  "api::loan-item.loan-item.remindNotification",
];

const STAFF_ONLY_ACTIONS = [
  ...STAFF_MANAGEMENT_ACTIONS,
  "api::patron.patron.lookup",
  "api::loan.loan.checkout",
  "api::loan.loan.returnBook",
  "api::loan.loan.shiftHistory",
  "api::loan-item.loan-item.byPatron",
  "api::loan-item.loan-item.renew",
  "api::loan-item.loan-item.bulkRenew",
  "api::return-receipt.return-receipt.shiftHistory",
];

const READER_ACTIONS = [
  "plugin::users-permissions.user.me",
  "api::loan-item.loan-item.meCurrent",
  "api::loan-item.loan-item.meHistory",
  "api::loan-item.loan-item.renewMine",
  "api::loan-item.loan-item.getReadingPassport",
  "api::loan-item.loan-item.saveReadingPassport",
  ...["mine", "createMine", "cancelMine"].map(
    (action) => `api::loan-request.loan-request.${action}`,
  ),
];

/** Cấp quyền API cá nhân cho độc giả và thu hồi quyền nghiệp vụ quầy khỏi vai trò không phải thủ thư. */
export async function ensureReaderPermissions(strapi: Core.Strapi) {
  await strapi.db.transaction(async () => {
    const roles = strapi.db.query("plugin::users-permissions.role");
    const permissions = strapi.db.query("plugin::users-permissions.permission");
    const allRoles = await roles.findMany({ limit: 100 });

    const readerRoles = allRoles.filter((role: any) =>
      ["authenticated", "reader"].includes(role.type),
    );
    for (const role of readerRoles) {
      for (const action of READER_ACTIONS) {
        if (
          !(await permissions.findOne({
            where: { action, role: { id: role.id } },
          }))
        ) {
          await permissions.create({ data: { action, role: role.id } });
        }
      }
    }

    for (const role of allRoles) {
      if (role.type === "librarian") continue;
      const unwanted = await permissions.findMany({
        where: { action: { $in: STAFF_ONLY_ACTIONS }, role: { id: role.id } },
      });
      for (const permission of unwanted) {
        await permissions.delete({ where: { id: permission.id } });
      }
    }
  });
}
