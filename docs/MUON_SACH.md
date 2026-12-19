# Quản lý độc giả và mượn online

Khởi động backend và frontend ở hai cửa sổ terminal trong thư mục dự án.

```powershell
npm --prefix backend run develop
npm --prefix frontend run dev
```

Strapi tự đồng bộ bảng `loan_requests` và bổ sung quyền cần thiết khi khởi động.

## Cấp hồ sơ độc giả

1. Quản trị viên tạo User trong Strapi Content Manager, chọn role Authenticated, Confirmed = true và Blocked = false.
2. Thủ thư mở **Quản lý độc giả → Thêm độc giả**.
3. Nhập mã sinh viên/cán bộ, họ tên, chọn nhóm độc giả có hạn mức và thời hạn mượn hợp lệ.
4. Liên kết User tương ứng và lưu hồ sơ. Mỗi tài khoản gắn với một hồ sơ.

Hồ sơ chưa liên kết tài khoản vẫn mượn tại quầy bằng mã sinh viên hoặc mã thẻ. Muốn mượn online và xem lịch sử cá nhân phải liên kết User.

Thủ thư có thể tìm kiếm, sửa thông tin, khóa/mở thẻ. Không đổi chủ tài khoản đã liên kết. Hồ sơ có lịch sử mượn hoặc yêu cầu mượn không được xóa; có thể khóa thẻ để ngừng cho mượn.

## Đăng ký mượn online

1. Độc giả mở **Tra cứu sách → Chi tiết → Đăng ký mượn online**.
2. Nhập ghi chú nếu cần và gửi yêu cầu.
3. Theo dõi ở **Yêu cầu mượn**. Độc giả có thể hủy yêu cầu đang chờ.
4. Khi đến quầy, đưa thẻ cho thủ thư.
5. Thủ thư mở **Yêu cầu mượn online**, nhập/quét mã bản sao đúng đầu sách và chọn **Giao sách & lập phiếu**. Có thể từ chối kèm lý do.

Yêu cầu không giữ chỗ bản sao. Phiếu mượn và hạn trả chỉ bắt đầu khi thủ thư giao sách. Hệ thống kiểm tra lại thẻ, sách quá hạn, hạn mức và tình trạng bản sao lúc giao. Sách đang mượn cộng số yêu cầu chờ không được vượt hạn mức khi gửi yêu cầu mới.

Trạng thái yêu cầu gồm chờ nhận tại quầy, đã giao sách, đã từ chối và đã hủy. Sau khi giao, sách xuất hiện ở **Sách đang mượn**; việc trả và gia hạn dùng luồng hiện có.

## Kiểm tra tích hợp PostgreSQL

Trên Windows, xem [hướng dẫn PostgreSQL và nhập mật khẩu tại máy](KIEM_THU_POSTGRESQL_WINDOWS.md). Runner chuẩn bị môi trường test riêng, kiểm tra đăng nhập/quyền tạo database và chạy ba bài mượn–trả, tìm kiếm và [Hộ chiếu đọc sách](HO_CHIEU_DOC_SACH.md):

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\backend\scripts\run-postgresql-checks.ps1
```

Nếu đã chuẩn bị đầy đủ môi trường test, có thể chạy trực tiếp các lệnh cũ bên dưới; hai script hỗ trợ `ENV_PATH` để chọn file môi trường riêng và kiểm tra cấu hình thực tế của backend trước khi nạp dữ liệu.

```powershell
npm --prefix backend run build
node backend/scripts/check-circulation.cjs
node backend/scripts/check-reader-search.cjs
node backend/scripts/check-reading-passport.cjs
```

Khi chạy trực tiếp, các script đọc file `ENV_PATH` nếu được chỉ định, mặc định là `backend/.env`. Chúng dùng PostgreSQL cục bộ, tự khởi động backend trên database mới có tên `library_check_*`, `reader_search_*` hoặc `reading_passport_*`, rồi xóa database vừa tạo sau khi kiểm tra. Tài khoản PostgreSQL cần quyền tạo database. Bài circulation kiểm tra phân quyền, liên kết độc giả, yêu cầu online, lập phiếu và các thao tác đồng thời; bài reader search kiểm tra tìm kiếm và lọc sách qua HTTP.
