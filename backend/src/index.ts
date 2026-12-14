import type { Core } from "@strapi/strapi";

import { seedExtra } from "./seedExtra";

import {
  ensureLibrarianRole,
  ensureReaderRole,
  ensureReaderPermissions,
  registerBookManagement,
} from "./utils/book-management";

import { grantReaderPermissions } from "./utils/permissions";
import { createMysqlDatabaseIfMissing } from "./utils/database-init";
import { ensureCirculationLocks } from "./utils/circulation-locks";

export default {
  async register({ strapi }: { strapi: Core.Strapi }) {
    registerBookManagement(strapi);
    await createMysqlDatabaseIfMissing(strapi);
  },

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    // 1. Khởi tạo các cấu hình nghiệp vụ
    await ensureCirculationLocks(strapi);

    // 2. Tạo role trước khi tạo tài khoản
    await ensureReaderRole(strapi);
    await ensureLibrarianRole(strapi);

    // 3. Thiết lập quyền API
    await ensureReaderPermissions(strapi);
    await grantReaderPermissions(strapi);

    console.log("✅ Đã khởi tạo role và quyền API");

    try {
      const categoryUid = "api::category.category";
      const bookUid = "api::book.book";

      const categories = await strapi.documents(categoryUid).findMany();

      // 4. Chỉ tạo danh mục và sách mẫu nếu chưa có
      if (categories.length === 0) {
        console.log("🌱 Đang khởi tạo danh mục và sách...");

        /*
         * GIỮ NGUYÊN TOÀN BỘ PHẦN:
         *
         * type CategoryStatus
         * type BookLanguage
         * interface SeedCategory
         * interface SeedBook
         * interface SeedItem
         * const seedData
         *
         * Và vòng lặp:
         * for (const item of seedData) { ... }
         *
         * Chính là phần tạo 3 danh mục và 15 đầu sách
         * trong index.ts cũ của bạn.
         */

        // Dán lại phần code seedData và vòng lặp cũ tại đây.
      } else {
        console.log("📚 Danh mục đã tồn tại, bỏ qua tạo sách mẫu.");
      }

      // 5. Seed các dữ liệu thư viện còn lại
      // Lúc này role Reader và Thủ thư đã tồn tại.
      await seedExtra(strapi);

      console.log("🎉 Hoàn tất bootstrap thư viện!");
    } catch (err: any) {
      console.error("❌ Lỗi bootstrap:", err.message || err);
    }
  },
};
