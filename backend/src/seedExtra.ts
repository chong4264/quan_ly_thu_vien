import type { Core } from "@strapi/strapi";

const UID = {
  shelf: "api::shelf.shelf",
  category: "api::category.category",
  patronType: "api::patron-type.patron-type",
  book: "api::book.book",
  copy: "api::copy.copy",
  patron: "api::patron.patron",
  loan: "api::loan.loan",
  loanItem: "api::loan-item.loan-item",
  returnReceipt: "api::return-receipt.return-receipt",
  setting: "api::library-setting.library-setting",
} as const;

const USER_UID = "plugin::users-permissions.user";
const ROLE_UID = "plugin::users-permissions.role";

// ---- Hàm tiện ích ngày giờ ----
const daysFromNow = (n: number) => new Date(Date.now() + n * 86400000);
const iso = (n: number) => daysFromNow(n).toISOString();
const dateOnly = (n: number) => daysFromNow(n).toISOString().slice(0, 10);

export async function seedExtra(strapi: Core.Strapi) {
  const docs = (uid: string) => strapi.documents(uid as any) as any;

  const isEmpty = async (uid: string) =>
    (await docs(uid).findMany({ limit: 1 })).length === 0;

  const create = async (uid: string, data: Record<string, any>) =>
    docs(uid).create({ data });

  const userQuery = strapi.db.query(USER_UID);
  const roleQuery = strapi.db.query(ROLE_UID);

  try {
    console.log("🌱 Đang khởi tạo dữ liệu mẫu...");

    // =====================================================
    // 1. SHELF
    // =====================================================
    if (await isEmpty(UID.shelf)) {
      const shelves = [
        {
          code: "VH-01",
          zone: "Khu A",
          floor: "Tầng 1",
          description: "Kệ văn học Việt Nam",
        },
        {
          code: "VH-02",
          zone: "Khu A",
          floor: "Tầng 1",
          description: "Kệ văn học nước ngoài",
        },
        {
          code: "CN-01",
          zone: "Khu B",
          floor: "Tầng 2",
          description: "Kệ công nghệ thông tin",
        },
        {
          code: "TL-01",
          zone: "Khu C",
          floor: "Tầng 2",
          description: "Kệ tâm lý và kỹ năng sống",
        },
        {
          code: "TK-01",
          zone: "Khu D",
          floor: "Tầng 1",
          description: "Kệ sách tham khảo, từ điển",
        },
      ];

      for (const s of shelves) {
        await create(UID.shelf, s);
      }

      console.log("✅ Đã tạo 5 kệ sách");
    }

    const shelfList = await docs(UID.shelf).findMany({ limit: 100 });

    const shelfId = (code: string) =>
      shelfList.find((s: any) => s.code === code)?.documentId;

    // Gắn kệ cho danh mục và sách
    const catShelf: Record<string, string> = {
      CAT001: "VH-01",
      CAT002: "CN-01",
      CAT003: "TL-01",
    };

    const cats = await docs(UID.category).findMany({
      populate: ["shelf"],
      limit: 100,
    });

    for (const c of cats) {
      const sid = shelfId(catShelf[c.code]);

      if (!sid || c.shelf) continue;

      await docs(UID.category).update({
        documentId: c.documentId,
        data: { shelf: sid },
      });

      const books = await docs(UID.book).findMany({
        filters: { category: { documentId: c.documentId } },
        limit: 100,
      });

      for (const b of books) {
        await docs(UID.book).update({
          documentId: b.documentId,
          data: { shelf: sid },
        });
      }
    }

    // =====================================================
    // 2. PATRON TYPE
    // =====================================================
    if (await isEmpty(UID.patronType)) {
      const types = [
        {
          name: "Học sinh Khối 10",
          maxBooks: 3,
          loanDays: 14,
          maxRenewals: 1,
          renewDays: 7,
        },
        {
          name: "Học sinh Khối 11",
          maxBooks: 4,
          loanDays: 14,
          maxRenewals: 2,
          renewDays: 7,
        },
        {
          name: "Học sinh Khối 12",
          maxBooks: 5,
          loanDays: 21,
          maxRenewals: 2,
          renewDays: 7,
        },
        {
          name: "Giáo viên",
          maxBooks: 10,
          loanDays: 30,
          maxRenewals: 3,
          renewDays: 14,
        },
      ];

      for (const t of types) {
        await create(UID.patronType, t);
      }

      console.log("✅ Đã tạo 4 đối tượng độc giả");
    }

    const typeList = await docs(UID.patronType).findMany({ limit: 100 });

    const typeId = (name: string) =>
      typeList.find((t: any) => t.name === name)?.documentId;

    // =====================================================
    // 3. COPY
    // =====================================================
    const findBook = async (isbn: string) =>
      (
        await docs(UID.book).findMany({
          filters: { isbn: { $eq: isbn } },
          limit: 1,
        })
      )[0];

    if (await isEmpty(UID.copy)) {
      const copies = [
        {
          isbn: "9786045678901",
          accessionNo: "DKCB-0001",
          barcode: "8930000000011",
          condition: "good",
          circulationStatus: "borrowed",
          shelf: "VH-01",
        },
        {
          isbn: "9786045678902",
          accessionNo: "DKCB-0002",
          barcode: "8930000000028",
          condition: "good",
          circulationStatus: "available",
          shelf: "VH-01",
        },
        {
          isbn: "9780132350884",
          accessionNo: "DKCB-0003",
          barcode: "8930000000035",
          condition: "new",
          circulationStatus: "borrowed",
          shelf: "CN-01",
        },
        {
          isbn: "9786045812345",
          accessionNo: "DKCB-0004",
          barcode: "8930000000042",
          condition: "worn",
          circulationStatus: "available",
          shelf: "TL-01",
        },
        {
          isbn: "9786045834567",
          accessionNo: "DKCB-0005",
          barcode: "8930000000059",
          condition: "damaged",
          circulationStatus: "processing",
          shelf: "TL-01",
        },
      ];

      for (const c of copies) {
        const book = await findBook(c.isbn);

        if (!book) {
          console.warn(
            `⚠️ Không thấy sách ISBN ${c.isbn}, bỏ qua bản sao ${c.accessionNo}`,
          );
          continue;
        }

        const { isbn, shelf, ...rest } = c;

        await create(UID.copy, {
          ...rest,
          importedAt: dateOnly(-120),
          book: book.documentId,
          shelf: shelfId(shelf),
        });
      }

      console.log("✅ Đã tạo 5 bản sao");
    }

    // =====================================================
    // 4. PATRON
    // =====================================================
    if (await isEmpty(UID.patron)) {
      const patrons = [
        {
          studentCode: "HS2024001",
          fullName: "Nguyễn Minh Anh",
          className: "10A1",
          cardBarcode: "CARD-0001",
          email: "user@gmail.com",
          phone: "0901000001",
          parentName: "Nguyễn Văn Hùng",
          parentPhone: "0912000001",
          homeroomTeacher: "Cô Lê Thị Hoa",
          address: "12 Phố Huế, Hai Bà Trưng, Hà Nội",
          cardStatus: "active",
          cardExpiresAt: dateOnly(300),
          type: "Học sinh Khối 10",
        },
        {
          studentCode: "HS2023014",
          fullName: "Trần Quốc Bảo",
          className: "11B2",
          cardBarcode: "CARD-0002",
          email: "quocbao@truonghoc.edu.vn",
          phone: "0901000002",
          parentName: "Trần Thị Lan",
          parentPhone: "0912000002",
          homeroomTeacher: "Thầy Phạm Văn Nam",
          address: "45 Kim Mã, Ba Đình, Hà Nội",
          cardStatus: "active",
          cardExpiresAt: dateOnly(200),
          type: "Học sinh Khối 11",
        },
        {
          studentCode: "HS2022007",
          fullName: "Lê Thu Hà",
          className: "12C1",
          cardBarcode: "CARD-0003",
          email: "thuha@truonghoc.edu.vn",
          phone: "0901000003",
          parentName: "Lê Văn Đức",
          parentPhone: "0912000003",
          homeroomTeacher: "Cô Vũ Thị Mai",
          address: "8 Láng Hạ, Đống Đa, Hà Nội",
          cardStatus: "warning",
          cardExpiresAt: dateOnly(120),
          type: "Học sinh Khối 12",
        },
        {
          studentCode: "HS2022031",
          fullName: "Phạm Gia Huy",
          className: "12A3",
          cardBarcode: "CARD-0004",
          email: "giahuy@truonghoc.edu.vn",
          phone: "0901000004",
          parentName: "Phạm Thị Ngọc",
          parentPhone: "0912000004",
          homeroomTeacher: "Thầy Đỗ Minh Tuấn",
          address: "21 Nguyễn Trãi, Thanh Xuân, Hà Nội",
          cardStatus: "locked",
          cardExpiresAt: dateOnly(60),
          type: "Học sinh Khối 12",
        },
        {
          studentCode: "GV001",
          fullName: "Hoàng Thị Lan",
          className: "Tổ Ngữ văn",
          cardBarcode: "CARD-0005",
          email: "lanht@truonghoc.edu.vn",
          phone: "0901000005",
          parentName: "",
          parentPhone: "",
          homeroomTeacher: "",
          address: "99 Cầu Giấy, Hà Nội",
          cardStatus: "active",
          cardExpiresAt: dateOnly(365),
          type: "Giáo viên",
        },
      ];

      for (const p of patrons) {
        const { type, ...rest } = p;

        await create(UID.patron, {
          ...rest,
          patronType: typeId(type),
        });
      }

      console.log("✅ Đã tạo 5 độc giả");
    }

    // Lấy danh sách Patron hiện có
    const patronList = await docs(UID.patron).findMany({
      limit: 100,
      populate: ["user"],
    });

    const patronId = (code: string) =>
      patronList.find((p: any) => p.studentCode === code)?.documentId;

    // =====================================================
    // 5. TẠO / CẬP NHẬT TÀI KHOẢN ĐỘC GIẢ
    // =====================================================

    // Tìm role Reader theo type
    const readerRole: any = await roleQuery.findOne({
      where: { type: "reader" },
    });

    if (!readerRole) {
      throw new Error(
        'Không tìm thấy role có type "reader". Hãy kiểm tra role trong Users & Permissions.',
      );
    }

    const userService = strapi.plugin("users-permissions").service("user");

    for (const patron of patronList) {
      if (!patron.email) {
        console.warn(
          `⚠️ Patron ${patron.studentCode} chưa có email, bỏ qua tạo tài khoản`,
        );
        continue;
      }

      let user: any = await userQuery.findOne({
        where: { email: patron.email },
      });

      // Nếu chưa có tài khoản thì tạo mới
      if (!user) {
        const username = patron.email.split("@")[0];

        user = await userService.add({
          username,
          email: patron.email,
          password: "user123",
          provider: "local",
          confirmed: true,
          blocked: false,
          role: readerRole.id,
        });

        console.log(`✅ Đã tạo tài khoản độc giả: ${patron.email}`);
      } else {
        // Nếu đã có tài khoản thì cập nhật role Reader
        await userQuery.update({
          where: { id: user.id },
          data: {
            role: readerRole.id,
            confirmed: true,
            blocked: false,
          },
        });

        user = await userQuery.findOne({
          where: { id: user.id },
        });

        console.log(`✅ Đã cập nhật role Reader: ${patron.email}`);
      }

      // Liên kết tài khoản User với Patron
      if (!user?.documentId) {
        console.warn(
          `⚠️ Không lấy được documentId của user ${patron.email}, không thể liên kết Patron`,
        );
        continue;
      }

      await docs(UID.patron).update({
        documentId: patron.documentId,
        data: {
          user: user.documentId,
        },
      });

      console.log(`🔗 Đã liên kết ${patron.studentCode} với ${patron.email}`);
    }

    // =====================================================
    // 6. TẠO / CẬP NHẬT TÀI KHOẢN THỦ THƯ
    // =====================================================

    // Tìm role Thủ thư theo tên
    const librarianRole: any = await roleQuery.findOne({
      where: { name: "Thủ thư" },
    });

    if (!librarianRole) {
      throw new Error(
        'Không tìm thấy role "Thủ thư". Hãy tạo role này trong Users & Permissions trước.',
      );
    }

    let librarian: any = await userQuery.findOne({
      where: { email: "thuthu@truonghoc.edu.vn" },
    });

    if (!librarian) {
      librarian = await userService.add({
        username: "thuthu",
        email: "thuthu@truonghoc.edu.vn",
        password: "admin123",
        provider: "local",
        confirmed: true,
        blocked: false,
        role: librarianRole.id,
      });

      console.log("✅ Đã tạo tài khoản thủ thư");
    } else {
      // Cập nhật role cho tài khoản thủ thư đã tồn tại
      await userQuery.update({
        where: { id: librarian.id },
        data: {
          role: librarianRole.id,
          confirmed: true,
          blocked: false,
        },
      });

      librarian = await userQuery.findOne({
        where: { id: librarian.id },
      });

      console.log("✅ Đã cập nhật role Thủ thư");
    }

    const librarianId = librarian?.documentId;
    const lib = librarianId ? { librarian: librarianId } : {};

    // =====================================================
    // 7. LIBRARY SETTING
    // =====================================================
    if (!(await docs(UID.setting).findFirst())) {
      await create(UID.setting, {
        finePerDay: 1000,
        scratchedCompensationAmount: 20000,
        damagedCompensationAmount: 50000,
        lostCompensationRate: 100,
        autoLockAfterDays: 30,
        remindBeforeDays: 2,
        overdueRemindEvery: "daily",
      });

      console.log("✅ Đã tạo cấu hình hệ thống");
    }

    // =====================================================
    // 8. LOAN + LOAN ITEM + RETURN RECEIPT
    // =====================================================
    if (await isEmpty(UID.loan)) {
      const copyId = async (accessionNo: string) =>
        (
          await docs(UID.copy).findMany({
            filters: { accessionNo: { $eq: accessionNo } },
            limit: 1,
          })
        )[0]?.documentId;

      // 4 phiếu mượn
      const loanA = await create(UID.loan, {
        code: "PM-0001",
        loanedAt: iso(-5),
        status: "borrowing",
        note: "",
        patron: patronId("HS2024001"),
        ...lib,
      });

      const loanB = await create(UID.loan, {
        code: "PM-0002",
        loanedAt: iso(-20),
        status: "returned",
        note: "",
        patron: patronId("HS2023014"),
        ...lib,
      });

      const loanC = await create(UID.loan, {
        code: "PM-0003",
        loanedAt: iso(-25),
        status: "overdue",
        note: "Đã nhắc qua email",
        patron: patronId("HS2022007"),
        ...lib,
      });

      const loanD = await create(UID.loan, {
        code: "PM-0004",
        loanedAt: iso(-30),
        status: "returned",
        note: "Trả muộn, đã thu phạt",
        patron: patronId("GV001"),
        ...lib,
      });

      // 5 dòng sách trong phiếu
      const item0 = await create(UID.loanItem, {
        dueDate: dateOnly(9),
        renewCount: 0,
        lateDays: 0,
        fine: 0,
        fineCollected: false,
        status: "borrowing",
        loan: loanA.documentId,
        copy: await copyId("DKCB-0001"),
      });

      const item1 = await create(UID.loanItem, {
        dueDate: dateOnly(-6),
        returnedAt: iso(-8),
        renewCount: 0,
        returnCondition: "normal",
        lateDays: 0,
        fine: 0,
        fineCollected: false,
        status: "returned",
        loan: loanB.documentId,
        copy: await copyId("DKCB-0002"),
      });

      await create(UID.loanItem, {
        dueDate: dateOnly(-11),
        renewCount: 1,
        lateDays: 11,
        fine: 11000,
        fineCollected: false,
        status: "overdue",
        loan: loanC.documentId,
        copy: await copyId("DKCB-0003"),
      });

      const item3 = await create(UID.loanItem, {
        dueDate: dateOnly(-16),
        returnedAt: iso(-11),
        renewCount: 0,
        returnCondition: "scratched",
        lateDays: 5,
        fine: 5000,
        fineCollected: true,
        status: "returned",
        loan: loanD.documentId,
        copy: await copyId("DKCB-0004"),
      });

      const item4 = await create(UID.loanItem, {
        dueDate: dateOnly(-16),
        returnedAt: iso(-11),
        renewCount: 0,
        returnCondition: "damaged",
        lateDays: 5,
        fine: 25000,
        fineCollected: true,
        status: "returned",
        loan: loanD.documentId,
        copy: await copyId("DKCB-0005"),
      });

      void item0;

      // 3 phiếu trả
      await create(UID.returnReceipt, {
        code: "PT-0001",
        returnedAt: iso(-8),
        note: "Sách nguyên vẹn",
        loanItem: item1.documentId,
        ...lib,
      });

      await create(UID.returnReceipt, {
        code: "PT-0002",
        returnedAt: iso(-11),
        note: "Trầy bìa nhẹ, phạt trả muộn 5 ngày",
        loanItem: item3.documentId,
        ...lib,
      });

      await create(UID.returnReceipt, {
        code: "PT-0003",
        returnedAt: iso(-11),
        note: "Rách trang, phạt trả muộn và bồi thường 20%",
        loanItem: item4.documentId,
        ...lib,
      });

      console.log("✅ Đã tạo 4 phiếu mượn, 5 dòng sách, 3 phiếu trả");
    }

    console.log("🎉 Hoàn tất dữ liệu mẫu!");
  } catch (err: any) {
    console.error(
      "❌ Lỗi khi nạp dữ liệu mẫu (seedExtra):",
      err.message || err,
    );
  }
}
