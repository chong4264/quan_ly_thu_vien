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

type CategoryStatus = "active" | "inactive";
type BookLanguage = "vie" | "eng" | "fra" | "zho" | "rus";

interface SeedBook {
  title: string;
  isbn: string;
  author: string;
  publisher: string;
  publishYear: number;
  language: BookLanguage;
  pages: number;
  price: number;
  description: string;
}

interface SeedCategory {
  code: string;
  ddcCode: string;
  name: string;
  ddcClass: string;
  note: string;
  status: CategoryStatus;
  books: SeedBook[];
}

const seedData: SeedCategory[] = [
  {
    code: "CAT001",
    ddcCode: "800",
    name: "Văn học",
    ddcClass: "Văn học và Tu từ học",
    note: "Sách văn học Việt Nam và văn học nước ngoài",
    status: "active",
    books: [
      {
        title: "Dế Mèn Phiêu Lưu Ký",
        isbn: "9786045678901",
        author: "Tô Hoài",
        publisher: "NXB Kim Đồng",
        publishYear: 2020,
        language: "vie",
        pages: 144,
        price: 55000,
        description: "Tác phẩm văn học thiếu nhi kinh điển của nhà văn Tô Hoài.",
      },
      {
        title: "Số Đỏ",
        isbn: "9786045678902",
        author: "Vũ Trọng Phụng",
        publisher: "NXB Văn Học",
        publishYear: 2019,
        language: "vie",
        pages: 240,
        price: 68000,
        description: "Tiểu thuyết trào phúng nổi tiếng của văn học hiện thực phê phán Việt Nam.",
      },
      {
        title: "Tắt Đèn",
        isbn: "9786045678903",
        author: "Ngô Tất Tố",
        publisher: "NXB Văn Học",
        publishYear: 2021,
        language: "vie",
        pages: 196,
        price: 52000,
        description: "Tác phẩm phản ánh chân thực cuộc sống người nông dân trước Cách mạng.",
      },
      {
        title: "Chí Phèo",
        isbn: "9786045678904",
        author: "Nam Cao",
        publisher: "NXB Văn Học",
        publishYear: 2020,
        language: "vie",
        pages: 180,
        price: 49000,
        description: "Tuyển tập truyện ngắn xuất sắc của nhà văn Nam Cao.",
      },
      {
        title: "Nhà Giả Kim",
        isbn: "9786045678905",
        author: "Paulo Coelho",
        publisher: "NXB Hội Nhà Văn",
        publishYear: 2022,
        language: "vie",
        pages: 228,
        price: 79000,
        description: "Hành trình theo đuổi vận mệnh và lắng nghe trái tim.",
      },
    ],
  },
  {
    code: "CAT002",
    ddcCode: "004",
    name: "Công nghệ thông tin",
    ddcClass: "Xử lý dữ liệu và Khoa học máy tính",
    note: "Sách lập trình, khoa học máy tính và kỹ thuật phần mềm",
    status: "active",
    books: [
      {
        title: "Clean Code",
        isbn: "9780132350884",
        author: "Robert C. Martin",
        publisher: "Prentice Hall",
        publishYear: 2008,
        language: "eng",
        pages: 464,
        price: 450000,
        description: "Cẩm nang viết mã sạch và tư duy phát triển phần mềm chuyên nghiệp.",
      },
      {
        title: "The Pragmatic Programmer",
        isbn: "9780135957059",
        author: "Andrew Hunt, David Thomas",
        publisher: "Addison-Wesley",
        publishYear: 2019,
        language: "eng",
        pages: 352,
        price: 480000,
        description: "Những nguyên tắc thực tiễn giúp lập trình viên nâng cao tay nghề.",
      },
      {
        title: "Design Patterns",
        isbn: "9780201633610",
        author: "Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides",
        publisher: "Addison-Wesley",
        publishYear: 1994,
        language: "eng",
        pages: 395,
        price: 520000,
        description: "Các mẫu thiết kế hướng đối tượng kinh điển trong phát triển phần mềm.",
      },
      {
        title: "Introduction to Algorithms",
        isbn: "9780262046305",
        author: "Thomas H. Cormen",
        publisher: "MIT Press",
        publishYear: 2022,
        language: "eng",
        pages: 1312,
        price: 890000,
        description: "Giáo trình nền tảng toàn diện về cấu trúc dữ liệu và giải thuật.",
      },
      {
        title: "Giáo Trình Cơ Sở Dữ Liệu",
        isbn: "9786045700001",
        author: "Nguyễn Bá Tường",
        publisher: "NXB Khoa Học và Kỹ Thuật",
        publishYear: 2021,
        language: "vie",
        pages: 310,
        price: 95000,
        description: "Kiến thức cơ bản và nâng cao về thiết kế cơ sở dữ liệu quan hệ và SQL.",
      },
    ],
  },
  {
    code: "CAT003",
    ddcCode: "150",
    name: "Tâm lý & Kỹ năng sống",
    ddcClass: "Tâm lý học",
    note: "Sách phát triển bản thân, tư duy và tâm lý học ứng dụng",
    status: "active",
    books: [
      {
        title: "Đắc Nhân Tâm",
        isbn: "9786045812345",
        author: "Dale Carnegie",
        publisher: "NXB Tổng Hợp TP.HCM",
        publishYear: 2021,
        language: "vie",
        pages: 320,
        price: 86000,
        description: "Nghệ thuật thu phục lòng người và giao tiếp hiệu quả.",
      },
      {
        title: "Tư Duy Nhanh Và Chậm",
        isbn: "9786045834567",
        author: "Daniel Kahneman",
        publisher: "NXB Thế Giới",
        publishYear: 2022,
        language: "vie",
        pages: 612,
        price: 189000,
        description: "Khám phá hai hệ thống tư duy chi phối quyết định của con người.",
      },
      {
        title: "Thói Quen Nguyên Tử",
        isbn: "9786045834568",
        author: "James Clear",
        publisher: "NXB Thế Giới",
        publishYear: 2022,
        language: "vie",
        pages: 388,
        price: 145000,
        description: "Phương pháp xây dựng thói quen tốt và loại bỏ thói quen xấu.",
      },
      {
        title: "Tuổi Trẻ Đáng Giá Bao Nhiêu",
        isbn: "9786045834569",
        author: "Rosie Nguyễn",
        publisher: "NXB Hội Nhà Văn",
        publishYear: 2020,
        language: "vie",
        pages: 285,
        price: 90000,
        description: "Cuốn sách truyền cảm hứng học tập và trải nghiệm cho người trẻ.",
      },
      {
        title: "Quẳng Gánh Lo Đi Và Vui Sống",
        isbn: "9786045834570",
        author: "Dale Carnegie",
        publisher: "NXB Tổng Hợp TP.HCM",
        publishYear: 2021,
        language: "vie",
        pages: 312,
        price: 88000,
        description: "Bí quyết vượt qua lo âu và căng thẳng trong cuộc sống hằng ngày.",
      },
    ],
  },
];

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

      const categories = await strapi.documents(categoryUid).findMany({ limit: 1 });

      // 4. Chỉ tạo danh mục và sách mẫu nếu chưa có
      if (categories.length === 0) {
        console.log("🌱 Đang khởi tạo danh mục và sách...");

        for (const item of seedData) {
          const { books, ...categoryData } = item;

          const createdCategory = await strapi.documents(categoryUid).create({
            data: categoryData as any,
          });

          for (const book of books) {
            await strapi.documents(bookUid).create({
              data: {
                ...book,
                category: createdCategory.documentId,
              } as any,
            });
          }
        }

        console.log("✅ Đã tạo 3 danh mục và 15 đầu sách mẫu");
      } else {
        console.log("📚 Danh mục đã tồn tại, bỏ qua tạo sách mẫu.");
      }

      // 5. Seed các dữ liệu thư viện còn lại
      await seedExtra(strapi);

      console.log("🎉 Hoàn tất bootstrap thư viện!");
    } catch (err: any) {
      console.error("❌ Lỗi bootstrap:", err.message || err);
    }
  },
};