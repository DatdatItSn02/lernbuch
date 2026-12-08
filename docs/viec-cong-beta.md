# Cổng beta (việc cuối của G3): đo, rà soát, mở beta (danh sách việc)

Viết 04/12/2026. Nhánh `work/cong-beta` (đã có, tách từ `main` ở `1a53042`). Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm hết việc: quyết định đã chốt, ngưỡng đạt, thứ tự đợt. Được tra web **chỉ** cho hai việc: số phiên bản mới nhất của các action và công cụ bên ngoài (mục 1.2), và cách đọc một cảnh báo ZAP lạ.

**Xong việc này thì có gì:**

- **Bốn phép đo trên web thật**, chạy lại được bằng một workflow: Lighthouse trên điện thoại, quét bảo mật, đo tải, khôi phục bản sao lưu ra máy khác.
- **Web kín hơn:** các đầu bảo mật (CSP, HSTS…), CI kiểm lỗ hổng của gói PHP và npm, dò khoá lộ trong lịch sử git.
- **Sẵn cho người học thật:** trang chủ thật thay trang "đang xây dựng", trần số tài khoản beta, nhãn Beta và lối Góp ý, sao lưu database mỗi ngày, giám sát từ ngoài 15 phút một lần.
- **Tự kiểm G3 và báo cáo G3** chấm từng mục như báo cáo G2.
- **Mở beta:** dọn dữ liệu của tài khoản khách, người dùng bật đăng nhập, mời người học.

**Không làm:** gói, bảng giá, thanh toán (G4); mã mời; mở AI cho mọi người (vẫn theo danh sách thử); đổi gói hay đổi nhà cung cấp máy chủ, tên miền riêng (người dùng quyết định sau khi có số đo); sao lưu ra ngoài alwaysdata (G4); sửa nội dung bài học; quét chủ động (active scan) vào web thật; công cụ đo cần tài khoản ngoài; gói PHP mới; tự đưa lên `main`; tự bật đăng nhập.

## 0. Tình trạng lúc soạn

- `main` ở `1a53042` (tuần 9, deploy 04/12). Web thật **đang ở chế độ xem thử** (`he_thong.dang_nhap` tắt): ai vào cũng dùng tài khoản khách `khach-xem-thu@lernbuch.invalid`. Web thật không có tài khoản thử, nên **mọi phép đo màn hình app chạy trước khi bật đăng nhập** (đợt 2), và bật đăng nhập là bước cuối (đợt 4).
- **Repo công khai:** log Actions và nhánh `ci-results` ai cũng đọc được. Không in dữ liệu người học, không in thông điệp lỗi của web thật, không `upload-artifact` thứ gì lấy từ web thật.
- Máy chủ gói Free: 0,25 vCPU, 256 MB RAM, 1 GB chung cho file, thư, database. Lần deploy 03/12: thư mục nhà 560 MB, database 49,5 MB (khoảng 61% của 1 GB); mỗi bản release 120 MB, đang giữ 3 bản cùng bản tốt gần nhất; `shared` 166 MB; 7 bản sao lưu 26 MB.
- Giới hạn API: 120 yêu cầu mỗi phút cho mỗi tài khoản; khách xem thử tính theo IP (`AppServiceProvider` dòng 42, `API_MOI_PHUT`). Trang (`/`, `/app/...`) không bị giới hạn.
- Sao lưu chỉ chạy lúc deploy có migration. Chưa có: lịch sao lưu hằng ngày, đầu bảo mật, `composer audit`, `npm audit`, dò khoá lộ, trang chủ thật (`welcome.blade.php` còn chữ "Trang đang được xây dựng"), trần số tài khoản, giám sát từ ngoài.
- Cái đã có, dùng lại:

| Việc | Ở đâu |
| --- | --- |
| Sao lưu, nạp bản sao lưu | `app:sao-luu` (`--ra=<file.sql.gz>` ghi ra file riêng, không tính vào 7 bản), `app:nap-sao-luu` (từ chối database thật) |
| Chạy lệnh trên alwaysdata qua SSH, đếm bảng trước và sau | `deploy/remote-dien-tap.sh`, `.github/workflows/dien-tap.yml`; workflow chạy lệnh trên web thật: mẫu `dich-may.yml` |
| Ghi kết quả ra `ci-results` | `.github/scripts/report.sh <tên-job> <trạng-thái> <log>`; dòng bắt đầu bằng `✔`, `✘`, `KẾT QUẢ` được giữ |
| Dựng app trong runner (MariaDB, seed, `php artisan serve`) | job `web` của `ci.yml`, `.github/scripts/web-checks.sh`, `playwright.config.ts` dòng 40 |
| Bật, tắt đăng nhập | `App\Support\QuanTri\DangNhapWebsite`, trang `TrangDangNhapWebsite` (chỉ quản trị cao nhất) |
| Tài khoản khách | `App\Http\Middleware\KhachXemThu` (`EMAIL`, `khach()`, `la()`) |
| Bảng dữ liệu của một người học | `XoaTaiKhoan::BANG_XOA`, `BANG_GIU` |
| Nhịp lịch mỗi phút | `App\Jobs\GhiNhip` (khoá cache `nhip:YmdHi`); deploy đòi 9/10 phút |
| Đo việc học (D1, D7) | `DoViecHoc`, lệnh `app:do-viec-hoc --json` |
| Sổ lỗi | `app:so-loi {--thu}` |
| Chấm tự kiểm, báo cáo | `tools/tu-kiem/tu_kiem_g2.py` và test của nó, `docs/bao-cao-g2.md`, `docs/tu-kiem-g2-tay.json` |
| Bộ dò Impeccable trên DOM của lần `[anh]` | `tools/tu-kiem/chay_impeccable.py` |
| Bài đo hiệu năng trong CI | `tests/Feature/HieuNangHocTest.php`, `HieuNangAiTest.php`, `DungLuongTest.php` |

## 1. Quyết định đã chốt

### 1.1 File mới, file sửa

| File | Việc |
| --- | --- |
| `.github/workflows/cong-beta.yml`, `giam-sat.yml` | mới (1.2, 1.8) |
| `tools/cong-beta/do_tai.mjs`, `lighthouse.mjs`, `kiem_ngoai.py`, `cham_zap.py`, cùng test | mới (1.3 đến 1.5) |
| `app/Http/Middleware/DauBaoMat.php`, `bootstrap/app.php`; `.zap/rules.tsv` | mới, sửa (1.4) |
| `.github/scripts/php-checks.sh`, `web-checks.sh` | thêm bước audit (1.4) |
| `routes/console.php`, `deploy/remote-deploy.sh`, `deploy/test_remote.py` | sao lưu hằng ngày, giữ 2 bản release (1.7) |
| `routes/web.php` hoặc `bootstrap/app.php` | đường `/up/nhip` (1.8) |
| `resources/views/welcome.blade.php`, `lang/en.json`, `public/robots.txt` | trang chủ (1.9) |
| `app/Support/TaiKhoan/TranDangKy.php`, chỗ tạo tài khoản bằng email và bằng Google, `TrangDangNhapWebsite` và view của nó | trần đăng ký (1.9) |
| `app/Console/Commands/DonKhach.php` | `app:don-khach {--thu}` (1.9) |
| `components/Shell.tsx`, `i18n/vi.ts`, `en.ts` | nhãn Beta, lối Góp ý (1.9) |
| `app/Console/Commands/SoLoi.php` | `--thu` in thêm số lỗi đang mở theo nguồn và lớp (1.10) |
| `tools/tu-kiem/tu_kiem_g3.py`, `test_tu_kiem_g3.py`, `docs/tu-kiem-g3-tay.json`, `docs/tu-kiem-g3.json`, `docs/impeccable-g3.json`, `docs/bao-cao-g3.md` | mới (1.11) |
| `docs/huong-dan-alwaysdata.md` (mục "Khôi phục khi mất dữ liệu", "Giám sát"), `huong-dan-lam-viec.md`, `lo-trinh-g3.md`, `viec-cua-nguoi-dung.md`, `README.md` | sửa |

### 1.2 Workflow `cong-beta.yml`

- Chỉ `workflow_dispatch`, ô `viec`: `lighthouse`, `zap`, `tai`, `khoi-phuc`, `kiem-ngoai`, `don-khach`, `do-viec-hoc`. Ô `dich` mặc định `https://lernbuch.alwaysdata.net`. Mỗi việc một job có `if`, ghi kết quả bằng `report.sh` (tên `cong-beta-<việc>`), số đo gọn dạng JSON ở `ci-results:cong-beta/<việc>.json`.
- Job đụng web thật qua SSH (`khoi-phuc`, `don-khach`, `do-viec-hoc`, và phần đếm Sổ lỗi của `tai`) dùng secret `ALWAYSDATA_SSH_KEY` như `dien-tap.yml`. `don-khach` có thêm ô `ghi` (mặc định `khong`): không tích thì chạy `--thu`.
- Ghim phiên bản mọi action và công cụ ngoài bằng số cụ thể (tra web một lần): `zaproxy/action-baseline`, `zaproxy/action-full-scan`, `lighthouse` (npm, chạy bằng `npx --yes lighthouse@<số>` trong workflow, không thêm vào `package.json`), `gitleaks` (ảnh docker chính thức).
- Lệnh chạy: `gh workflow run cong-beta.yml --ref work/cong-beta -f viec=<việc>`; đọc: `git show origin/ci-results:latest-cong-beta-cong-beta-<việc>.txt` (xem tên thật `report.sh` ghi ra).

### 1.3 Lighthouse (điện thoại)

- `tools/cong-beta/lighthouse.mjs`: với mỗi trang chạy 3 lần cấu hình mặc định của Lighthouse (điện thoại, mạng mô phỏng), lấy **trung vị** từng điểm. In mỗi trang một dòng `✔/✘ <trang>: P 93 · A 100 · B 96 · LCP 2,1 s · TBT 120 ms · CLS 0,01 · máy chủ 310 ms`.
- Trang đo lúc đang xem thử: `/`, `/dieu-khoan`, `/app/hom-nay`, `/app/chu-de`, `/app/chu-de/<slug>`, `/app/tu/<id>`, `/app/ngu-phap`, `/app/ngu-phap/<slug>`, `/app/hoc`, `/app/cai-dat`. Slug và id lấy từ API của web thật lúc chạy (chủ đề đầu, thẻ đầu, bài đầu). Sau khi bật đăng nhập (đợt 4) đo lại riêng `/`, `/dang-nhap`, `/dang-ky`.
- **Đạt:** mọi trang Performance từ 90, Accessibility từ 95, Best Practices từ 90.
- Chưa đạt Performance thì xếp nguyên nhân theo số của chính Lighthouse:
  - **Do máy chủ** (mục `server-response-time` trên 600 ms ở cả ba lần): chạy lại một lần vào giờ khác. Vẫn vậy thì ghi "chưa đạt vì máy chủ" kèm số; đây là bằng chứng cho quyết định gói máy chủ (việc 17 của người dùng). Không sửa code để che.
  - **Do app:** sửa theo thứ tự rẻ trước: đầu cache dài cho `/build/assets/*` và font, nén, `preload` font chính, tách gói (gói chính hiện khoảng 535 KB), ảnh có kích thước. Tối đa hai vòng sửa. Không đổi thiết kế, không bỏ chức năng.
- Test: hàm trung vị và hàm chấm có test Vitest (môi trường node), dùng báo cáo Lighthouse mẫu rút gọn.

### 1.4 Bảo mật

**a) Đầu bảo mật** (`DauBaoMat`, gắn cho mọi phản hồi web và API):

- Mọi trang: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Cross-Origin-Opener-Policy: same-origin`, `Permissions-Policy: camera=(), geolocation=(), payment=(), microphone=(self)` (micro cho chấm phát âm). `Strict-Transport-Security: max-age=31536000` chỉ khi yêu cầu là HTTPS, không `includeSubDomains` (tên miền thuộc alwaysdata).
- CSP cho mọi trang **trừ `/admin`**: `default-src 'self'; script-src 'self' 'nonce-…'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`. Script viết thẳng trong Blade nhận nonce (`Vite::useCspNonce()`); đừng thêm `'unsafe-inline'` cho script. Thiếu nguồn nào thì thêm đúng nguồn đó và ghi lý do ở mục 5.
- `/admin` (Filament, Livewire cần script viết thẳng và `eval`): chỉ `frame-ancestors 'none'; base-uri 'self'; object-src 'none'`. Ghi lý do trong code.
- Test Pest: từng nhóm trang có đúng đầu; `/admin` không có `script-src`; HSTS vắng khi HTTP. Playwright `tests/e2e/bao-mat.spec.ts`: mở 10 màn chính ở hai cỡ, không có thông báo console nào chứa "Content Security Policy"; micro và audio vẫn chạy (các spec đang có phải đạt nguyên).

**b) Lỗ hổng của gói:** thêm bước `composer audit --locked` (bỏ qua cảnh báo gói bị bỏ rơi) vào `php-checks.sh` và `npm audit --omit=dev --audit-level=high` vào `web-checks.sh`. Có cảnh báo chưa có bản vá: ghi vào `config.audit.ignore` của `composer.json` kèm lý do và ngày (đi qua workflow `deps`), hoặc ghi ở mục 5 với npm. Đạt: 0 cảnh báo mức cao chưa có lý do.

**c) Khoá lộ:** job `zap` chạy thêm `gitleaks detect` trên **toàn bộ lịch sử**, có `--redact`. Có phát hiện thật thì **dừng, báo người dùng ngay**: tên loại khoá, file, commit; không in giá trị; không tự viết lại lịch sử. Khoá đã lộ phải được người dùng đổi mới, sửa lịch sử không cứu được.

**d) ZAP:**

- Quét thụ động (`action-baseline`, spider tối đa 2 phút, có ajax spider) vào **web thật**.
- Quét chủ động (`action-full-scan`, giới hạn 20 phút) **chỉ** vào app dựng trong runner (`XEM_THU=true`, dữ liệu `NoiDungThuSeeder`). Không bao giờ quét chủ động web thật.
- Cả hai: `allow_issue_writing: false`, `fail_action: false`; `tools/cong-beta/cham_zap.py` đọc báo cáo JSON và chấm. **Đạt:** 0 cảnh báo High; 0 cảnh báo Medium ngoài các dòng trong `.zap/rules.tsv`, mỗi dòng có lý do cụ thể (vd `style-src 'unsafe-inline'` vì Tailwind và React đặt style trực tiếp). Low và Informational liệt kê trong báo cáo G3, không chặn.
- Cảnh báo thật thì sửa trong code, không thêm vào file bỏ qua.

**e) Kiểm từ ngoài** (`tools/cong-beta/kiem_ngoai.py`, thư viện chuẩn của Python, có `test_kiem_ngoai.py` với phản hồi giả):

- HTTP chuyển sang HTTPS; có đủ đầu ở (a); không có `X-Powered-By`; cookie phiên có `Secure`, `HttpOnly`, `SameSite`.
- 403 hoặc 404 cho `/.env`, `/.git/config`, `/composer.json`, `/storage/logs/laravel.log`, `/vendor/autoload.php`, `/database/sql/schema.sql`.
- `/admin` chưa đăng nhập thì về trang đăng nhập của quản trị; `/up` 200; `/up/nhip` đạt; chứng chỉ TLS còn hơn 21 ngày; `robots.txt` đúng (1.9).
- Khi đăng nhập đã bật: `GET /api/v1/toi` không cookie trả 401; `/app/hom-nay` về `/dang-nhap`.
- `--nhanh` chỉ kiểm `/up`, `/up/nhip`, trang chủ có chữ "Bản ", TLS (dùng cho giám sát, 1.8).

### 1.5 Đo tải

- Công cụ tự viết `tools/cong-beta/do_tai.mjs` (Node, không gói ngoài), không dùng k6: môi trường của Claude không tải được file chạy nên không thử được tại chỗ; viết bằng Node thì có test.
- **Mức cần chịu:** beta 200 người, ước 40 người học mỗi ngày, cao điểm 10 người cùng lúc, tức khoảng 3 yêu cầu qua PHP mỗi giây.
- **Vướng giới hạn 120 yêu cầu API mỗi phút cho một IP:** từ một máy đo, API chạy tối đa 1,6 yêu cầu mỗi giây (96 mỗi phút). Phần còn lại là trang (cũng qua PHP, không bị giới hạn). Không nới giới hạn, không thêm lối tắt nào vào code để đo.
- **Ba bậc, yêu cầu đến đều** (không chờ phản hồi trước mới gửi tiếp): bậc 1 là 3 yêu cầu mỗi giây trong 3 phút; bậc 2 là 6 mỗi giây trong 3 phút; bậc 3 là 10 mỗi giây trong 2 phút. Một bậc có tỉ lệ lỗi trên 5% trong 30 giây thì dừng bậc đó và các bậc sau. Tổng dưới 10 phút, khoảng 3.000 yêu cầu.
- **Trộn:** 40% khung app (`/app/hom-nay`), 15% trang chủ, còn lại là API đọc (`hom-nay`, `chu-de?bo=vocab`, `chu-de/<slug>`, `the/<id>`, `ngu-phap`, `ngu-phap/<slug>`, `so-tay`) trong mức 1,5 mỗi giây; cứ 10 giây một lần lập phiên (`POST hoc/phien`) và gửi 5 lượt chấm (`POST hoc/luot-cham`) bằng tài khoản khách (lấy cookie và `X-XSRF-TOKEN` từ `/app`). Mọi máy ảo ghi vào cùng một tài khoản khách nên số đo ghi **xấu hơn thực tế**; ghi rõ điều này trong báo cáo.
- **In ra:** theo từng bậc và từng nhóm (trang, API đọc, API ghi): số yêu cầu, p50, p95, p99, tỉ lệ lỗi, số 429.
- **Đạt:** bậc 1 và bậc 2 có p95 của trang dưới 1.000 ms, p95 của API dưới 800 ms, lỗi dưới 1%, không có 429. Bậc 3 chỉ ghi nhận (điểm gãy). Sau khi đo: `/up` 200, nhịp lịch không hụt quá 1 phút trong lúc đo, số lỗi `server` đang mở trong Sổ lỗi không tăng (đếm trước và sau qua SSH).
- Chỉ chạy khi người dùng đã đồng ý (việc 15). Chạy xong thì chạy `don-khach` (1.9).
- Chưa đạt ở bậc 1: không tối ưu vội. Ghi số, đây là bằng chứng cho việc 17 (gói máy chủ). Chưa đạt chỉ ở bậc 2: tìm đường chậm nhất (theo nhóm), sửa nếu là truy vấn thiếu chỉ mục hay việc tính lặp; còn lại ghi nhận.
- Test (Vitest, môi trường node, máy chủ HTTP giả tại chỗ): phân vị đúng, lịch đến đều đúng số yêu cầu, dừng sớm khi lỗi, đếm 429 riêng, không vượt mức API.

### 1.6 Khôi phục bản sao lưu ra máy khác

Job `khoi-phuc`. **Cần người dùng đồng ý (việc 16)** vì bản sao lưu có dữ liệu người học và sẽ nằm vài phút trên máy chạy của GitHub.

1. Qua SSH: `app:sao-luu --ra=<incoming>/khoi-phuc-<run>.sql.gz`, và file đếm số dòng từng bảng (dùng lại cách đếm của `remote-dien-tap.sh`). Tải hai file về runner rồi xoá ngay trên máy chủ (có `trap`).
2. Runner có MariaDB 11.4 trống: nạp bản sao lưu; checkout đúng commit web thật đang chạy (đọc chữ "Bản …" ở trang chủ); `composer install --no-dev`; `.env` tối thiểu trỏ vào database vừa nạp.
3. **Đạt khi:** `migrate:status` không còn migration chờ; số dòng mọi bảng khớp file đếm; `php artisan serve` rồi `/up` trả 200 và `/api/v1/chu-de?bo=vocab` (với `XEM_THU=true`) trả đúng số chủ đề.
4. Ghi: cỡ file, thời gian sao lưu, tải, nạp, tổng thời gian từ lúc bắt đầu tới lúc web chạy lại; nhắc rằng dữ liệu mất tối đa là 24 giờ (sau khi có lịch ở 1.7).
5. **Luật của job:** không `set -x`; không in dòng dữ liệu nào, chỉ in số đếm; không `upload-artifact`; bước dọn `if: always()` xoá file sao lưu và database. Cột được mã hoá bằng `APP_KEY` không cần giải mã để kiểm.
6. Người dùng không đồng ý: mục này chấm "đạt một phần", bằng chứng là các lần diễn tập (nạp bản sao vào `lernbuch_staging` trên cùng máy chủ).
7. Viết mục "Khôi phục khi mất dữ liệu" vào `docs/huong-dan-alwaysdata.md`: các bước làm tay, bước nào của người dùng, bước nào của Claude, mất bao lâu (số đo ở bước 4).

### 1.7 Sao lưu hằng ngày, dung lượng

- `Schedule::command('app:sao-luu --ten=hang-ngay --giu=7')->dailyAt('02:47')->name('sao-luu')`. Test lịch có `sao-luu`; test giữ đúng 7 bản mới nhất khi lẫn bản của deploy.
- `remote-deploy.sh`: giữ **2** bản release gần nhất thay vì 3 (dòng 71), vẫn giữ bản tốt gần nhất. Bớt khoảng 120 MB. Sửa `deploy/test_remote.py` theo.
- Ước dung lượng cho beta, ghi vào báo cáo: 200 người, 20% học mỗi ngày, 60 lượt chấm mỗi người học mỗi ngày, trong 90 ngày, tính bằng số đo của `DungLuongTest` (byte mỗi dòng `review_logs`, `card_progress`). **Đạt:** dự báo sau 90 ngày dưới 80% của 1 GB. Không đạt là bằng chứng cho việc 17.

### 1.8 Giám sát từ ngoài

- Đường `GET /up/nhip` (không cần đăng nhập, `throttle:30,1`): `{"ok": true}` khi có ít nhất 8 nhịp trong 10 phút qua, ngược lại `{"ok": false}` với mã 503. Không trả thêm gì.
- `giam-sat.yml`: lịch 15 phút một lần, chạy `kiem_ngoai.py --nhanh`; hỏng thì chờ 60 giây thử lại, hỏng lần hai mới cho job hỏng (GitHub tự gửi thư cho chủ repo khi workflow theo lịch hỏng). Không ghi `ci-results`.
- Ghi vào `huong-dan-alwaysdata.md`: thư báo trông thế nào, làm gì khi nhận được (xem `/up`, chạy `rollback`), và GitHub tự tắt lịch khi repo 60 ngày không có commit.

### 1.9 Mở beta

**a) Trang chủ** (`welcome.blade.php`). Dùng skill Impeccable (việc mới, giữ `DESIGN.md` đang có, không tạo thế giới hình ảnh mới). Nội dung, hai tiếng qua `__()`:

| Phần | Tiếng Việt | English |
| --- | --- | --- |
| Câu chính | Học tiếng Đức từ A1 đến B2: từ vựng, ngữ pháp và bài tập trong một cuốn sổ. | Learn German from A1 to B2: vocabulary, grammar and exercises in one notebook. |
| Điểm 1 | Thẻ từ có lịch ôn tự điều chỉnh theo trí nhớ của bạn. | Flashcards with a review schedule that adapts to your memory. |
| Điểm 2 | Bài ngữ pháp theo chương, mỗi chương có bài tập. | Grammar lessons by chapter, each with exercises. |
| Điểm 3 | Nhiều cách luyện: lật thẻ, trắc nghiệm, gõ từ, nghe, xếp câu, ghép cặp. | Several ways to practise: flashcards, quiz, typing, listening, sentence building, matching. |
| Điểm 4 | Học được khi mất mạng; tiến độ tự gửi khi có mạng lại. | Works offline; your progress syncs when you are back online. |
| Điểm 5 | Giao diện tiếng Anh hoặc tiếng Việt; nghĩa của từ bằng tiếng Việt, Anh, Trung. | Interface in English or Vietnamese; word meanings in Vietnamese, English and Chinese. |
| Dòng beta | Bản beta: miễn phí, mở đủ chức năng. Tiến độ của bạn được giữ. | Beta: free, with every feature open. Your progress is kept. |
| Nút (đăng nhập bật) | Tạo tài khoản · Đăng nhập | Create an account · Sign in |
| Nút (đang xem thử) | Xem thử ngay | Try it now |

- Một dòng số liệu lấy từ database, nhớ đệm 1 giờ: số thẻ, số bài ngữ pháp, số câu bài tập đang xuất bản. Không viết cứng số.
- Không ảnh chụp dựng, không lời khen của người dùng, không con số người học. Có link Điều khoản, Quyền riêng tư. **Giữ nguyên dòng "Bản {{ config('app.release') }}"** (deploy dò chữ này).
- `<meta name="description">`, thẻ Open Graph cơ bản. `robots.txt`: cho dò trang công khai, `Disallow: /admin`, `/api`, `/app`.
- Đủ trần đăng ký thì nút "Tạo tài khoản" thành dòng chữ ở (b).

**b) Trần đăng ký** (`TranDangKy`):

- Ô `he_thong.tran_dang_ky` trong `settings`, mặc định 200, 0 là không giới hạn. Đếm người học thật: không phải nhân viên, không phải khách, email không thuộc `@lernbuch.invalid`, `@lernbuch.test`, `@example.test`, chưa bị xoá.
- Áp ở hai chỗ tạo tài khoản mới: đăng ký bằng email và lần đầu vào bằng Google. Đủ chỗ thì không tạo, hiện: "Bản beta đã đủ chỗ. Mời bạn quay lại sau." / "The beta is full for now. Please check back later." Người đã có tài khoản vẫn đăng nhập bình thường.
- Trang "Đăng nhập của website" thêm ô sửa trần (cùng quyền, có nhật ký `he_thong.tran_dang_ky`) và dòng "Đã có x/y tài khoản người học".
- Test: dưới trần tạo được; đúng trần thì cả hai đường bị chặn; nhân viên và khách không tính; sửa trần thiếu quyền 403; trần 0 không chặn; hai yêu cầu cùng lúc ở chỗ cuối không vượt trần (khoá dòng `settings` trong giao dịch).

**c) Nhãn Beta, Góp ý:** chữ "Beta" cạnh tên app trong `Shell`; mục "Góp ý" trong menu dẫn tới `/lien-he` (đã có). Khoá `khung.beta` ("Beta" / "Beta"), `khung.gopY` ("Góp ý" / "Feedback").

**d) `app:don-khach {--thu}`:** xoá dữ liệu học của tài khoản khách theo `XoaTaiKhoan::BANG_XOA`, giữ dòng `users`; in số dòng từng bảng; `--thu` chỉ đếm. Từ chối nếu không tìm thấy tài khoản khách. Test: người học khác không mất dòng nào.

**e) Giữ nguyên:** AI vẫn chỉ cho danh sách thử; dòng "bản nháp" ở hai trang pháp lý ở lại cho tới khi người dùng nhắn đã đọc (việc 14).

### 1.10 Rà soát

Mỗi dòng dưới đây phải có một dòng bằng chứng trong báo cáo G3.

- **Sổ lỗi của web thật:** `app:so-loi --thu` in thêm số lỗi đang mở theo nguồn và lớp ngoại lệ (không in thông điệp, vì log công khai). Chạy qua `dien-tap`. Lỗi `server` đang mở: tìm nguyên nhân trong code theo lớp và vị trí; sửa hoặc ghi lý do.
- **Route:** test Pest mới đọc danh sách route: mọi route `api/v1/*` phải có lớp đăng nhập (hoặc khách xem thử) và giới hạn tần suất, trừ danh sách công khai viết rõ trong test kèm lý do.
- **Dữ liệu của người khác:** một test bảng cho các route có tham số của tuần 5 đến 9 (sổ tay câu sai, thành tích, nhắc học, tải dữ liệu, Sổ lỗi app): người B gọi bằng mã của người A nhận 403 hoặc 404. Route nào đã có test như vậy thì dẫn tên test, không viết trùng.
- **Thư:** kiểm bản ghi SPF, DKIM của tên miền gửi thư (bằng `dig` trong job `kiem-ngoai`); thiếu thì ghi việc cho người dùng, không tự sửa.
- **Bộ dò Impeccable** trên toàn bộ DOM của lần `[anh]` cuối: `docs/impeccable-g3.json`, 0 lỗi chính.
- **`nightly` (5 database) và `windows`** đạt trên commit code cuối.
- **Tài liệu:** `README.md` có mục cổng beta (cách chạy từng phép đo); `huong-dan-lam-viec.md` có bảng "Có thêm từ cổng beta".

### 1.11 Tự kiểm G3 và báo cáo G3

`tools/tu-kiem/tu_kiem_g3.py` theo khuôn `tu_kiem_g2.py` (đọc `ci-results`, file thử tay, ghi JSON; có `test_tu_kiem_g3.py` kiểm mọi tên test dẫn ra là có thật). 22 mục:

| # | Mục | Bằng chứng |
| --- | --- | --- |
| 1 | Nền dữ liệu gói 29/11, ngữ pháp sắp lại (tuần 1) | test của tuần 1 trong `ket-qua.tsv` |
| 2 | Giao diện mặc định tiếng Anh, không chữ Việt viết cứng (tuần 2) | test tuần 2, `chuVietThang`, `i18n` |
| 3 | Bản dịch máy luôn có nhãn tới khi duyệt (tuần 3) | test tuần 3 |
| 4 | FSRS: không mất thẻ, thẻ đến hạn vẫn đến hạn, lịch sử giữ nguyên (tuần 4) | test tuần 4, log diễn tập |
| 5 | Hôm nay, Cài đặt, sổ tay câu sai, tạm ngưng (tuần 5) | test và spec tuần 5 |
| 6 | Thẻ từ và tra từ mở rộng (tuần 6) | test và spec tuần 6 |
| 7 | Mục tiêu ngày, chuỗi, huy hiệu, nhắc học (tuần 7) | test và spec tuần 7 |
| 8 | Google, tải dữ liệu, xoá tài khoản, điều khoản (tuần 8) | test và spec tuần 8 |
| 9 | Cổng duyệt, sổ giấy phép, đo việc học (tuần 8) | test tuần 8 |
| 10 | Học khi mất mạng đầy đủ (tuần 9) | test và spec tuần 9 |
| 11 | Sổ lỗi (tuần 9) | test tuần 9 |
| 12 | Tiến độ, sổ tay, lịch sử ôn không đổi qua mọi migration của G3 | log các lần diễn tập |
| 13 | Tải: bậc 1 và bậc 2 đạt | `cong-beta/tai.json` |
| 14 | Lighthouse điện thoại | `cong-beta/lighthouse.json` |
| 15 | Bảo mật: ZAP, đầu bảo mật, audit, khoá lộ, kiểm từ ngoài | `cong-beta/zap.json`, `kiem-ngoai.json`, bước CI |
| 16 | Khôi phục bản sao lưu ra máy khác | `cong-beta/khoi-phuc.json` |
| 17 | Trợ năng và giao diện: axe WCAG 2.2 AA hai nền hai cỡ, Impeccable 0 lỗi | Playwright, `impeccable-g3.json` |
| 18 | 5 loại database và Windows | `nightly`, `windows` |
| 19 | Dung lượng: hiện tại và dự báo 90 ngày | log deploy, số ở 1.7 |
| 20 | Đo được tỉ lệ quay lại sau 7 ngày | `app:do-viec-hoc --json` chạy được trên web thật (job `do-viec-hoc`, chỉ in số tổng) |
| 21 | Không còn lỗi mức cao: Sổ lỗi, route, dữ liệu người khác | mục 1.10 |
| 22 | Sẵn mở beta: trần đăng ký, sao lưu hằng ngày, giám sát, trang chủ | test, lần chạy `giam-sat` đầu tiên, lịch |

- Trạng thái như G2: `dat`, `dat_mot_phan`, `chua_dat`, `chua_chay`. Mục chờ người dùng (16 khi chưa đồng ý, 13 khi chưa đồng ý) là `chua_chay`, không phải `chua_dat`.
- `docs/bao-cao-g3.md` theo khuôn `bao-cao-g2.md`: tóm tắt, bảng 22 mục, số đo bốn phép (bảng), "rà soát tìm ra và đã sửa", "đã giao", "chưa làm, cần bạn", và một mục **"Số đo cho quyết định gói máy chủ"**: tải ở ba bậc, thời gian phản hồi của máy chủ, dung lượng dự báo, thời gian khôi phục. Chỉ nêu số và ngưỡng; quyết định là của người dùng.

## 2. Việc làm, theo thứ tự (làm xong ô nào tích ô đó)

### Đợt 1: code, không cần gì từ người dùng

- [x] 1.4 a, b: `DauBaoMat`, bước audit trong CI, `bao-mat.spec.ts`.
- [x] 1.7: sao lưu hằng ngày, giữ 2 bản release. 1.8: `/up/nhip`, `giam-sat.yml`.
- [x] 1.9: trang chủ, trần đăng ký, nhãn Beta, `app:don-khach`. 1.10: `app:so-loi --thu` in theo lớp, test route, test dữ liệu người khác.
- [x] 1.2 đến 1.6: `cong-beta.yml` và bốn công cụ, có test.
- [x] Đủ ba lệnh kiểm, CI, `nightly`, `dien-tap` (lệnh `app:don-khach --thu`, `app:so-loi --thu`); lần đẩy cuối có `[anh]`. **Hỏi người dùng đưa lên `main`** (không có migration).

### Đợt 2: đo trên web thật (sau khi đợt 1 lên web)

- [x] `kiem-ngoai`, `lighthouse`, `zap` (không cần đồng ý: chỉ là yêu cầu đọc bình thường và quét trong runner).
- [x] `tai` rồi `don-khach` (cần việc 15). `khoi-phuc` (cần việc 16). `do-viec-hoc`.
- [x] Sửa cái chưa đạt theo luật ở từng mục; chạy lại phép đo đó. Có sửa code thì hỏi đưa lên `main` lần nữa.
- Kết quả đợt 2 (04/12, bản `b88dfb0`): Lighthouse 10/10 trang đạt; ZAP thụ động và chủ động đạt, gitleaks 0; đo tải đạt bậc 1 và 2 (bậc 2: p95 trang 438 ms, API đọc 604 ms, 0 lỗi, 0 lần 429; bậc 3 cũng 0 lỗi); khôi phục đạt (96 bảng khớp, 49 giây, file 4,4 MB); `don-khach` xoá 2.634 dòng; `do-viec-hoc` chạy được. Kiểm từ ngoài 12/13: còn HTTP chưa chuyển sang HTTPS (việc 22 của người dùng).

### Đợt 3: rà soát và báo cáo

- [x] 1.10 còn lại, Impeccable toàn bộ, `nightly`, `windows` (làm cùng cổng G5, 09/12; Impeccable ghi ở `docs/impeccable-g5.json` vì dùng chung một lần chạy; `nightly` chỉ hỏng ở `composer audit`, chờ người dùng đồng ý cập nhật gói).
- [x] 1.11 (09/12, 20/22 đạt): `tu_kiem_g3.py`, `tu-kiem-g3.json`, `bao-cao-g3.md`; cập nhật `lo-trinh-g3.md`, `viec-cua-nguoi-dung.md`, `huong-dan-lam-viec.md`, `README.md`.
- [x] Báo người dùng (mục 4): gộp vào báo cáo cổng G5.

### Đợt 4: mở beta (người dùng bấm, Claude kiểm)

- [ ] Người dùng nhắn đồng ý mở: chạy `don-khach` chế độ ghi; người dùng bật đăng nhập ở `/admin` → Hệ thống → Đăng nhập của website, đặt trần.
- [ ] `kiem-ngoai` (phần "khi đăng nhập đã bật"), Lighthouse cho `/`, `/dang-nhap`, `/dang-ky`; bật `giam-sat.yml`.
- [ ] Người dùng đi một vòng trên điện thoại (việc 21). Ghi ngày mở beta vào `lo-trinh-g3.md` và báo cáo.

## 3. Tự kiểm của việc này và file test

| # | Đạt khi | File |
| --- | --- | --- |
| 1 | Đầu bảo mật đúng cho trang app, trang công khai, API, `/admin`; HSTS chỉ khi HTTPS | `DauBaoMatTest` (mới) |
| 2 | Không màn nào vi phạm CSP; micro, audio, service worker vẫn chạy | `bao-mat.spec.ts` (mới), các spec đang có |
| 3 | `composer audit`, `npm audit` chạy trong CI; cảnh báo mức cao làm bước hỏng | `php-checks.sh`, `web-checks.sh`; thử bằng một lần chạy có cảnh báo giả trong test của script nếu có khuôn sẵn, không thì ghi cách đã thử ở mục 5 |
| 4 | Lịch có `sao-luu`; giữ 7 bản; deploy giữ 2 bản release và bản tốt gần nhất | test lịch, `SaoLuuTest`, `deploy/test_remote.py` |
| 5 | `/up/nhip`: đủ nhịp 200, thiếu nhịp 503, không lộ gì khác | test Pest mới |
| 6 | Trần đăng ký: sáu ca ở 1.9 b | `TranDangKyTest` (mới), test trang quản trị |
| 7 | `app:don-khach`: `--thu` không đổi gì; chạy thật xoá đúng bảng của khách, không đụng người khác; không có khách thì báo lỗi | `DonKhachTest` (mới) |
| 8 | Trang chủ: hai tiếng, hai trạng thái nút, đủ trần thì không có nút tạo tài khoản, có "Bản …", số liệu từ database; axe WCAG hai cỡ; Impeccable 0 lỗi | test Pest, `tests/e2e/trang-chu.spec.ts` (mới) |
| 9 | Nhãn Beta và Góp ý có ở hai tiếng | `Shell` test, `i18n.test.ts` |
| 10 | Mọi route `api/v1/*` có lớp bảo vệ; người B không đọc được của người A | `RouteBaoVeTest` (mới) |
| 11 | `do_tai.mjs`: năm ca ở 1.5 | `tests/js/doTai.test.ts` (mới) |
| 12 | `lighthouse.mjs`: trung vị, chấm đạt và chưa đạt, phân loại "do máy chủ" | `tests/js/lighthouse.test.ts` (mới) |
| 13 | `kiem_ngoai.py`, `cham_zap.py`: phản hồi tốt đạt; thiếu một đầu, lộ `/.env`, cookie thiếu `Secure`, TLS sắp hết hạn, cảnh báo High, cảnh báo Medium có và không có trong file bỏ qua | `test_kiem_ngoai.py`, `test_cham_zap.py` (mới) |
| 14 | `tu_kiem_g3.py`: mọi tên test dẫn ra có thật; mục chờ người dùng là `chua_chay` | `test_tu_kiem_g3.py` (mới) |

## 4. Xong khi

1. Mọi ô ở đợt 1 đến 3 đã tích; đợt 4 tích khi người dùng mở beta.
2. `tu-kiem-g3.json` không còn mục `chua_dat`. Mục `dat_mot_phan` và `chua_chay` đều ghi rõ thiếu gì và ai làm.
3. Không đọc hay ghi `.env`, không cầm giá trị khoá nào, chỉ đẩy `work/cong-beta`; không quét chủ động web thật; không dữ liệu người học nào trong log.
4. Báo người dùng tối đa 10 dòng: bảng bốn phép đo (số và đạt hay chưa), số mục tự kiểm theo trạng thái, cái đã sửa, các số cho quyết định gói máy chủ, việc còn chờ bạn (15 đến 21), hỏi mở beta.

## 5. Ghi chú

(Opus ghi ở đây những chỗ làm khác file này và lý do.)

- **Giờ của lịch là UTC** (`app.timezone` là UTC): sao lưu hằng ngày đặt `dailyAt('19:47')` (02:47 giờ Việt Nam), không phải `'02:47'`. Cùng lúc sửa `app:so-loi` sang `00:13` UTC (07:13 giờ Việt Nam) cho đúng ý "mỗi sáng".
- **Giữ release:** giữ 2 bản mới nhất, bản tốt gần nhất **và bản đang chạy trước lúc đổi** (`CUR`), để `rollback` luôn có chỗ quay về.
- **CSP:** `font-src 'self' data:` (thêm `data:` để font nhúng dạng data URI không bị chặn; nếu ZAP hay `bao-mat.spec.ts` cho thấy không cần thì bỏ). `/admin`, `/livewire/*` dùng CSP nhẹ như mục 1.4 a. Khi Vite chạy chế độ hot (máy dev) thì không gửi CSP.
- **ZAP chạy bằng ảnh Docker `zaproxy/zap-stable:2.17.1`, không dùng `zaproxy/action-*`:** hai action đó luôn upload báo cáo làm artifact, trái luật "không upload-artifact thứ gì lấy từ web thật" của repo công khai. `.zap/rules.tsv` chỉ do `cham_zap.py` đọc (nhận cả `alertRef` như `10055-6`, không bỏ qua cả nhóm CSP).
- **Kết quả JSON** nằm ở `ci-results:cong-beta/<việc>/ket-qua.json` (thư mục cho mỗi việc, vì `report.sh` thay cả thư mục khi chép).
- **Đo tải:** API đọc tối đa 1,0 mỗi giây để cộng phần ghi (0,6 mỗi giây: 1 lập phiên + 5 lượt chấm mỗi 10 giây) không quá 1,6. Phần còn lại của 45% chuyển sang trang.
- **Góp ý** trên thanh trên chỉ hiện từ cỡ `xl` (thanh trên của máy tính đã có 8 mục); màn nhỏ hơn vào từ Cài đặt → Liên hệ (đã có).
- **Khôi phục:** đếm bảng trên máy chủ cả trước và sau khi sao lưu; bảng đổi trong lúc sao lưu (phiên, cache, nhịp) được phép lệch trong khoảng hai lần đếm. Nạp bằng `mariadb` trong container (máy chạy của GitHub chỉ có client MySQL, không đọc được dòng đầu của `mariadb-dump` 11).
- **CSP của `/admin` đầy đủ hơn mục 1.4 a** (sau lần `zap` đầu, 04/12): chỉ ba chỉ thị thì ZAP chấm Medium (thiếu `default-src`, coi như wildcard). Nay mọi nguồn là `'self'`, riêng script cho `'unsafe-inline' 'unsafe-eval'` (Livewire, Alpine), ảnh thêm `https://ui-avatars.com` (ảnh đại diện mặc định của Filament). Dòng bỏ qua `10055-5` trong `.zap/rules.tsv` chỉ áp cho `/admin`, `/livewire` (cột thứ tư mới: đường áp dụng).
- **CORS:** thêm `config/cors.php`, chỉ nhận `APP_URL` thay cho `*` mặc định của Laravel (ZAP Medium 10098, 40040).
- **gitleaks:** 3 báo nhầm (tên kho bộ nhớ đệm, khoá localStorage, luật `generic-api-key`), ghi trong `.gitleaksignore` theo dấu vân tay commit:file:luật:dòng. Không có khoá thật.
- **HTTP chưa chuyển sang HTTPS** trên web thật: bật "Force HTTPS" của site ở trang quản trị alwaysdata (việc của người dùng); không làm trong code vì app chưa tin proxy nên không biết chắc yêu cầu gốc là HTTP hay HTTPS.
- **Cookie `ngon_ngu`** không có HttpOnly là cố ý (Cài đặt đổi ngôn ngữ bằng JS, không chứa gì bí mật): `kiem_ngoai.py` xếp nó cùng nhóm với `XSRF-TOKEN`.
- **Thư:** job `kiem-ngoai` kiểm SPF và DMARC của tên miền gửi (`alwaysdata.net`); DKIM cần tên selector của máy chủ thư dùng chung nên chỉ ghi chú.
