# Báo cáo rà soát dự án quản lý thư viện

Ngày lập: **19/12/2026**, múi giờ **Asia/Saigon**. Phiên bản mã nguồn được kiểm tra: **`b9071ba`**.

**Cập nhật trên nhánh `fix-bugs`:** module **Hộ chiếu đọc sách** đã triển khai và đạt **13 nhóm kiểm thử PostgreSQL/trình duyệt**, cùng hai bài hồi quy mượn–trả và tìm kiếm đều **PASS, exit 0**; xem **mục 11**. Lint, build frontend/backend và TypeScript đạt. Ứng dụng đang chạy tại frontend `http://127.0.0.1:5174`, backend `http://127.0.0.1:1338`, trên chính database phát triển riêng trước đó; các bảng dữ liệu được đối chiếu trước/sau khởi động lại. Các mục 1–10 giữ lại kết quả của những lần rà soát trước.

## 1. Kết quả chính và phạm vi

- **Build frontend thành công**, mã thoát `0`; log có **4 cảnh báo build**.
- **Kiểm tra TypeScript backend thành công**, mã thoát `0`; không có chẩn đoán lỗi hoặc cảnh báo.
- **Lint frontend không đạt**: ESLint tổng kết **14 lỗi, 0 cảnh báo**, mã thoát `1`, tại **13 file**.
- **Build backend không đạt**, mã thoát `1`: bước biên dịch TypeScript hoàn tất nhưng bước dựng trang quản trị thất bại với thông báo `Failed to load native binding`. Log còn ghi nhận lỗi `EPERM` khi truy cập cấu hình Strapi.

Báo cáo kiểm tra các script trong ba file `package.json`, chạy các lệnh build/lint có cấu hình và kiểm tra TypeScript backend bằng trình biên dịch cục bộ. Các vị trí nguồn liên quan đến chẩn đoán đã được đối chiếu. Chưa chạy kiểm thử nghiệp vụ, tích hợp cơ sở dữ liệu, trình duyệt hoặc đánh giá bảo mật; kết quả dưới đây không xác nhận các phần đó đã đạt. Bước này chỉ tạo báo cáo, chưa sửa mã nguồn, cấu hình hay cài lại dependency.

Môi trường thực thi: **Windows, PowerShell, Node.js `v24.21.0`, npm `11.20.0`**, dùng các dependency đã có trong workspace.

## 2. Các script đã kiểm tra

| File | Build | Kiểm tra TypeScript | Lint | Các script khác |
| --- | --- | --- | --- | --- |
| `package.json` | Không có | Không có | Không có | `postinstall`, `dev:backend`, `dev:frontend`, `dev` |
| `frontend/package.json` | Dòng 8: `build` → `vite build` | Không có | Dòng 9: `lint` → `eslint .` | `dev`, `preview` |
| `backend/package.json` | Dòng 7: `build` → `strapi build` | Không có script riêng; có dependency `typescript` và `backend/tsconfig.json` | Không có | `console`, `deploy`, `dev`, `develop`, `start`, `strapi`, `upgrade`, `upgrade:dry` |

Không có script `test` trong ba file trên. Không chạy các script phát triển, cài đặt, triển khai hoặc nâng cấp vì chúng không phải các phép kiểm tra được yêu cầu.

## 3. Lệnh và kết quả thực tế

Các lệnh dùng `npm.cmd` để gọi npm từ PowerShell trên Windows. Mọi lệnh dưới đây đã kết thúc, không còn bước kiểm tra đang chờ.

| Thư mục chạy | Lệnh đã chạy | Mã thoát | Lỗi | Cảnh báo | Kết quả |
| --- | --- | --- | --- | --- | --- |
| `frontend` | `npm.cmd run build` | `0` | Không có lỗi build được in trong log | **4**, đếm theo các thông báo trong log | Thành công; 119 module được chuyển đổi, có đầu ra trong `frontend/dist` |
| `backend` | `.\node_modules\.bin\tsc.cmd --noEmit` | `0` | **0** | **0** | Thành công; không in chẩn đoán |
| `frontend` | `npm.cmd run lint` | `1` | **14**, theo tổng kết ESLint | **0**, theo tổng kết ESLint | Không đạt |
| `backend` | `$env:STRAPI_TELEMETRY_DISABLED = 'true'; npm.cmd run build` | `1` | Không có bộ đếm tổng lỗi; có **2 nhóm thông báo lỗi chính**: `EPERM` và lỗi nạp native binding | **0** thông báo cảnh báo trong log | Biên dịch TypeScript thành công; dựng trang quản trị thất bại |

`STRAPI_TELEMETRY_DISABLED` chỉ được đặt cho tiến trình chạy kiểm tra, không ghi vào file cấu hình. Kiểm tra `tsc --noEmit` là phép kiểm tra bổ sung bằng dependency đã cài, không phải một npm script có sẵn. Phạm vi của nó theo `backend/tsconfig.json`, trong đó loại trừ `src/admin/`, `src/plugins/**` và `**/*.test.*`; không dùng kết quả này để kết luận trang quản trị đã build thành công.

### 3.1. Build frontend

Log xác nhận:

```text
✓ 119 modules transformed.
dist/index.html                   7.09 kB │ gzip:   1.52 kB
dist/assets/index-Bs_x1tRJ.css    0.24 kB │ gzip:   0.17 kB
dist/assets/index-K01ICjOR.js   656.83 kB │ gzip: 160.72 kB
✓ built in 238ms
```

Bốn cảnh báo build gồm **3 lần** `Unknown at rule: @tailwind`, ứng với ba chỉ thị đầu `frontend/src/index.css`, và **1 lần** `Some chunks are larger than 500 kB after minification`. Đây là cảnh báo của quá trình build, tách biệt với **0 cảnh báo ESLint**.

### 3.2. Kiểm tra TypeScript backend

Lệnh `.\node_modules\.bin\tsc.cmd --noEmit` kết thúc với mã `0`, không có đầu ra chẩn đoán. Riêng trong lệnh build backend, Strapi cũng in `✔ Compiling TS (2920ms)` trước khi bước dựng trang quản trị thất bại.

### 3.3. Build backend

Các chẩn đoán chính được giữ nguyên nội dung:

```text
Failed to load command [Error: EPERM: operation not permitted, open
'C:\Users\Asus\AppData\Roaming\xdg.config\com.strapi\config.json']
```

```text
✔ Compiling TS (2920ms)
✔ Building build context (121ms)
✖ Building admin panel
Error: Failed to load native binding
```

Stack trace chỉ tới `backend/node_modules/@swc/core/binding.js:345:11` và `backend/node_modules/@swc/core/index.js:66:17`. Không có đủ thông tin trong log để khẳng định thiếu gói native, sai kiến trúc hay một nguyên nhân sâu hơn. Lỗi `EPERM` xuất hiện trước, nhưng quá trình vẫn tiếp tục biên dịch; chưa có bằng chứng cho thấy nó gây ra lỗi native binding.

### 3.4. Lint frontend

Tổng kết nguyên bản của ESLint:

```text
✖ 14 problems (14 errors, 0 warnings)
```

| Rule | Số lỗi | Số cảnh báo |
| --- | ---: | ---: |
| `react-hooks/set-state-in-effect` | 9 | 0 |
| `react-hooks/immutability` | 1 | 0 |
| `react-refresh/only-export-components` | 1 | 0 |
| `no-unused-vars` | 3 | 0 |
| **Tổng** | **14** | **0** |

## 4. Phân loại mức độ

Mức độ dưới đây là đánh giá ưu tiên xử lý của báo cáo. ESLint gọi cả 14 chẩn đoán là `error`; nhãn đó khác với phân loại Critical, High, Medium, Low. Các ảnh hưởng có điều kiện là rủi ro cần kiểm chứng, không phải lỗi lúc chạy đã được tái hiện.

| Mức độ | Tiêu chí áp dụng | Phát hiện tương ứng |
| --- | --- | --- |
| **Critical — Nghiêm trọng** | Có bằng chứng về ảnh hưởng đặc biệt nghiêm trọng như mất dữ liệu hoặc truy cập trái phép diện rộng | Chưa có bằng chứng để ghi nhận phát hiện ở mức này từ các kiểm tra đã chạy; không kết luận toàn dự án không có lỗi Critical |
| **High — Cao** | Chặn hoàn tất build để tạo bản triển khai | **B01** |
| **Medium — Trung bình** | Lỗi về vòng đời/render React, lỗi quyền truy cập công cụ hoặc cảnh báo xử lý CSS cần giải quyết | **B02, B03; L01, L04, L05, L06, L07, L08, L09, L12, L13, L14** |
| **Low — Thấp** | Vệ sinh mã nguồn, hỗ trợ Fast Refresh hoặc cảnh báo kích thước bundle | **B04; L02, L03, L10, L11** |

Mã `B` biểu thị nhóm vấn đề trong log build, mã `L` biểu thị từng lỗi ESLint. Không cộng số nhóm vấn đề build vào con số **14 lỗi lint**.

## 5. Chi tiết vấn đề build

### B01 — High: Không dựng được trang quản trị backend

- **File, dòng:** script gọi tại `backend/package.json:7`; stack trace trong dependency đã cài tại `backend/node_modules/@swc/core/binding.js:345:11`, qua `backend/node_modules/@swc/core/index.js:66:17`.
- **Thông báo:** `Error: Failed to load native binding`.
- **Nguyên nhân trực tiếp:** trình nạp của `@swc/core` không nạp được native binding. Nguyên nhân sâu hơn chưa xác định từ log hiện có.
- **Ảnh hưởng đã quan sát:** `strapi build` dừng ở bước `Building admin panel`, mã thoát `1`; chưa tạo được bản build backend hoàn chỉnh.
- **Khắc phục đề xuất:** kiểm tra lỗi gốc khi nạp binding, nền tảng/kiến trúc Node.js và gói native tương ứng của dependency đang cài; khôi phục dependency phù hợp sau khi xác định nguyên nhân, rồi chạy lại `npm.cmd run build`. Không sửa trực tiếp file trong `node_modules` để che lỗi.

### B02 — Medium: Lỗi quyền truy cập cấu hình Strapi

- **File, dòng:** `C:\Users\Asus\AppData\Roaming\xdg.config\com.strapi\config.json`; log không cung cấp số dòng. Script kích hoạt ở `backend/package.json:7`.
- **Thông báo:** `EPERM: operation not permitted, open` kèm `Failed to load command`.
- **Nguyên nhân trực tiếp:** thao tác mở file cấu hình bị môi trường từ chối. Chưa xác định cơ chế từ chối cụ thể từ log.
- **Ảnh hưởng đã quan sát:** CLI in lỗi truy cập cấu hình; quá trình vẫn chạy tiếp đến bước biên dịch và dựng trang quản trị. Không quy kết đây là nguyên nhân của B01.
- **Khắc phục đề xuất:** kiểm tra quyền truy cập mà CLI cần đối với file và thư mục cấu hình, cùng tài khoản thực thi; chạy lại trong môi trường có quyền phù hợp. Chưa thay đổi quyền hay cấu hình ở bước lập báo cáo.

### B03 — Medium: Ba chỉ thị Tailwind không được bộ xử lý CSS nhận diện

- **File, dòng:** `frontend/src/index.css:1`, `frontend/src/index.css:2`, `frontend/src/index.css:3`.
- **Thông báo:** `[lightningcss minify] Unknown at rule: @tailwind`, xuất hiện **3 lần**.
- **Nguyên nhân trực tiếp:** bước minify CSS gặp ba chỉ thị `@tailwind base`, `@tailwind components`, `@tailwind utilities` chưa được xử lý thành CSS mà nó nhận diện.
- **Ảnh hưởng đã quan sát:** build vẫn thành công nhưng có ba cảnh báo. Chưa kiểm chứng giao diện nên không kết luận CSS hay giao diện thực tế bị hỏng.
- **Khắc phục đề xuất:** đối chiếu cách khai báo CSS và pipeline Vite/PostCSS với phiên bản Tailwind đã cài; cấu hình bước xử lý tương ứng, sau đó kiểm tra CSS đầu ra và giao diện.

### B04 — Low: Chunk JavaScript vượt ngưỡng cảnh báo

- **File, dòng:** đầu ra sinh tự động `frontend/dist/assets/index-K01ICjOR.js`; log không cung cấp số dòng nguồn gây ra kích thước bundle.
- **Thông báo:** `Some chunks are larger than 500 kB after minification`.
- **Nguyên nhân trực tiếp:** chunk JavaScript **656,83 kB** sau minify vượt ngưỡng cảnh báo **500 kB**; kích thước gzip được báo là **160,72 kB**.
- **Ảnh hưởng đã quan sát:** build có một cảnh báo về kích thước. Chưa đo thời gian tải hay hiệu năng trình duyệt.
- **Khắc phục đề xuất:** xem xét tách tải các trang bằng `import()` và kiểm tra phân bố dependency trong bundle; đo lại kích thước, thời gian tải sau khi tối ưu. Không chỉ tăng ngưỡng cảnh báo để coi vấn đề đã được xử lý.

## 6. Chi tiết 14 lỗi lint

Các số dòng và cột dưới đây lấy từ lần chạy `npm.cmd run lint`. Cột thông báo giữ nguyên dòng chẩn đoán chính của ESLint; phần giải thích và đề xuất sửa được viết bằng tiếng Việt.

### 6.1. Vị trí và thông báo

| Mã | Mức độ | File | Dòng:cột | Rule | Thông báo lỗi |
| --- | --- | --- | --- | --- | --- |
| L01 | Medium | `frontend/src/components/counter/ReturnList.jsx` | **25:21** | `react-hooks/set-state-in-effect` | `Error: Calling setState synchronously within an effect can trigger cascading renders` |
| L02 | Low | `frontend/src/context/ToastContext.jsx` | **4:14** | `react-refresh/only-export-components` | `Fast refresh only works when a file only exports components. Use a new file to share constants or functions between components` |
| L03 | Low | `frontend/src/main.jsx` | **1:8** | `no-unused-vars` | `'React' is defined but never used` |
| L04 | Medium | `frontend/src/pages/admin/BaoCaoThongKe/TyLeKhaiThac.jsx` | **32:19** | `react-hooks/immutability` | `Error: Cannot reassign variable after render completes` |
| L05 | Medium | `frontend/src/pages/admin/BaoCaoThongKe/index.jsx` | **43:5** | `react-hooks/set-state-in-effect` | `Error: Calling setState synchronously within an effect can trigger cascading renders` |
| L06 | Medium | `frontend/src/pages/admin/CauHinhHeThong/index.jsx` | **41:5** | `react-hooks/set-state-in-effect` | `Error: Calling setState synchronously within an effect can trigger cascading renders` |
| L07 | Medium | `frontend/src/pages/admin/DashboardTongQuan/index.jsx` | **33:5** | `react-hooks/set-state-in-effect` | `Error: Calling setState synchronously within an effect can trigger cascading renders` |
| L08 | Medium | `frontend/src/pages/admin/PhieuMuonTra/Section5.jsx` | **33:21** | `react-hooks/set-state-in-effect` | `Error: Calling setState synchronously within an effect can trigger cascading renders` |
| L09 | Medium | `frontend/src/pages/admin/PhieuMuonTra/Section5.jsx` | **34:21** | `react-hooks/set-state-in-effect` | `Error: Calling setState synchronously within an effect can trigger cascading renders` |
| L10 | Low | `frontend/src/pages/admin/QuanLyDauSach/Section5.jsx` | **5:12** | `no-unused-vars` | `'setQ' is assigned a value but never used` |
| L11 | Low | `frontend/src/pages/admin/QuanLyDocGia/Section3.jsx` | **7:9** | `no-unused-vars` | `'remove' is assigned a value but never used` |
| L12 | Medium | `frontend/src/pages/admin/QuanLyTheLoai/Section2.jsx` | **227:5** | `react-hooks/set-state-in-effect` | `Error: Calling setState synchronously within an effect can trigger cascading renders` |
| L13 | Medium | `frontend/src/pages/admin/QuanLyTheLoai/index.jsx` | **44:5** | `react-hooks/set-state-in-effect` | `Error: Calling setState synchronously within an effect can trigger cascading renders` |
| L14 | Medium | `frontend/src/pages/reader/ChiTietSach/index.jsx` | **37:5** | `react-hooks/set-state-in-effect` | `Error: Calling setState synchronously within an effect can trigger cascading renders` |

### 6.2. Nguyên nhân, ảnh hưởng và cách sửa đề xuất

Tất cả 14 lỗi đều góp vào kết quả lint không đạt. Với nhóm `set-state-in-effect`, ESLint cảnh báo khả năng tạo các lượt render nối tiếp do cập nhật state đồng bộ; báo cáo chưa đo hiệu năng hoặc tái hiện lỗi giao diện. Hàm khai báo `async` vẫn thực thi phần trước `await` một cách đồng bộ, nên chỉ chuyển lời gọi setter vào một hàm `async` không giải quyết nguyên nhân.

| Mã | Nguyên nhân tại mã nguồn | Ảnh hưởng | Cách sửa đề xuất cho bước sau |
| --- | --- | --- | --- |
| L01 | Effect gọi `load()` rồi `setResult(null)` và `setHighlight(null)`; nhánh thiếu `code` của `load` còn gọi `setItems([])` ngay. | Vi phạm rule cập nhật state đồng bộ trong effect; có thể phát sinh render nối tiếp khi đổi độc giả. | Khởi tạo/reset phần hiển thị theo mã độc giả bằng vòng đời component có `key` phù hợp hoặc sự kiện đổi độc giả; để effect quản lý tải dữ liệu và cập nhật kết quả trong callback bất đồng bộ. |
| L02 | Cùng file xuất hook `useToast` và component `ToastProvider`. | Không đáp ứng điều kiện của rule Fast Refresh; lint thất bại. Chưa kiểm tra hành vi làm mới thực tế. | Tách context/hook ra module dùng chung, giữ module provider chỉ xuất component; cập nhật các import liên quan. |
| L03 | Import mặc định `React` nhưng không có tham chiếu tới biến này. | Có import không sử dụng; lint thất bại. | Bỏ import `React` không dùng, giữ các import đang được sử dụng. |
| L04 | Callback `patronTypeBreakdown.map()` sửa biến `offset` của phạm vi ngoài bằng `offset += len` khi tạo các vòng SVG. | Bị rule `immutability` đánh dấu; tính toán biểu đồ phụ thuộc vào biến tích lũy bị sửa. Chưa xác nhận biểu đồ hiển thị sai. | Tính trước dữ liệu từng đoạn và tổng tích lũy bằng phép biến đổi thuần trước JSX; callback render chỉ đọc `dashOffset` đã tính, không sửa biến ngoài. |
| L05 | Effect gọi `loadReports()`; hàm gọi `setLoading(true)` và `setError('')` trước `await`. | Vi phạm rule; có thể thêm lượt render khi tải báo cáo hoặc đổi bộ lọc. | Tách khởi tạo và tải lại: đặt loading ban đầu trong state khởi tạo, cập nhật trạng thái yêu cầu ở sự kiện đổi bộ lọc/tải lại; effect nhận kết quả hoặc lỗi từ tác vụ bất đồng bộ. |
| L06 | Effect gọi `loadData()`; hàm đặt loading và xóa lỗi trước `await`. | Vi phạm rule; có thể thêm lượt render khi tải cấu hình. | Tách luồng tải ban đầu khỏi thao tác tải lại/lưu; dùng giá trị state khởi tạo và sự kiện cho trạng thái bắt đầu, chỉ áp dụng kết quả API trong callback bất đồng bộ. |
| L07 | Effect gọi `loadDashboard(false)`; nhánh này gọi `setLoading(true)` rồi `setError('')` đồng bộ. | Vi phạm rule; có thể thêm lượt render khi mở bảng điều khiển. | Dùng trạng thái khởi tạo cho lần mở trang; chuyển trạng thái bắt đầu đồng bộ thủ công vào handler của thao tác đó, để effect tập trung tải và nhận dữ liệu. |
| L08 | Effect phụ thuộc `filters` và gọi trực tiếp `setPage(1)`. | Reset trang cần thêm một lượt cập nhật sau render; lint thất bại. | Quản lý trang và bộ lọc tại cùng nơi xử lý sự kiện; đặt trang về `1` cùng lúc đổi bộ lọc thay vì bằng một effect riêng. |
| L09 | Effect gọi `load(page)`; hàm đặt `setLoading(true)` trước `await`. Đây là lỗi riêng với L08 trong cùng file. | Vi phạm rule ở luồng tải danh sách phiếu; có thể tạo render nối tiếp. | Tách tải ban đầu khỏi tải theo sự kiện; quản lý trạng thái bắt đầu khi đổi trang/bộ lọc hoặc yêu cầu làm mới, rồi cập nhật dữ liệu và kết thúc loading từ kết quả bất đồng bộ. |
| L10 | Destructure `setQ` từ `useState` nhưng không dùng setter. | Có biến không sử dụng; lint thất bại. | Bỏ binding `setQ` nếu không cần cập nhật `q`; nếu cần nhập tìm kiếm thì kết nối setter với handler tương ứng theo yêu cầu chức năng. |
| L11 | Khai báo hàm `remove` nhưng không có nơi gọi. | Có helper không sử dụng; lint thất bại. | Xóa helper chưa dùng và dọn binding liên quan nếu cũng trở thành thừa; chỉ nối hàm vào thao tác giao diện khi hành vi đó được yêu cầu. |
| L12 | Effect lúc mở modal gọi `loadShelves()`; hàm gọi `setLoading(true)` đồng bộ trước khi chờ API. | Vi phạm rule; có thể thêm lượt render khi mở danh sách kệ sách. | Tận dụng `loading` khởi tạo là `true` cho lần tải đầu, tách phần bắt đầu tải lại sang handler; effect chỉ quản lý yêu cầu và nhận kết quả bất đồng bộ. |
| L13 | Effect gọi `loadData()`; hàm đặt loading và xóa lỗi ngay trước `await`. | Vi phạm rule; có thể thêm lượt render khi tải/lọc thể loại. | Đặt state ban đầu phù hợp; quản lý trạng thái bắt đầu ở sự kiện đổi bộ lọc/tải lại và nhận kết quả trong callback, tránh setter đồng bộ trên đường chạy của effect. |
| L14 | Effect phụ thuộc `id` và gọi liên tiếp `setLoading`, `setError`, `setBook`, `setRelated` trước các yêu cầu API. | Vi phạm rule; có thể tạo render nối tiếp khi chuyển đầu sách. Chưa tái hiện lỗi hiển thị. | Tách phần chi tiết thành component có `key` theo `id` để khởi tạo lại state khi đổi sách, hoặc quản lý chuyển ID trong sự kiện; giữ việc cập nhật kết quả API bất đồng bộ và kiểm soát phản hồi cũ. |

## 7. Thứ tự xử lý và kiểm tra lại

1. Xác định nguyên nhân native binding của **B01** để hoàn tất build backend; xử lý riêng lỗi quyền cấu hình **B02**.
2. Sửa **10 lỗi lint Medium** liên quan đến hooks và tính bất biến; đối chiếu hành vi tải dữ liệu, đổi bộ lọc, phân trang và đổi đầu sách sau sửa.
3. Xử lý **B03** và kiểm tra CSS đầu ra/giao diện; hoàn tất **4 lỗi lint Low**, sau đó đánh giá tối ưu bundle **B04**.
4. Chạy lại `npm.cmd run build` và `npm.cmd run lint` trong `frontend`; chạy `.\node_modules\.bin\tsc.cmd --noEmit` và `npm.cmd run build` trong `backend`. Ghi lại số lỗi, số cảnh báo và mã thoát thực tế của lần kiểm tra mới.

Các mục trên là đề xuất cho bước sửa và xác minh tiếp theo, chưa phải kết quả đã khắc phục. Báo cáo hiện tại giữ nguyên kết quả thực tế: **frontend build đạt; TypeScript backend đạt; ESLint 14 lỗi, 0 cảnh báo; backend build chưa đạt**.

## 8. Kết quả sửa lỗi trên nhánh `fix-bugs`

### 8.1. Nhánh và phạm vi thay đổi

Đã kiểm tra nhánh trước khi sửa: nhánh hiện tại là **`fix-bugs`**, nên không cần tạo hoặc chuyển nhánh. Trước khi sửa, Git chỉ ghi nhận `AUDIT_REPORT.md` chưa được theo dõi. Không reset database, không commit hoặc push. Không sửa cấu hình ESLint, không tắt rule và không thêm chỉ thị bỏ qua lint.

### 8.2. Nguyên nhân thực tế của lỗi backend

Đã chạy lại `npm.cmd run build` trong `backend` bằng môi trường sandbox và tái hiện hai lỗi trong báo cáo ban đầu. Tiếp đó đã kiểm tra trực tiếp lỗi gốc khi `require('@swc/core')` và theo dõi các thao tác truy cập file của Strapi CLI.

| Vấn đề | Bằng chứng mới | Cách xử lý và kết quả |
| --- | --- | --- |
| **B01 — SWC** | Native loader thử binding cạnh package rồi chuyển sang gói `@swc/core-win32-x64-msvc` đã có sẵn. Lỗi gốc của gói này là **`ERR_SWC_NATIVE_CACHE`**: cache người dùng Windows thuộc tài khoản `Asus`, còn tiến trình đang chạy bằng `CodexSandboxOffline`; các đường dẫn cache dự phòng bị từ chối truy cập. Đây không phải bằng chứng gói native chưa được cài. | Chạy build bằng tài khoản Windows ngoài sandbox, cho phép dùng cache thuộc đúng tài khoản. Build hoàn tất cả bước `Building admin panel`, mã thoát `0`; không cần cài lại dependency hoặc sửa mã backend. |
| **B02 — EPERM** | Theo dõi `fs` cho thấy Cloud CLI đọc cấu hình rồi gọi **`writeFile`** để lưu `installId`. Call stack đi qua `initCloudCLIConfig` trong `@strapi/cloud-cli/dist/index.js`, `saveLocalConfig` trong `dist/config/local.js`, rồi `fs-extra.writeJson`/`jsonfile`. Thao tác bị từ chối là **mở file để ghi** `C:\Users\Asus\AppData\Roaming\xdg.config\com.strapi\config.json`, không phải truy cập database. | Build ngoài sandbox dùng quyền của tài khoản sở hữu cấu hình; log không còn `EPERM`. Không nới quyền ACL hoặc sửa dependency để bỏ qua kiểm tra quyền. |

Đã kiểm tra lại build backend sau khi hoàn tất các sửa đổi frontend và nhận kết quả thành công. Lệnh trong sandbox vẫn chịu giới hạn quyền của môi trường; kết quả thành công được ghi rõ là chạy **ngoài sandbox**, không phải một bản vá mã nguồn backend. Biến `STRAPI_TELEMETRY_DISABLED=true` chỉ áp dụng cho tiến trình kiểm tra.

### 8.3. Sửa lint và cảnh báo frontend

- **L01:** reset có điều kiện phần state phụ thuộc mã độc giả khi mã thay đổi; giữ ô quét và trạng thái thao tác đang xử lý. Effect tải dữ liệu chỉ cập nhật state trong callback của Promise. Bổ sung dependency `toast` và bỏ chỉ thị tắt `exhaustive-deps` cũ tại vị trí này.
- **L02:** tách `ToastProvider` sang file riêng; các nơi dùng `useToast` tiếp tục import hook từ `ToastContext`.
- **L03, L10, L11:** bỏ import `React`, binding `setQ` và helper `remove` không được sử dụng; giữ các phần state còn được đọc.
- **L04:** tính sẵn độ dài và độ lệch từng đoạn biểu đồ trước callback tạo JSX; callback không sửa biến tích lũy bên ngoài. Giá trị độ lệch được kiểm tra lại trên trình duyệt.
- **L05, L06, L07, L09, L12, L13:** tách yêu cầu API khỏi thao tác bắt đầu tải/làm mới; dùng state khởi tạo, handler sự kiện và callback `.then/.catch/.finally` cho các giai đoạn tương ứng. Giữ đường dẫn API, thông báo và các thao tác thử lại/làm mới hiện có.
- **L08:** reset trang có điều kiện khi đối tượng bộ lọc thay đổi, trước khi effect tải dữ liệu được thực thi; giữ state chi tiết phiếu và tải bộ lọc mới từ trang `1`.
- **L14:** tách phần chi tiết sách với `key` theo ID, khởi tạo state theo vòng đời đó và bỏ qua callback của yêu cầu thuộc sách đã rời khỏi.
- **B03:** xác nhận `index.html` đang tải Tailwind CDN và chứa cấu hình theme. Bỏ ba chỉ thị `@tailwind` thừa trong `src/index.css`; giữ cấu hình CDN và các quy tắc CSS còn lại, không chuyển phiên bản hay pipeline Tailwind.
- **B04:** cấu hình `build.rolldownOptions.output.codeSplitting` để tách các module trong `node_modules` thành chunk `vendor`. Không thay đổi route hoặc cơ chế tải trang và không tăng ngưỡng cảnh báo kích thước.

Build frontend mới tạo chunk ứng dụng **398,50 kB**, chunk `vendor` **258,08 kB** và runtime **0,59 kB**; log không còn cảnh báo chỉ thị CSS hoặc chunk lớn hơn `500 kB`. Việc tách chunk không đồng nghĩa đã giảm tổng dung lượng hoặc đã đo tốc độ tải thực tế.

### 8.4. Kết quả xác minh cuối

| Thư mục | Lệnh | Mã thoát | Kết quả thực tế |
| --- | --- | --- | --- |
| `frontend` | `npm.cmd run lint` | **0** | **0 lỗi, 0 cảnh báo**; cấu hình/rule ESLint giữ nguyên |
| `frontend` | `npm.cmd run build` | **0** | **120 module** được chuyển đổi; **0 cảnh báo** được in trong log |
| `backend` | `.\node_modules\.bin\tsc.cmd --noEmit` | **0** | Không có chẩn đoán lỗi hoặc cảnh báo |
| `backend` | `$env:STRAPI_TELEMETRY_DISABLED = 'true'; npm.cmd run build` — ngoài sandbox | **0** | `Compiling TS`, `Building build context` và `Building admin panel` đều thành công; không còn chẩn đoán SWC/EPERM |
| `backend` | `node scripts\check-circulation.cjs` | **1** | Bị chặn tại `scripts/check-circulation.cjs:14`: `This check requires PostgreSQL`; giá trị `DATABASE_CLIENT` là `undefined` |
| `backend` | `node scripts\check-reader-search.cjs` | **1** | Bị chặn tại `scripts/check-reader-search.cjs:9`: assertion yêu cầu `DATABASE_CLIENT === 'postgres'`, thực tế là `undefined` |
| `backend` | `node .tmp\check-frontend.cjs` — ngoài sandbox | **0** | **7 nhóm kiểm tra giao diện qua Chrome headless đạt**, dùng bản frontend đã build và API giả cục bộ |
| Gốc dự án | `git diff --check` | **0** | Không có lỗi khoảng trắng trong diff |

Không có `backend/.env` tại thời điểm kiểm tra và không có các biến kết nối PostgreSQL trong môi trường thực thi. Hai script tích hợp dừng ở assertion đầu vào, **trước khi mở kết nối hoặc tạo database tạm**; chưa có kết quả kiểm thử tích hợp nghiệp vụ để báo đạt. Không tự đặt thông tin kết nối hoặc chạy script nhập dữ liệu.

Bảy nhóm kiểm tra trình duyệt gồm:

1. Dashboard tải lần đầu, đồng bộ thủ công và hiển thị toast sau khi tách bundle.
2. Báo cáo chỉ gửi yêu cầu cho khoảng ngày tùy chọn khi đủ hai ngày; độ lệch các đoạn biểu đồ giữ đúng giá trị.
3. Cấu hình hệ thống hiển thị lỗi API, thử lại và kết thúc trạng thái tải/xóa lỗi.
4. Lọc thể loại và tải dữ liệu ban đầu trong modal kệ sách.
5. Phiếu mượn chuyển trang, đổi bộ lọc về trang `1` và bỏ lựa chọn sau làm mới.
6. Quầy trả đổi độc giả, tải lại danh sách sách và giữ nội dung ô quét.
7. Chi tiết sách đổi ID và không bị phản hồi chậm của sách trước ghi đè.

Helper trình duyệt nằm trong **`backend/.tmp/check-frontend.cjs`**, là file kiểm tra cục bộ được Git bỏ qua. Nó dùng hồ sơ trình duyệt tạm, chặn mạng ngoài và thay các yêu cầu API bằng dữ liệu giả; không kết nối database và không thay thế hai bài kiểm tra tích hợp PostgreSQL đang bị chặn. Không ghi nhận JavaScript error/unhandled rejection trong các luồng trình duyệt đã kiểm tra.

### 8.5. Các file dự án đã thay đổi

| File | Thay đổi |
| --- | --- |
| `frontend/src/components/counter/ReturnList.jsx` | Reset state theo mã độc giả, tải API qua callback bất đồng bộ và khai báo đủ dependency |
| `frontend/src/context/ToastContext.jsx` | Giữ context và hook, chuyển provider sang module riêng |
| `frontend/src/context/ToastProvider.jsx` **(mới)** | Chứa component provider được tách ra, giữ thời gian/thông báo toast hiện có |
| `frontend/src/main.jsx` | Bỏ import thừa và dùng module provider mới |
| `frontend/src/pages/admin/BaoCaoThongKe/TyLeKhaiThac.jsx` | Tính dữ liệu đoạn biểu đồ trước khi tạo JSX |
| `frontend/src/pages/admin/BaoCaoThongKe/index.jsx` | Tách tải API, đổi bộ lọc và thao tác làm mới |
| `frontend/src/pages/admin/CauHinhHeThong/index.jsx` | Tách tải lần đầu với thao tác tải lại |
| `frontend/src/pages/admin/DashboardTongQuan/index.jsx` | Tách tải API với thao tác bắt đầu đồng bộ/làm mới |
| `frontend/src/pages/admin/PhieuMuonTra/Section5.jsx` | Reset trang theo bộ lọc; tách tải API và sự kiện làm mới/chuyển trang |
| `frontend/src/pages/admin/QuanLyDauSach/Section5.jsx` | Bỏ binding setter không dùng |
| `frontend/src/pages/admin/QuanLyDocGia/Section3.jsx` | Bỏ helper và binding setter không dùng |
| `frontend/src/pages/admin/QuanLyTheLoai/Section2.jsx` | Tách tải kệ sách ban đầu với thao tác tải lại |
| `frontend/src/pages/admin/QuanLyTheLoai/index.jsx` | Tách tải API với sự kiện đổi bộ lọc/làm mới |
| `frontend/src/pages/reader/ChiTietSach/index.jsx` | Quản lý vòng đời state theo ID sách và bỏ qua phản hồi cũ |
| `frontend/src/index.css` | Bỏ ba chỉ thị Tailwind không được xử lý tại build |
| `frontend/vite.config.js` | Tách chunk thư viện bằng cấu hình Rolldown |
| `AUDIT_REPORT.md` | Giữ bằng chứng trước sửa và bổ sung nguyên nhân/kết quả sau sửa |

Không sửa file dự án nào trong backend, package manifest, lockfile hoặc cấu hình ESLint. Các file build và helper/cache kiểm tra cục bộ nằm trong các thư mục được Git bỏ qua.

### 8.6. Phần còn lại

- **Chưa xác minh được hai bài kiểm tra tích hợp PostgreSQL** do thiếu cấu hình kết nối. Cần cung cấp môi trường PostgreSQL cục bộ hợp lệ rồi chạy lại hai lệnh tương ứng; không coi các assertion cấu hình này là lỗi nghiệp vụ đã tái hiện.
- **Build trong sandbox** vẫn cần môi trường cho phép ghi cấu hình Strapi và cache native an toàn; build bằng tài khoản Windows ngoài sandbox đã đạt. Không đưa đường dẫn hoặc quyền đặc thù sandbox vào mã dự án.
- Không còn lỗi ESLint hay bốn cảnh báo build frontend được ghi nhận ở lần rà soát ban đầu, theo các lần chạy cuối nêu trên.

## 9. Kiểm tra môi trường PostgreSQL và chuẩn bị test riêng

### 9.1. Môi trường và kết quả thực tế

Đã xác nhận nhánh hiện tại vẫn là **`fix-bugs`**, giữ các sửa đổi local từ đợt trước. Đã đọc `backend/config/database.ts`, `backend/.env.example`, cấu hình Strapi, `docs/MUON_SACH.md` và toàn bộ hai script kiểm tra.

Kiểm tra trên Windows, gồm cả ngoài sandbox, không tìm thấy dịch vụ PostgreSQL, bản cài trong registry/vị trí thông dụng hoặc chương trình `psql`/`pg_ctl`. Cổng `5432` tại `127.0.0.1` và `::1` từ chối kết nối. Trong Ubuntu WSL cũng không có `psql`, `pg_lsclusters`, `/usr/lib/postgresql` hoặc `/etc/postgresql`.

Đã chạy hai script với `DATABASE_CLIENT=postgres`, `DATABASE_HOST=127.0.0.1`, `DATABASE_PORT=5432`, schema `public`, `DATABASE_URL` rỗng và `NODE_ENV=test`. Kết quả:

| Lệnh / phép kiểm tra | Mã thoát | Trạng thái |
| --- | --- | --- |
| `node backend/scripts/check-circulation.cjs` | **1** | **Bị chặn**: `connect ECONNREFUSED 127.0.0.1:5432` |
| `node backend/scripts/check-reader-search.cjs` | **1** | **Bị chặn**: `connect ECONNREFUSED 127.0.0.1:5432` |
| Runner PowerShell với `-NonInteractive -SkipBuild` | **2** | **Bị chặn trước lời nhắc mật khẩu** vì PostgreSQL chưa lắng nghe |
| `node --test backend/scripts/integration-test-support.test.cjs` | **0** | **1 test đạt**, kiểm tra guard chặn database nhóm, host/port/user không khớp, URL kết nối, client/môi trường sai và chấp nhận hai loại database tạm |
| `node --check` cho helper và hai script tích hợp | **0** | Cú pháp JavaScript hợp lệ |
| Phân tích cú pháp `run-postgresql-checks.ps1` bằng PowerShell Parser | **0** | Không có lỗi cú pháp |
| Tạo đối tượng Strapi và đối chiếu cấu hình test, không gọi `app.load()` | **0** | Guard đọc đúng cấu hình backend đã biên dịch với tên database test; không mở HTTP hoặc kết nối database |
| Backend: `.\node_modules\.bin\tsc.cmd --noEmit` | **0** | Không có chẩn đoán TypeScript |

**Chưa tạo được database test thật và chưa khởi động backend để chạy nghiệp vụ**, vì kết nối PostgreSQL bị từ chối trước bước xác thực. Chưa xác định tài khoản/mật khẩu hay quyền `CREATEDB` có hợp lệ; không suy diễn đây là lỗi đăng nhập hoặc thiếu quyền. Hai bài tích hợp chưa được tính là đạt hoặc lỗi nghiệp vụ. Không ghi dữ liệu mẫu, không reset database và không sửa `backend/.env` của nhóm.

### 9.2. Luồng test đã chuẩn bị

Hai script vốn tự tạo database tạm mới, gán tên database đó vào môi trường rồi khởi động backend riêng trong cùng tiến trình. Không cần một backend khác chạy bằng cấu hình của nhóm. Tên database là `library_check_<timestamp>_<hex>` và `reader_search_<timestamp>_<hex>`; phần dọn dẹp chỉ áp dụng cho database do chính lượt chạy tạo thành công.

Đã thêm khả năng chọn file môi trường bằng `ENV_PATH` cho cả hai script, cùng guard đối chiếu cấu hình thực tế của Strapi **trước `app.load()` và trước mọi bootstrap/fixture**: môi trường `test`, client PostgreSQL, host loopback, host/port/user/password khớp biến test, URL kết nối rỗng, schema `public` và đúng tên database tạm của lượt chạy. Không thay đổi các assertion kiểm thử nghiệp vụ hiện có.

Runner mới `backend/scripts/run-postgresql-checks.ps1` thực hiện kiểm tra TCP, nhận mật khẩu qua `Read-Host -AsSecureString` tại máy, kiểm tra đăng nhập/quyền tạo database, build backend và chạy tuần tự cả hai script. Nó sinh secret ứng dụng riêng, dùng file dotenv tạm không chứa mật khẩu/secret, khôi phục biến môi trường và dọn file tạm khi kết thúc. Không ghi mật khẩu vào báo cáo, command line hoặc file cấu hình.

Luồng kết nối PostgreSQL thật, tạo database và khởi động backend sau preflight **chưa được xác minh trọn vẹn** trên máy này vì chưa có PostgreSQL dùng được. Các kiểm tra guard, cú pháp và cấu hình nêu trên không thay thế kết quả tích hợp đó.

### 9.3. File thay đổi trong đợt này và bước cần làm

- `backend/scripts/check-circulation.cjs`, `backend/scripts/check-reader-search.cjs`: hỗ trợ `ENV_PATH`, đối chiếu và log đích backend trước khi nạp ứng dụng.
- `backend/scripts/integration-test-support.cjs` **(mới)**: nạp môi trường, guard đích backend và preflight đăng nhập/quyền `CREATEDB`.
- `backend/scripts/integration-test-support.test.cjs` **(mới)**: kiểm tra guard bằng cấu hình giả, không dùng database.
- `backend/scripts/run-postgresql-checks.ps1` **(mới)**: runner Windows với nhập mật khẩu tại máy và cấu hình test trong tiến trình.
- `docs/KIEM_THU_POSTGRESQL_WINDOWS.md` **(mới)**, `docs/MUON_SACH.md`: hướng dẫn cài dịch vụ PostgreSQL, tạo tài khoản test riêng, nhập mật khẩu và chạy hai bài.
- `AUDIT_REPORT.md`: bổ sung bằng chứng đợt kiểm tra PostgreSQL và trạng thái bị chặn.

Bước còn cần trên Windows: cài **PostgreSQL Server + Command Line Tools**, kiểm tra dịch vụ/cổng, dùng `psql` tạo tài khoản test có `LOGIN CREATEDB` và đặt mật khẩu bằng `\password` trực tiếp tại máy. Sau đó chạy từ thư mục gốc:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\backend\scripts\run-postgresql-checks.ps1
```

Xem [hướng dẫn Windows chi tiết](docs/KIEM_THU_POSTGRESQL_WINDOWS.md). Mọi thay đổi vẫn local; chưa commit hoặc push.

## 10. Kết quả PostgreSQL cập nhật và chạy ứng dụng local

### 10.1. Kết quả kiểm thử đã chạy lại và xác minh

| Bài kiểm tra | Kết quả | Mã thoát | Database riêng của lần chạy |
| --- | --- | --- | --- |
| `backend/scripts/check-circulation.cjs` | **PASS**, hoàn tất **8 nhóm tích hợp** | **0** | `library_check_1797679240958_eb7fd7a3` |
| `backend/scripts/check-reader-search.cjs` | **PASS** | **0** | `reader_search_1797679249765_9f5460d8` |

Đã chạy lại bằng runner PostgreSQL sau khi người dùng nhập mật khẩu trực tiếp trong Terminal. **Kết quả ở bảng trên được xác nhận từ log của lần chạy thực tế**, với các dòng `PASS check-circulation.cjs (exit 0)` và `PASS check-reader-search.cjs (exit 0)`. Runner tổng kết mã thoát `0`; file stderr của kiểm thử rỗng. Hai database tạm đã được dọn theo các dòng `Removed disposable PostgreSQL database.` và `Removed disposable reader search database.`

Log được giữ tại `backend/.tmp/local-dev/20261219_181852_12d0b136/checks.stdout.log` và `checks.stderr.log`. Các dòng `[test target]` xác nhận cả hai backend kiểm thử dùng `NODE_ENV=test`, PostgreSQL `127.0.0.1:5432`, schema `public` và đúng database tạm trong bảng. Các lỗi `ECONNREFUSED` trong mục 9 chỉ còn là lịch sử.

Đã kiểm tra lại máy và xác nhận dịch vụ **`postgresql-x64-19` đang Running**, cổng PostgreSQL `127.0.0.1:5432` mở. Hai cổng `1337`/`5173` đã có phiên audit khác, trong đó backend dùng database MySQL `library_audit_20261219` ở cổng `13306`; không dừng hoặc thay đổi phiên đó.

### 10.2. Môi trường phát triển riêng

Đã tạo database PostgreSQL phát triển **`library_dev_local_20261219_181852_12d0b136`**, tách khỏi database nhóm, database audit và hai loại database kiểm thử tạm. Dữ liệu mẫu của bootstrap chỉ được nạp vào database phát triển mới này. Database phát triển được giữ lại để ứng dụng tiếp tục chạy; không reset/xóa database hiện có của nhóm.

Mật khẩu PostgreSQL đã được người dùng nhập tại Terminal qua `Read-Host -AsSecureString`, không gửi qua chat hoặc ghi xuống file. Các secret ứng dụng của phiên được sinh riêng và truyền bằng môi trường tiến trình. Không sửa `backend/.env` hoặc các secret của nhóm.

Đã dùng `backend/scripts/start-local-dev.ps1` và `backend/scripts/local-development.cjs` để xác nhận đăng nhập/quyền `CREATEDB`, build backend thành công, chạy hai bài kiểm tra, tạo database phát triển và khởi động hai tiến trình. Trước khi khởi động đã đối chiếu cấu hình backend; sau khi khởi động đã kiểm tra kết nối PostgreSQL của tiến trình bằng database riêng và nhãn `PGAPPNAME` của phiên. Log startup xác nhận `Environment=development`, `Database=postgres` và đúng tên database phát triển.

### 10.3. Địa chỉ và kiểm tra ứng dụng đang chạy

| Thành phần | Địa chỉ | Tiến trình |
| --- | --- | --- |
| Frontend, trang đăng nhập | <http://127.0.0.1:5174/#/login> | PID **27296**, Vite dev server |
| Backend | <http://127.0.0.1:1338> | PID **25588**, lệnh `start` của Strapi từ bản build |
| Quản trị Strapi | <http://127.0.0.1:1338/admin> | Cùng backend riêng |

Frontend được khởi chạy với `VITE_API_URL=http://127.0.0.1:1338`; đã kiểm tra module Vite trả về đúng địa chỉ backend này. Các kiểm tra HTTP cuối đều đạt:

| Phép kiểm tra | Kết quả |
| --- | --- |
| `GET http://127.0.0.1:5174/` | **200**, tiêu đề `Thư viện HaUI \| Đại học Công nghiệp Hà Nội` |
| `GET http://127.0.0.1:5174/src/lib/api.js` | **200**, cấu hình API trỏ đến backend `1338` |
| `GET http://127.0.0.1:1338/_health` | **204** |
| `GET http://127.0.0.1:1338/admin/init` | **200** |
| CORS preflight từ frontend `5174` tới `/api/auth/local` | **204**, origin `http://127.0.0.1:5174`, credentials `true` |

Trạng thái phiên là **`ready`** tại `backend/.tmp/local-dev-current.json`; log backend/frontend nằm cùng thư mục phiên với log kiểm thử. Các tiến trình tiếp tục chạy nền. Backend dùng bản đã build, không tự biên dịch lại khi sửa mã nguồn; frontend dùng Vite dev server.

Hướng dẫn khởi chạy và tài khoản mẫu có trong [CHAY_LOCAL.md](docs/CHAY_LOCAL.md). Tất cả thay đổi vẫn ở máy local trên nhánh `fix-bugs`; chưa commit hoặc push.

## 11. Triển khai và kiểm thử Hộ chiếu đọc sách

### 11.1. Phạm vi đã hoàn tất

Đã kiểm tra nhánh **`fix-bugs`** và toàn bộ trạng thái chưa commit trước khi sửa. Các thay đổi từ các đợt trước được giữ nguyên; bản chụp diff trước module và các helper khởi chạy có sẵn được lưu trong `backend/.tmp/reading-passport-before.patch` và `backend/.tmp/reading-passport-baseline/`. Không reset/stash, commit hoặc push.

- **Sách đang mượn:** mỗi cuốn có **Ghi lại một điều**. Độc giả lưu ghi chú văn bản và số trang tùy chọn, mở lại/tải lại trang để xem hoặc chỉnh sửa. Dữ liệu được lưu vào PostgreSQL qua Strapi.
- **Lịch sử mượn:** dòng đã có ngày trả thực tế có **Mở con dấu**, hiển thị tên sách, ngày mượn, ngày trả thực tế và ghi chú/số trang nếu có. Con dấu được dựng từ dữ liệu trả hiện có, gồm bản ghi cũ và ngày trong biên nhận; không tạo một sự kiện con dấu bắt buộc cho dữ liệu cũ. Một phiếu mới trả một cuốn chỉ hiển thị con dấu cho chính cuốn đó.
- **Mượn lại:** tìm ghi chú trước theo Patron và đầu sách, không theo bản sao. **Xem ghi chú lần trước** hiển thị nội dung và ngày cập nhật cũ. Nội dung lượt mới được lưu riêng trên dòng sách mới; không ghi đè ghi chú cũ hoặc lấy ghi chú của người khác cùng đầu sách.
- **Quyền riêng tư:** API xác định Patron từ phiên đăng nhập, kiểm tra sở hữu ở mỗi lần đọc/sửa, kèm policy và quyền role độc giả hiện có. Các thuộc tính ghi chú được đánh dấu private trong schema, chỉ xuất trong DTO của endpoint hộ chiếu riêng; không thêm vào danh sách dùng chung của thủ thư, bản in, dashboard hoặc báo cáo.
- **Lưu lặp:** ghi chú nằm trực tiếp trên một dòng `loan-item` với ba trường `readingNote`, `readingPage`, `readingNoteUpdatedAt`. Lưu đồng thời hoặc lưu lại cập nhật cùng dòng, dùng thứ tự khóa Patron rồi loan-item như luồng lưu thông hiện có; không tạo ghi chú trùng.

Hai endpoint cá nhân mới là `GET`/`PUT /api/loan-items/me/:documentId/reading-passport`. Body cập nhật chỉ nhận `note` và `page`; không nhận chủ sở hữu hoặc quan hệ khác do client cung cấp. Ghi chú tối đa 4000 ký tự, giữ văn bản nhiều dòng; page là số nguyên dương hoặc null. Ghi chú trống và page null xóa phần nội dung đã lưu mà không xóa lượt mượn.

### 11.2. Kết quả kiểm tra thực tế

| Lệnh / phép kiểm tra | Kết quả | Mã thoát |
| --- | --- | --- |
| Frontend: `npm.cmd run lint` | **PASS — 0 lỗi, 0 cảnh báo**, giữ các rule đang bật | **0** |
| Frontend: `npm.cmd run build` | **PASS — 122 module**, không có cảnh báo build | **0** |
| Backend: `npm.cmd run build` ngoài sandbox | **PASS**, biên dịch TS và admin panel hoàn tất | **0** |
| Backend: `.\node_modules\.bin\tsc.cmd --noEmit` | **PASS**, không có chẩn đoán | **0** |
| `node --test backend/scripts/integration-test-support.test.cjs` | **PASS — 1 test**, gồm kiểm tra prefix database Hộ chiếu và từ chối cấu hình không an toàn | **0** |
| `node backend/scripts/check-circulation.cjs` | **PASS — 8 nhóm hồi quy mượn–trả** | **0** |
| `node backend/scripts/check-reader-search.cjs` | **PASS — tìm kiếm/tra cứu HTTP hiện có** | **0** |
| `node backend/scripts/check-reading-passport.cjs` | **PASS — 13 nhóm Hộ chiếu, gồm 4 nhóm qua Chrome headless/API thật** | **0** |

Các file CJS mới và các script PowerShell sửa trong đợt này đã được kiểm tra cú pháp; `git diff --check` không có lỗi. Frontend build có chunk ứng dụng **406,83 kB**, chunk vendor **258,08 kB**, không tăng ngưỡng cảnh báo.

Ba bài tích hợp dùng database test mới hoàn toàn và đã dọn sau khi kết thúc:

| Bài | Database test |
| --- | --- |
| Mượn–trả | `library_check_1797694374623_6aa2aeed` |
| Tìm kiếm | `reader_search_1797694382430_c5188f51` |
| Hộ chiếu | `reading_passport_1797694388960_6eae28a0` |

Đã xác nhận log `[test target]` của từng bài là `NODE_ENV=test`, PostgreSQL `127.0.0.1:5432`, schema `public` và đúng database ở bảng. Cả ba có dòng `PASS ... (exit 0)`; runner tổng kết `checksExitCode=0`, file stderr của đợt này rỗng.

Chi tiết **13 nhóm Hộ chiếu**:

1. Lưu ghi chú/trang rồi gọi GET lại, đối chiếu nội dung thật trong PostgreSQL trên đúng dòng sách.
2. Chỉnh sửa, lưu lặp và lưu đồng thời vẫn giữ một dòng, không sinh ghi chú trùng.
3. Trang tùy chọn, xóa nội dung, kiểm tra giới hạn đầu vào và từ chối giả mạo chủ sở hữu.
4. Chặn khách, độc giả khác, tài khoản chưa liên kết và thủ thư khi truy cập ghi chú.
5. Lượt trả cũ không có các trường mới và lượt chỉ có ngày trả ở biên nhận vẫn mở được con dấu, không ghi lại sự kiện/đổi bản ghi cũ.
6. Phiếu có hai cuốn, trả một cuốn: chỉ cuốn đó có con dấu, phiếu vẫn đang mượn.
7. **Trình duyệt:** cùng tình huống trả một phần, chỉ dòng đã trả có nút/con dấu.
8. Hai độc giả mượn cùng đầu sách có ghi chú độc lập; không đọc/ghi chéo được.
9. Mượn lại bản sao khác vẫn tìm được ghi chú trước theo độc giả/đầu sách; ghi chú lượt mới tách biệt; sửa ghi chú cũ không khiến lượt mới trở thành quá khứ của lượt cũ.
10. Kiểm tra danh sách quầy, danh sách phiếu, bản in, lịch sử ca, dashboard, báo cáo và danh sách cá nhân: không xuất trường/nội dung ghi chú riêng.
11. **Trình duyệt:** sửa/lưu, đóng/mở lại và tải lại toàn trang vẫn có đúng ghi chú và số trang.
12. **Trình duyệt:** thấy ngày ghi chú trước, mở con dấu của bản ghi cũ; dòng đang mượn không có con dấu.
13. **Trình duyệt:** đổi sang độc giả thứ hai chỉ thấy ghi chú người đó; yêu cầu đến dòng của độc giả thứ nhất bị 404.

Trình duyệt chạy trên bản frontend đã build, gọi backend Strapi thật của database test. Helper chỉ chuyển URL API sang backend test, **không giả lập response**. Hai độc giả và hai bản sao cùng một đầu sách được tạo trong database test; không đưa fixture vào database phát triển.

Bằng chứng lưu tại `backend/.tmp/local-dev/20261219_223248_03d7e5a8/`:

- `checks-1.stdout.log`, `checks-1.stderr.log`: toàn bộ ba bài kiểm tra.
- `reading-passport-results.json`: kết quả và tên 13 nhóm Hộ chiếu, `passed=true`, `exitCode=0`.
- `development-baseline.json`, `database-verification.stdout.log`: đối chiếu dữ liệu phát triển trước/sau cập nhật.

### 11.3. Giữ dữ liệu phát triển và triển khai để demo

Đã dùng chế độ **`-ReuseExisting`** để cập nhật backend trên **chính database** `library_dev_local_20261219_181852_12d0b136`, không tạo database phát triển thay thế và không reset dữ liệu. Chỉ khởi động lại tiến trình backend thuộc phiên local sau khi toàn bộ test đạt; các tiến trình audit khác không bị dừng. Schema Strapi bổ sung các trường ghi chú nullable và quyền API mới.

Trước khi khởi động lại đã chụp số bản ghi/ID lớn nhất và đối chiếu sau đó; kết quả `rowCountsUnchanged=true`:

| Bảng | Số bản ghi trước/sau | ID lớn nhất trước/sau |
| --- | ---: | ---: |
| `books` | 15 / 15 | 15 / 15 |
| `copies` | 5 / 5 | 5 / 5 |
| `patrons` | 5 / 5 | 5 / 5 |
| `loans` | 5 / 5 | 5 / 5 |
| `loan_items` | 6 / 6 | 6 / 6 |
| `return_receipts` | 3 / 3 | 3 / 3 |

Đã xác nhận kết nối backend vào đúng database với nhãn phiên `PGAPPNAME`, cùng trạng thái **`ready`** trong `backend/.tmp/local-dev-current.json`. Backend hiện PID **2028**, frontend PID **28816**. Kiểm tra cuối: frontend **200**, module React mới **200**, frontend trỏ đúng API `1338`, backend `/_health` **204** và endpoint hộ chiếu khi chưa đăng nhập **403**.

Địa chỉ demo:

- Đăng nhập: <http://127.0.0.1:5174/#/login>.
- **Sách đang mượn:** <http://127.0.0.1:5174/#/sach-dang-muon> → **Ghi lại một điều** hoặc **Xem ghi chú lần trước** nếu đã có ghi chú ở lượt trước.
- **Lịch sử mượn:** <http://127.0.0.1:5174/#/lich-su-muon> → **Mở con dấu** ở cuốn đã trả.

Đăng nhập lại ở chế độ **Sinh viên / Độc giả** sau khi backend khởi động lại. Hướng dẫn các bước demo trả từng cuốn và mượn lại bản sao khác có trong [HO_CHIEU_DOC_SACH.md](docs/HO_CHIEU_DOC_SACH.md). **Không còn phần bị chặn trong các kiểm tra đã nêu.**

### 11.4. File sửa/thêm cho module

| File | Nội dung |
| --- | --- |
| `backend/src/api/loan-item/content-types/loan-item/schema.json` | Ba thuộc tính ghi chú riêng tư gắn với dòng sách |
| `backend/src/utils/reading-passport.ts` **(mới)** | Kiểm tra sở hữu, đọc/lưu, khóa ghi, ghi chú trước, dựng con dấu |
| `backend/src/policies/is-library-reader.ts` **(mới)** | Policy cho hai role độc giả hiện có |
| `backend/src/api/loan-item/controllers/loan-item.ts` | Hai action API cá nhân |
| `backend/src/api/loan-item/routes/01-custom-loan-item.ts` | Route GET/PUT có xác thực và policy |
| `backend/src/api/loan-item/services/loan-item.ts` | Dùng hồ sơ từ phiên đăng nhập; hỗ trợ ngày trả cũ từ biên nhận |
| `backend/src/utils/book-management.ts` | Cấp hai quyền mới cho độc giả qua bootstrap hiện có |
| `frontend/src/lib/reading-passport.js` **(mới)** | Gọi API hộ chiếu qua helper hiện có |
| `frontend/src/components/reader/ReadingPassport.jsx` **(mới)** | Hộp thoại ghi chú, ghi chú trước, thẻ con dấu và xử lý tải/lưu/lỗi |
| `frontend/src/pages/reader/SachDangMuon/DanhMucAnPham.jsx` | Nút ghi chú/lượt trước theo từng cuốn |
| `frontend/src/pages/reader/LichSuMuon/Section4.jsx` | Nút mở con dấu chỉ trên dòng đã trả |
| `backend/scripts/check-reading-passport.cjs` **(mới)** | Kiểm thử PostgreSQL bằng hai độc giả/hai bản sao |
| `backend/scripts/reading-passport-browser.cjs` **(mới)** | Kiểm thử Chrome với API/DB thật |
| `backend/scripts/integration-test-support.cjs` | Cho phép prefix database test của module |
| `backend/scripts/integration-test-support.test.cjs` | Bổ sung kiểm tra prefix mới |
| `backend/scripts/run-postgresql-checks.ps1` | Chạy thêm bài hộ chiếu; chuẩn bị frontend build cho browser test |
| `backend/scripts/local-development.cjs` | Xác nhận owner, dùng lại database riêng và đối chiếu số bản ghi |
| `backend/scripts/start-local-dev.ps1` | Chế độ giữ database, kiểm tra PID và chỉ khởi động lại đúng backend sau test |
| `docs/HO_CHIEU_DOC_SACH.md` **(mới)** | Hướng dẫn module, API, kiểm thử và demo |
| `docs/CHAY_LOCAL.md` | Cách cập nhật ứng dụng trên database hiện có |
| `docs/KIEM_THU_POSTGRESQL_WINDOWS.md` | Runner hiện chạy ba bài, gồm Chrome/API thật |
| `docs/MUON_SACH.md` | Liên kết module và bài kiểm tra mới |
| `AUDIT_REPORT.md` | Kết quả thực tế, bằng chứng và danh sách file đợt này |

Không commit hoặc push; các thay đổi chưa commit có từ trước vẫn được giữ trên máy.
