# Chạy kiểm thử PostgreSQL trên Windows

## Kết quả mới nhất và lịch sử kiểm tra ngày 19/12/2026

**Cập nhật:** PostgreSQL đã dùng được và cả ba script mượn–trả, tìm kiếm, Hộ chiếu đọc sách đều **PASS, exit 0** trên database test riêng. Xem bằng chứng và phạm vi đã kiểm thử ở [mục 11 của báo cáo](../AUDIT_REPORT.md#112-kết-quả-kiểm-tra-thực-tế). Các dòng dưới đây giữ lại kết quả kiểm tra ban đầu, trước khi PostgreSQL được cài đặt/cấu hình.

- Nhánh làm việc: `fix-bugs`.
- Không tìm thấy dịch vụ PostgreSQL, chương trình `psql`/`pg_ctl` hoặc bản cài PostgreSQL trong các vị trí cài đặt/registry Windows đã kiểm tra.
- Ubuntu WSL không có `psql`, `pg_lsclusters`, `/usr/lib/postgresql` hoặc `/etc/postgresql`.
- Kết nối `127.0.0.1:5432` và `::1:5432` bị từ chối. Kiểm tra ngoài sandbox cũng nhận `ECONNREFUSED` ở `127.0.0.1:5432`.
- Đã chạy riêng cả `check-circulation.cjs` và `check-reader-search.cjs` với `DATABASE_CLIENT=postgres`, host `127.0.0.1`, cổng `5432` và môi trường test. Cả hai thoát `1` với `connect ECONNREFUSED 127.0.0.1:5432`, trước khi tạo database hoặc khởi động Strapi.

**Ở lần kiểm tra ban đầu, cả hai bài tích hợp bị chặn vì chưa có PostgreSQL dùng được ở đích kiểm tra.** Khi đó chưa thể xác minh đăng nhập hoặc quyền tạo database; không có dữ liệu mẫu nào được ghi vào database. Không sửa `backend/.env` hoặc cấu hình database của nhóm.

## 1. Cài và kiểm tra dịch vụ PostgreSQL

Tải trình cài Windows từ [trang PostgreSQL chính thức](https://www.postgresql.org/download/windows/). Trong trình cài EDB, chọn **PostgreSQL Server** và **Command Line Tools**; pgAdmin là tùy chọn. Chọn cổng `5432` nếu cổng đó trống, đặt mật khẩu quản trị `postgres` trực tiếp trong trình cài và ghi nhớ ở nơi quản lý mật khẩu của bạn. Có thể bỏ Stack Builder khi kết thúc. Các lựa chọn này được mô tả trong [hướng dẫn cài Windows của EDB](https://www.enterprisedb.com/docs/supported-open-source/postgresql/installing/windows).

Nếu không có quyền cài phần mềm, nhờ quản trị viên Windows cài hai thành phần trên. Không khởi tạo lại hoặc thay thế thư mục dữ liệu của một PostgreSQL đã có sẵn.

Mở PowerShell mới và kiểm tra:

```powershell
Get-Service -Name '*postgres*'
Test-NetConnection -ComputerName 127.0.0.1 -Port 5432
```

Nếu dịch vụ đã có nhưng đang `Stopped`, mở PowerShell với **Run as administrator** và chạy `Start-Service -Name '<tên dịch vụ PostgreSQL vừa liệt kê>'`, thay phần trong dấu nhọn bằng đúng tên dịch vụ. Sau đó kiểm tra lại; cần thấy dịch vụ `Running` và `TcpTestSucceeded: True`.

Nếu chọn cổng khác khi cài, dùng cổng đó ở các lệnh `psql` và tham số `-DatabasePort` bên dưới. Không dùng cổng MySQL cho các bài test này.

## 2. Tạo tài khoản riêng cho kiểm thử, nhập mật khẩu trực tiếp

Trong PowerShell, tìm `psql.exe` và kết nối bằng tài khoản quản trị PostgreSQL. Ví dụ sau dùng vị trí cài mặc định của trình cài Windows:

```powershell
$testPsqlPath = Get-ChildItem -Path 'C:\Program Files\PostgreSQL\*\bin\psql.exe' |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1 -ExpandProperty FullName
& $testPsqlPath -h 127.0.0.1 -p 5432 -U postgres -d postgres -W
```

Nhập mật khẩu `postgres` vào lời nhắc trên máy. Không đặt mật khẩu trong lệnh, file SQL hoặc gửi qua chat. `-W` yêu cầu `psql` hỏi mật khẩu trực tiếp. [Tài liệu psql](https://www.postgresql.org/docs/current/app-psql.html)

Tại dấu nhắc `postgres=#`, chạy:

```sql
CREATE ROLE library_test_runner LOGIN CREATEDB NOSUPERUSER NOCREATEROLE NOREPLICATION;
\password library_test_runner
SELECT rolname, rolcanlogin, rolcreatedb, rolsuper
FROM pg_roles WHERE rolname = 'library_test_runner';
\q
```

Lệnh `\password` hỏi mật khẩu mới hai lần tại máy; nhập mật khẩu riêng cho tài khoản test. Kết quả truy vấn cần có `rolcanlogin = t`, `rolcreatedb = t`, `rolsuper = f`. Quyền `CREATEDB` cho phép tài khoản tạo các database test tạm. [Tài liệu CREATE ROLE](https://www.postgresql.org/docs/current/sql-createrole.html)

Nếu tài khoản test này đã tồn tại, quản trị viên có thể kiểm tra dòng quyền ở trên và cấp phần còn thiếu bằng `ALTER ROLE library_test_runner LOGIN CREATEDB;`. Chỉ dùng tài khoản đã xác định dành cho test. Nếu thiếu mật khẩu quản trị, nhờ người quản lý PostgreSQL tạo/cấp quyền cho tài khoản test; không reset mật khẩu tài khoản của nhóm hoặc đổi cơ chế xác thực thành `trust`.

## 3. Chạy cả hai script với cấu hình test riêng

Trong PowerShell thông thường của tài khoản Windows đang dùng, chạy từ thư mục dự án:

```powershell
Set-Location C:\Users\Asus\quan_ly_thu_vien
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\backend\scripts\run-postgresql-checks.ps1
```

Nhập mật khẩu của **`library_test_runner`** khi được hỏi. Script sử dụng `Read-Host -AsSecureString`, chuyển mật khẩu cho tiến trình test qua biến môi trường rồi khôi phục môi trường sau khi kết thúc. Không ghi mật khẩu ra màn hình hoặc file. `-ExecutionPolicy Bypass` chỉ áp dụng cho tiến trình PowerShell này, không thay đổi chính sách lâu dài của Windows.

Nếu dùng cổng hoặc tài khoản test khác:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\backend\scripts\run-postgresql-checks.ps1 -DatabasePort 5433 -DatabaseUser library_test_other
```

Script làm tuần tự:

1. Kiểm tra TCP localhost; nếu PostgreSQL chưa lắng nghe thì dừng trước lời nhắc mật khẩu.
2. Đặt các biến test trong tiến trình, sinh các secret ứng dụng ngẫu nhiên và trỏ `ENV_PATH` đến một file dotenv tạm riêng. Cả hai script và Strapi đều dùng `ENV_PATH` này; `backend/.env` được giữ nguyên và không được nạp bởi luồng chạy này.
3. Dùng `integration-test-support.cjs` kết nối **database bảo trì `postgres`** chỉ để đọc thông tin đăng nhập và quyền `CREATEDB`, không nạp dữ liệu ứng dụng tại đó.
4. Build backend và frontend. Nếu backend đã có bản build phù hợp, có thể thêm `-SkipBuild`; frontend vẫn được build để bài kiểm tra trình duyệt dùng đúng nguồn hiện tại.
5. Chạy lần lượt `check-circulation.cjs`, `check-reader-search.cjs`, `check-reading-passport.cjs`; bài sau vẫn chạy nếu bài trước báo lỗi kiểm thử.
6. Báo `PASS`/`FAIL` và mã thoát cho từng script, dọn file dotenv tạm và khôi phục các biến môi trường ban đầu.

Các biến chính được đặt bằng đúng tên mà `backend/config/database.ts` sử dụng:

| Biến | Giá trị trong luồng test |
| --- | --- |
| `DATABASE_CLIENT` | `postgres`, không dùng `auto` hoặc `mysql` |
| `DATABASE_HOST` | `127.0.0.1`, chỉ chấp nhận loopback |
| `DATABASE_PORT` | `5432` mặc định, hoặc tham số `-DatabasePort` |
| `DATABASE_USERNAME` | `library_test_runner` mặc định |
| `DATABASE_PASSWORD` | Nhập kín trên máy, chỉ tồn tại trong môi trường tiến trình |
| `DATABASE_NAME` | Tên database tạm mới do từng script tạo trước khi nạp Strapi |
| `DATABASE_SCHEMA` | `public` trong database tạm đó |
| `DATABASE_URL` | Rỗng, tránh ghi đè đích kết nối |
| `DATABASE_SSL` | `false` cho kết nối localhost của luồng này |
| `NODE_ENV` | `test` khi khởi động backend kiểm thử |
| `HOST`, `PORT` | `127.0.0.1`, `0` — backend test dùng cổng HTTP trống |

`DATABASE_NAME=library_test_local` ban đầu chỉ là giá trị chờ trong runner; không khởi động backend với giá trị đó và không cần tạo database mang tên này thủ công. Trước khi nạp Strapi, mỗi bài thay bằng tên database vừa tạo thành công của chính lượt chạy.

## 4. Xác nhận đích backend trước khi tạo dữ liệu mẫu

Không cần chạy thêm `npm run develop` hoặc `npm run start` trong một cửa sổ khác. **Mỗi bài tự khởi động backend Strapi của nó**, tạo dữ liệu mẫu, gọi HTTP localhost và tắt backend sau khi kiểm tra.

| Bài kiểm tra | Database riêng | Dữ liệu/hành vi được kiểm tra |
| --- | --- | --- |
| `check-circulation.cjs` | `library_check_<timestamp>_<8 ký tự hex>` | Quyền, hồ sơ độc giả, yêu cầu online, lập phiếu, các thao tác đồng thời |
| `check-reader-search.cjs` | `reader_search_<timestamp>_<8 ký tự hex>` | Tìm kiếm HTTP, bộ lọc, dữ liệu sách cũ, bản sao, facets, phân trang và quyền truy cập |
| `check-reading-passport.cjs` | `reading_passport_<timestamp>_<8 ký tự hex>` | Ghi chú riêng tư, con dấu, mượn lại bản sao khác; hai độc giả và trình duyệt với API thật |

Sau `CREATE DATABASE`, trước `app.load()` và mọi bootstrap/fixture, mỗi script kiểm tra cấu hình thực tế của Strapi: môi trường `test`, client PostgreSQL, host/port/user/password khớp môi trường test, URL kết nối rỗng, schema `public` và database đúng tên tạm của lượt chạy. Cấu hình không khớp sẽ dừng trước khi nạp ứng dụng. Log phải có dạng:

```text
[test target] NODE_ENV=test client=postgres host=127.0.0.1 port=5432 database=library_check_... schema=public
[test target] NODE_ENV=test client=postgres host=127.0.0.1 port=5432 database=reader_search_... schema=public
[test target] NODE_ENV=test client=postgres host=127.0.0.1 port=5432 database=reading_passport_... schema=public
```

Các lệnh tạo database không dùng `IF NOT EXISTS`: nếu tên đã tồn tại, lượt chạy không nhận database đó làm của mình. Phần dọn dẹp hiện có chỉ xóa database có tên đúng mẫu và đã được tạo thành công trong lượt chạy, sau khi đóng backend. Nếu ngắt cưỡng bức tiến trình, database tạm có thể còn lại; không xóa database không thuộc lượt test.

## 5. Khi còn bị chặn

| Thông báo | Bước cần làm trên Windows |
| --- | --- |
| `Cannot reach PostgreSQL` / `ECONNREFUSED` | Kiểm tra dịch vụ, cổng và `Test-NetConnection` ở mục 1; chưa phải lỗi mật khẩu |
| `password authentication failed` / `28P01` | Chạy lại runner và nhập đúng mật khẩu của tài khoản test; nếu quên, nhờ quản trị viên đặt lại **tài khoản test** bằng `\password` |
| Tài khoản không tồn tại / `28000` | Tạo tài khoản test bằng mục 2 và kiểm tra đúng `-DatabaseUser` |
| Thiếu `CREATEDB` / `permission denied to create database` | Quản trị viên chạy `ALTER ROLE library_test_runner CREATEDB;`, sau đó chạy lại runner |
| SWC hoặc `EPERM` khi build trong sandbox | Chạy runner bằng PowerShell thông thường trên máy, như mục 3; lần xác minh trước đã build thành công trong môi trường đó |

Mã thoát runner: `0` khi cả ba script đạt, `1` khi có script kiểm tra không đạt, `2` khi môi trường/preflight/build còn bị chặn. Dừng ở kiểm tra môi trường không được tính là test nghiệp vụ đã đạt. Bài Hộ chiếu dùng Chrome headless (hoặc đường dẫn Chromium đặt qua `PASSPORT_BROWSER`); xem [hướng dẫn module](HO_CHIEU_DOC_SACH.md).
