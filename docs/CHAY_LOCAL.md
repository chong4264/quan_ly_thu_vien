# Mở ứng dụng trên database phát triển riêng

Chạy từ nhánh `fix-bugs`, trong PowerShell thông thường trên máy:

```powershell
Set-Location C:\Users\Asus\quan_ly_thu_vien
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\backend\scripts\start-local-dev.ps1
```

Nhập mật khẩu PostgreSQL của tài khoản **`library_test_runner`** trực tiếp tại lời nhắc trong Terminal. Script dùng `Read-Host -AsSecureString`; không ghi mật khẩu vào file hoặc command line. Nếu dùng một tài khoản PostgreSQL local khác có quyền `CREATEDB`, truyền tên tài khoản qua `-DatabaseUser`:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\backend\scripts\start-local-dev.ps1 -DatabaseUser ten_tai_khoan
```

Script kiểm tra đăng nhập/quyền tạo database, build backend/frontend và chạy các script PostgreSQL: mượn–trả, tìm kiếm và Hộ chiếu đọc sách. Các bài kiểm tra dùng database tạm của chính chúng và tự dọn dẹp. Kết quả nằm trong `checks-<lần chạy>.stdout.log`, `checks-<lần chạy>.stderr.log` của phiên local.

Sau khi các bài đạt, mặc định script tạo **database PostgreSQL mới** có tên `library_dev_local_<timestamp>_<hex>`, đối chiếu cấu hình dự án, khởi động backend/frontend và kiểm tra kết nối backend đến đúng database này. Dữ liệu mẫu do bootstrap hiện có tạo chỉ nằm trong database mới. Không xóa hoặc reset database của nhóm hay database audit đang có.

Chỉ mở các địa chỉ sau khi Terminal in `READY`:

- **Ứng dụng:** <http://127.0.0.1:5174/#/login>
- **Backend:** <http://127.0.0.1:1338>
- **Trang quản trị Strapi:** <http://127.0.0.1:1338/admin>

Frontend chạy Vite với `VITE_API_URL=http://127.0.0.1:1338`. Backend chạy bằng lệnh `start` đã cấu hình trong `backend/package.json`, từ bản build và với `NODE_ENV=development`; backend không tự biên dịch lại khi sửa mã nguồn. Các tiến trình chạy nền sau khi script kết thúc. Không thay đổi `backend/.env` hoặc các secret của nhóm.

Các cổng `1338` và `5174` được chọn để giữ nguyên phiên audit đã chạy trên `1337`/`5173`. Có thể truyền `-BackendPort` và `-FrontendPort` nếu cần cổng khác. Nếu cổng đã bị chiếm, script dừng và không tắt tiến trình khác.

Trạng thái, database, URL, PID và thư mục log của phiên gần nhất nằm trong `backend/.tmp/local-dev-current.json`. File dotenv tạm chỉ chứa chú thích; thông tin kết nối và secret được truyền qua môi trường tiến trình. Mật khẩu/database secret không được chuyển cho tiến trình frontend.

Mặc định launcher tạo database phát triển mới và giữ lại khi ứng dụng dừng. Để cập nhật ứng dụng trên **chính database phát triển của phiên đang ghi nhận**, giữ nguyên dữ liệu, dùng:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\backend\scripts\start-local-dev.ps1 -ReuseExisting
```

Chế độ này kiểm tra owner/tên database và PID giữ cổng, chụp số bản ghi/ID lớn nhất trước khi khởi động lại đúng backend, rồi đối chiếu sau đó. Nó không tạo database phát triển mới hoặc reset dữ liệu; frontend đang chạy đúng phiên được giữ lại. Hướng dẫn demo module mới: [Hộ chiếu đọc sách](HO_CHIEU_DOC_SACH.md).

Đây là môi trường mẫu được tạo bởi seed hiện có trong mã nguồn. Chọn **Cán bộ / Thủ thư** hoặc **Sinh viên / Độc giả**, rồi nhập thông tin tài khoản ứng dụng trực tiếp trên máy. Tài khoản ứng dụng khác với tài khoản PostgreSQL; không đưa mật khẩu vào tài liệu hoặc PR.

Các tài khoản mẫu chỉ có sau khi backend bootstrap thành công database riêng của phiên. Nếu cần tạo tài khoản quản trị Strapi, mở `/admin` trên backend riêng. Không có thao tác commit hoặc push trong các script khởi chạy.
