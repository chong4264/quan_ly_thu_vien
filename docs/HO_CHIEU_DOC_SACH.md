# Hộ chiếu đọc sách

## Mở module để demo

Ứng dụng hiện chạy trên database PostgreSQL phát triển riêng được ghi trong `backend/.tmp/local-dev-current.json`. Database và dữ liệu phát triển cũ được giữ lại; các dữ liệu của bài test không được đưa vào đây.

1. Mở <http://127.0.0.1:5174/#/login>, chọn **Sinh viên / Độc giả** và đăng nhập tài khoản độc giả đã liên kết hồ sơ. Nhập thông tin đăng nhập trực tiếp trên máy; không ghi mật khẩu vào tài liệu hoặc PR.
2. Vào **Sách đang mượn**: <http://127.0.0.1:5174/#/sach-dang-muon>. Ở mỗi cuốn, chọn **Ghi lại một điều**, nhập ghi chú và số trang nếu muốn, rồi **Lưu ghi chú**. Đóng/mở hộp thoại hoặc tải lại trang để xem và sửa nội dung đã lưu.
3. Vào **Lịch sử mượn**: <http://127.0.0.1:5174/#/lich-su-muon>. Cuốn có ngày trả thực tế sẽ có **Mở con dấu**. Thẻ hiển thị tên sách, ngày mượn, ngày trả thực tế và ghi chú/số trang nếu có. Lượt trả cũ cũng xem được, không cần phát hành con dấu mới.
4. Để demo trả một phần, dùng tài khoản thủ thư ở cửa sổ trình duyệt khác, mở **Quầy trả / gia hạn**, chọn một phiếu có nhiều dòng và chỉ trả một cuốn. Độc giả làm mới lịch sử: chỉ dòng đã trả có nút mở con dấu.
5. Để demo mượn lại, lưu ghi chú trước khi trả sách, rồi nhờ thủ thư lập lượt mượn mới cùng đầu sách bằng **bản sao khác**. Nếu chưa có bản sao khác còn rảnh, quản lý thêm bản sao trên database phát triển riêng qua màn hình hiện có. Ở lượt mới, **Xem ghi chú lần trước** hiển thị nội dung và thời điểm cập nhật của ghi chú cũ. Ghi chú của lượt mới vẫn trống cho đến khi bạn lưu riêng.
6. Đăng xuất và đăng nhập tài khoản độc giả khác để kiểm tra dữ liệu cá nhân của người đó. Không dùng chung tab có phiên đăng nhập của hai người; có thể dùng cửa sổ ẩn danh cho tài khoản thứ hai.

Sau khi backend vừa khởi động lại, đăng nhập lại nếu phiên cũ hết hạn. Khi demo thao tác thủ thư, chọn **Cán bộ / Thủ thư** và dùng tài khoản ứng dụng của môi trường phát triển riêng. Tài khoản ứng dụng khác với tài khoản PostgreSQL.

## Lưu trữ và phân quyền

- Ghi chú gắn trực tiếp với một `loan-item`, qua ba thuộc tính riêng tư `readingNote`, `readingPage`, `readingNoteUpdatedAt`. Lưu lại/cập nhật đồng thời chỉ sửa chính dòng đó; không tạo tập ghi chú trùng lặp.
- Backend xác định Patron từ `ctx.state.user`, kiểm tra quyền sở hữu ở mỗi lần đọc hoặc ghi. Client không được gửi chủ sở hữu, tài khoản, trạng thái mượn hay quan hệ bản sao để thay đổi dữ liệu.
- Hai action chỉ được cấp cho role `reader` và `authenticated`, kèm policy kiểm tra vai trò. Truy cập của tài khoản khác trả `404`; khách hoặc thủ thư không được dùng API ghi chú độc giả.
- Ghi chú không nằm trong DTO của danh sách mượn chung, quầy thủ thư, bản in, dashboard hoặc báo cáo. Các thuộc tính cũng có `private: true` trong schema Strapi để tránh xuất qua các API core.
- Nội dung tối đa 4000 ký tự, giữ xuống dòng/định dạng văn bản; số trang là số nguyên dương hoặc `null`. Để xóa nội dung, để trống ghi chú và số trang rồi lưu.
- Ghi chú trước được đối chiếu theo **Patron + đầu sách**, chỉ xét các phiếu mượn trước lượt hiện tại; không phụ thuộc mã bản sao hoặc lần chỉnh sửa gần đây nhất. Người mượn khác cùng đầu sách không trở thành nguồn ghi chú trước.
- Con dấu là dữ liệu hiển thị được suy ra từ `loanItem.returnedAt`, hoặc `returnReceipt.returnedAt` của dữ liệu cũ, gắn với từng dòng sách. Không dùng hạn trả hoặc trạng thái chung của cả phiếu để suy đoán ngày trả.

## API cá nhân

| Phương thức | Endpoint | Nội dung |
| --- | --- | --- |
| `GET` | `/api/loan-items/me/:documentId/reading-passport` | Ghi chú của lượt, ghi chú trước cùng đầu sách của chính độc giả và con dấu nếu đã trả |
| `PUT` | `/api/loan-items/me/:documentId/reading-passport` | Cập nhật ghi chú của dòng sách thuộc người đang đăng nhập |

Ví dụ body `PUT`:

```json
{ "note": "Một điều tôi muốn nhớ từ cuốn sách này.", "page": 22 }
```

Response nằm trong `data`, gồm `loanItemId`, `title`, `loanedAt`, `note`, `previous` và `stamp`. `note` có `text`, `page`, `updatedAt`; `previous` và `stamp` có thể là `null`. Nội dung được hiển thị như văn bản trong React, không chèn HTML từ ghi chú.

## Kiểm thử PostgreSQL và trình duyệt

Từ thư mục dự án, chạy:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\backend\scripts\run-postgresql-checks.ps1
```

Nhập mật khẩu PostgreSQL tại Terminal. Runner build frontend/backend và chạy ba script: `check-circulation.cjs`, `check-reader-search.cjs`, `check-reading-passport.cjs`. Bộ Hộ chiếu tự tạo database `reading_passport_<timestamp>_<hex>`, khởi động Strapi riêng và dọn database đó sau kiểm tra; không dùng database phát triển hiện có.

Kiểm thử trình duyệt dùng Chrome headless với bản frontend đã build, API Strapi thật và PostgreSQL thật. Helper chỉ chuyển URL API sang backend test; không giả lập dữ liệu trả về. Mặc định dùng `C:\Program Files\Google\Chrome\Application\chrome.exe`; có thể đặt `PASSPORT_BROWSER` thành đường dẫn trình duyệt Chromium trên máy.

Đợt kiểm tra thực tế đã đạt **13 nhóm**, gồm lưu/tải lại/sửa, lưu đồng thời không trùng, trang tùy chọn và kiểm tra đầu vào, quyền sở hữu, con dấu cũ, trả từng cuốn trong phiếu, hai độc giả cùng đầu sách, mượn lại bản sao khác, không lộ ghi chú qua danh sách dùng chung và **4 nhóm qua trình duyệt**. Chi tiết và log được ghi ở mục 11 của `AUDIT_REPORT.md`.

## Cập nhật backend, giữ database phát triển đang có

Sau khi sửa mã và cần build/kiểm tra rồi khởi động lại trên **cùng database phát triển**, dùng:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\backend\scripts\start-local-dev.ps1 -ReuseExisting
```

Chỉ dùng phiên riêng được ghi trong `backend/.tmp/local-dev-current.json`. Runner xác nhận tên/owner database và PID giữ cổng, chạy kiểm thử trên các database tạm trước, ghi số bản ghi/ID lớn nhất của các bảng dữ liệu đang có, rồi khởi động lại đúng backend của phiên. Không tạo database phát triển mới trong chế độ này và không reset dữ liệu. Frontend hiện có được giữ nếu vẫn chạy đúng cổng của phiên.
