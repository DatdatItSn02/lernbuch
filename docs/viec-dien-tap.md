# Diễn tập trước khi deploy (thay cho site staging)

Viết 02/12/2026, cập nhật 03/12: người dùng báo đã tạo database `lernbuch_staging` và secret `STAGING_DB_PASSWORD`; nhánh `work/dien-tap` đã có (kèm file việc tuần 4, xem mục 0 của `docs/viec-g3-tuan-4.md` về thứ tự). Làm **trước** tuần đổi sang FSRS, trên nhánh `work/dien-tap` tách từ `main`. Đọc `docs/huong-dan-lam-viec.md` trước. File này đủ để làm; các file cần đọc đã ghi tên.

## 1. Vì sao đổi cách

Gói Free của alwaysdata không cho thêm địa chỉ web thứ hai, nên không có site staging. Ba cách khác đã cân nhắc và loại:

- Địa chỉ dạng `lernbuch.alwaysdata.net/staging`: bản thử và web thật chung một tên miền, nên cookie đăng nhập, service worker và các lời gọi `/api/v1/...` của bản thử sẽ chạm vào web thật.
- Tài khoản alwaysdata miễn phí thứ hai: quy định của alwaysdata cấm một người dùng nhiều tài khoản miễn phí.
- Máy chủ miễn phí của hãng khác: khác PHP, khác database, kết quả thử không nói được gì về web thật.

Cách dùng: **diễn tập**. Bản mới được giải nén vào một thư mục riêng trên chính alwaysdata, chạy với một **bản sao database** (`lernbuch_staging`), không có địa chỉ web. Diễn tập trả lời câu hỏi quan trọng nhất của staging: migration và lệnh dữ liệu của bản mới có chạy được trên dữ liệu thật không, mất bao lâu, đổi những bảng nào. Phần xem bằng mắt dùng bộ ảnh `[anh]` của CI và máy Windows của người dùng (`setup\cap-nhat.bat`, `setup\chay-web.bat`).

Khi lên gói trả tiền (cần trước khi bán, vì gói Free không gắn được tên miền riêng) thì thêm site staging thật, dùng lại database và workflow này.

## 2. Luật

- Diễn tập **không bao giờ** đụng `~/lernbuch/current`, `~/lernbuch/shared`, `~/lernbuch/releases`, thư mục audio, tác vụ định kỳ.
- Mọi lệnh ghi database trong diễn tập phải qua một chốt: tên database trong `.env` của bản diễn tập đúng là `lernbuch_staging` **và** khác tên database trong `~/lernbuch/shared/.env`. Sai thì dừng, mã thoát khác 0, không chạy gì thêm.
- Bản diễn tập không có khoá nào ngoài mật khẩu database thử: `AI_DRIVER=fake`, `PRON_DRIVER=fake`, `MAIL_MAILER=log`, `QUEUE_CONNECTION=sync`, `SESSION_DRIVER=array`, `CACHE_STORE=array`, `APP_ENV=staging`. `APP_KEY` lấy từ `.env` của web thật ngay trên máy chủ (không in ra, không mang về runner).
- Không in mật khẩu, không in email người học. Báo cáo chỉ có tên bảng, số dòng, thời gian, mã HTTP.
- Xong thì xoá thư mục bản diễn tập (giữ database thử để xem lại). Dung lượng thêm sau khi xong: chỉ còn bản sao database.
- Không sửa job `deploy` trong `ci.yml` và không sửa `deploy/remote-deploy.sh`.

## 3. Việc

- [x] **T1. `.github/scripts/env-production.py --dien-tap`.** In `.env` cho bản diễn tập theo mục 2: `DB_DATABASE=lernbuch_staging`, `DB_USERNAME=lernbuch_staging`, `DB_PASSWORD` lấy từ biến `STAGING_DB_PASSWORD`; không có dòng `GEMINI_API_KEY`, `AZURE_*`, `MAIL_PASSWORD`. Thiếu `STAGING_DB_PASSWORD` thì báo lỗi, mã 1. Test trong `test_env_production.py`.
- [x] **T2. `app:sao-luu --ra=<file>`.** Ghi bản sao lưu ra đúng file đó, **không** tính vào 7 bản đang giữ và không xoá bản nào. Không có `--ra` thì như cũ. Test: file ra đúng chỗ, số bản trong `storage/app/sao-luu` không đổi.
- [x] **T3. `app:dem-bang {--json=}`.** Mỗi bảng của database đang nối một dòng `tên bảng, số dòng` (đếm thật bằng `COUNT(*)`), xếp theo tên; `--json` ghi `{bang: so}`. Chỉ đọc.
- [x] **T4. `app:thu-trang {--json=}`.** Gọi các trang sau **bên trong PHP** (qua HTTP kernel, như `deploy/remote-check.sh`), với tư cách khách: `/up`, `/`, `/app`, `/api/v1/chu-de`, `/api/v1/ngu-phap`, `/api/v1/bai-tap`. In mã HTTP và thời gian từng trang. Có trang trả từ 500 trở lên thì mã thoát 1. Chỉ gọi `GET`.
- [x] **T5. `deploy/remote-dien-tap.sh <tên-bản> [lệnh...]`.** Chạy trên alwaysdata, thư mục làm việc `~/lernbuch-thu`:
  1. Giải nén `~/lernbuch/incoming/<tên-bản>.tgz` vào `~/lernbuch-thu/ban` (xoá bản diễn tập cũ nếu còn), tạo `storage` riêng bên trong, đặt `.env` từ `<tên-bản>.dien-tap.env`, chép `APP_KEY` từ `~/lernbuch/shared/.env`.
  2. Kiểm chốt ở mục 2.
  3. `php ~/lernbuch/current/artisan app:sao-luu --ra=~/lernbuch-thu/goc.sql.gz -n` (đọc database thật, không ghi gì vào nó).
  4. Trong bản diễn tập: `php artisan db:wipe --force`, nạp `goc.sql.gz`, `app:dem-bang --json=truoc.json`.
  5. `php artisan migrate:status` (ghi các migration chưa chạy), `php artisan migrate --force` (đo thời gian).
  6. Chạy lần lượt các lệnh truyền vào. Mỗi lệnh phải khớp `^app:[a-z-]+( --[a-z-]+(=[A-Za-z0-9_./-]+)?)*$`, không khớp thì dừng; thêm `-n` khi chạy.
  7. `app:dem-bang --json=sau.json`, `app:thu-trang`.
  8. In báo cáo: migration đã chạy và thời gian; bảng nào đổi số dòng (trước, sau); kết quả từng lệnh; mã HTTP từng trang; dung lượng database thử.
  9. Xoá `~/lernbuch-thu/ban`, `goc.sql.gz` và hai file trong `incoming` (kể cả khi bước trước lỗi: dùng `trap`).
  Mã thoát khác 0 khi: chốt sai, migration lỗi, một lệnh lỗi, có trang trả từ 500.
- [x] **T6. `.github/workflows/dien-tap.yml`.** `workflow_dispatch`, ô `lenh` (không bắt buộc; nhiều lệnh cách nhau bằng dấu `;`), nhánh do người bấm chọn. `concurrency: deploy-production` (không chạy cùng lúc với deploy). Các bước đóng gói và nạp khoá SSH chép từ job `deploy` của `ci.yml`, rồi gọi `remote-dien-tap.sh`; kết quả ghi vào nhánh `ci-results` bằng `report.sh dien-tap`. Secret dùng: `ALWAYSDATA_SSH_KEY`, `STAGING_DB_PASSWORD`. Chưa có `STAGING_DB_PASSWORD` thì dừng ở bước đầu với câu "Chưa có secret STAGING_DB_PASSWORD: xem docs/viec-cua-nguoi-dung.md, việc 8".
- [x] **T7. Test của script.** Thêm vào `deploy/test_remote.py` (cùng cách dựng thư mục giả đang có): chốt sai tên database thì dừng và không gọi `db:wipe`; chạy xong `current` và `shared` không đổi một byte; lệnh không khớp mẫu bị từ chối; lỗi giữa chừng vẫn xoá `ban`; migration lỗi thì mã thoát khác 0.
- [x] **T8. Tài liệu.** `docs/huong-dan-alwaysdata.md`: mục "Diễn tập trước khi deploy" (khi nào chạy, đọc báo cáo thế nào). `docs/huong-dan-lam-viec.md`: thêm vào luật làm việc "tuần nào có migration đổi dữ liệu người học thì chạy `dien-tap` trên nhánh và đọc báo cáo trước khi hỏi người dùng đưa lên `main`".
- [ ] **T9. Chạy thật một lần**, sau khi T1 đến T8 đã lên `main` (GitHub chỉ cho chạy tay workflow đã có ở nhánh mặc định, và bước sao lưu gọi `app:sao-luu --ra` của bản đang chạy trên web thật): `gh workflow run dien-tap.yml --ref main`. Báo lỗi đăng nhập database thì dừng, báo người dùng kiểm lại tên database, tên người dùng và secret (không đoán, không thử mật khẩu). Đạt khi báo cáo có đủ các phần ở bước 8 của T5 và web thật vẫn `/up` 200, bản đang chạy không đổi.

## 4. Xong khi

1. T1 đến T8 tích xong, CI xanh, đã hỏi người dùng đưa lên `main`; T9 chạy được hoặc ghi rõ đang chờ người dùng.
2. Báo người dùng tối đa 5 dòng: đã có gì, kết quả lần diễn tập đầu, dung lượng tốn thêm, cách đọc báo cáo.

## 5. Ghi chú

- 02/12 (Fable): giữ tên `lernbuch_staging` và `STAGING_DB_PASSWORD` như đã dặn người dùng, để người dùng không phải đổi gì nếu đã tạo.
- 02/12 (Fable): bản sao lấy bằng `app:sao-luu` (đã dùng thật mỗi lần deploy) thay vì gọi `mysqldump` riêng, để không có thêm chỗ cầm mật khẩu database thật.
- 03/12 (Opus): thêm lệnh `app:nap-sao-luu` cho bước nạp (bước 4 của T5): nạp bằng `mariadb`/`mysql` với mật khẩu qua file tạm 0600 như `app:sao-luu`, để script bash không phải đọc mật khẩu trong `.env`. Lệnh tự từ chối khi `APP_ENV=production` hoặc database là `lernbuch_app`.
- 03/12 (Opus): `app:dem-bang --so-voi=<file>` in bảng đổi số dòng, để script không phải tự so hai file JSON. `app:thu-trang --trang=` chỉ để test ca trang lỗi.
- 03/12 (Opus): chốt ở T5 kiểm thêm tên database do chính app của bản thử đọc ra (sau khi bỏ `bootstrap/cache/config.php` nếu gói có), không chỉ dòng trong `.env`.
- 03/12 (Opus): lệnh hỏng thì bỏ các lệnh sau nhưng vẫn đếm bảng và gọi trang, để báo cáo đủ; migration hỏng thì bỏ mọi lệnh.

