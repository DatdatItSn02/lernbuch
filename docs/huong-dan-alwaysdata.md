# Chuẩn bị alwaysdata và GitHub cho deploy

Làm một lần, khoảng 15 phút. Sau đó mỗi lần code vào nhánh `main` và test xanh, GitHub Actions tự đưa lên `https://lernbuch.alwaysdata.net`.

Tên menu trong trang quản trị alwaysdata có thể hơi khác chữ dưới đây; ý chính giữ nguyên.

## 1. alwaysdata

1. **PHP 8.4 cho tài khoản.** Trong phần Environment (môi trường), chọn PHP 8.4. Lệnh `php` khi SSH dùng bản này; script deploy dừng nếu không phải 8.4.
2. **Site.** Web → Sites → sửa site `lernbuch.alwaysdata.net`: kiểu PHP, phiên bản 8.4, thư mục gốc (Root directory) `/lernbuch/current/public` (thư mục `lernbuch/current/public` trong home). Đặt ngay từ đầu dù thư mục chưa có: lần deploy đầu tạo ra nó. Để mặc định `/www/` thì mọi trang trả 404 và deploy tự quay lại bản trước.
   Cũng trong trang sửa site, ô php.ini, thêm hai dòng:
   ```
   opcache.revalidate_path = 1
   realpath_cache_ttl = 1
   ```
   Thiếu hai dòng này thì sau mỗi lần deploy, PHP vẫn chạy code của bản cũ nhiều phút (nó nhớ `current` trỏ vào bản nào), workflow thấy trang chủ chưa báo bản mới sau 240 giây nên tự quay lại.
3. **Database.** Databases → MySQL:
   - thêm database `lernbuch_app`;
   - thêm người dùng `lernbuch_app`, đặt mật khẩu mạnh, quyền đầy đủ trên `lernbuch_app`;
   - xem bản MariaDB ghi ở trang này và báo Claude (CI sẽ chạy đúng bản đó).
4. **SSH.** Remote access → SSH: sửa người dùng `lernbuch`, bật SSH và cho đăng nhập bằng mật khẩu (để gắn khoá ở bước 2).

## 2. Khoá SSH trên Windows (PowerShell)

```powershell
# Tạo khoá; khi hỏi passphrase thì bấm Enter hai lần (để trống)
ssh-keygen -t ed25519 -C lernbuch-deploy -f "$env:USERPROFILE\.ssh\lernbuch_deploy"

# Gắn khoá công khai lên alwaysdata (nhập mật khẩu alwaysdata một lần)
type "$env:USERPROFILE\.ssh\lernbuch_deploy.pub" | ssh lernbuch@ssh-lernbuch.alwaysdata.net "mkdir -p ~/.ssh; cat >> ~/.ssh/authorized_keys; chmod 600 ~/.ssh/authorized_keys"

# Thử đăng nhập bằng khoá: phải in ra PHP 8.4.x mà không hỏi mật khẩu
ssh -i "$env:USERPROFILE\.ssh\lernbuch_deploy" lernbuch@ssh-lernbuch.alwaysdata.net "php -v"

# Chép khoá bí mật vào clipboard để dán vào GitHub
Get-Content "$env:USERPROFILE\.ssh\lernbuch_deploy" -Raw | Set-Clipboard
```

## 3. GitHub Secrets

Repo `lernbuch` → Settings → Secrets and variables → Actions → New repository secret:

| Tên | Giá trị |
| --- | --- |
| `ALWAYSDATA_SSH_KEY` | khoá bí mật vừa chép (cả dòng BEGIN và END) |
| `DB_PASSWORD` | mật khẩu người dùng database `lernbuch_app` |

Claude không thấy hai giá trị này. Workflow deploy ghi chúng vào `~/lernbuch/shared/.env` trên alwaysdata; `APP_KEY` sinh một lần ở lần deploy đầu rồi giữ nguyên.

Cuối cùng bật deploy: cùng trang đó, tab **Variables** → New repository variable, tên `DEPLOY_ENABLED`, giá trị `true`. Chưa có biến này (hoặc giá trị khác `true`) thì job deploy luôn bỏ qua, CI vẫn chạy test như thường. Lần deploy đầu: Actions → ci → Run workflow trên nhánh `main`.

## 4. Sau lần deploy đầu

1. **Tác vụ định kỳ.** Scheduled tasks: lệnh `php /home/lernbuch/lernbuch/current/artisan schedule:run`, lịch `* * * * *` (mỗi phút).
2. **Hàng đợi.** Gói Free không cho tạo Services, nên dùng thêm một tác vụ định kỳ mỗi phút (`* * * * *`): lệnh `php /home/lernbuch/lernbuch/current/artisan queue:work --stop-when-empty --tries=3 --max-time=50 --memory=96`. Mỗi phút nó làm hết việc đang chờ rồi tự dừng trước phút kế. Lên gói trả phí thì thay bằng Advanced → Services với `queue:work --sleep=3 --tries=3 --max-time=3600 --memory=96`.
3. **Tài khoản quản trị.** SSH vào rồi chạy `cd ~/lernbuch/current && php artisan app:create-admin`, nhập email và mật khẩu (ít nhất 12 ký tự).
4. **Kiểm lịch và hàng đợi** (mục 13 của phần tự kiểm). Sau khi bật hai mục 1 và 2 được 10 phút, SSH vào `~/lernbuch/current` rồi chạy `php artisan app:kiem-nhip` (đạt khi có ít nhất 9/10 nhịp). Chạy `php artisan app:thu-hang-doi`, chờ một phút rồi chạy lệnh `--kiem=<mã>` nó in ra (đạt khi job thử xong và job cố ý lỗi vào `failed_jobs` sau 3 lần thử).

Mỗi lần deploy, log của job deploy (và nhánh `ci-results`) ghi thêm: số nhịp 10 phút qua trước khi deploy, dung lượng thư mục app, cả thư mục nhà và database sau khi dọn bản cũ. Gói Free có 1 GB tính chung file, mail và database.

## Bật, tắt đăng nhập của website

Từ G3 tuần 2, bật hay tắt đăng nhập bằng một nút ở trang quản trị, không cần sửa `XEM_THU` rồi deploy lại.

1. Đăng nhập trang quản trị bằng tài khoản Quản trị cao nhất (chỉ vai trò này thấy trang).
2. Mở Hệ thống → Đăng nhập của website, bấm "Tắt đăng nhập" hoặc "Bật đăng nhập", xác nhận.
3. Tắt đăng nhập: khách vào thẳng chế độ xem thử, không cần tài khoản. Bật lại: người học phải đăng nhập như thường.

Trạng thái lưu trong database (bảng `settings`, dòng `he_thong.dang_nhap`), có nhật ký ai đổi lúc nào. Chưa bấm lần nào thì web theo `XEM_THU` trong `.env` như trước; bấm rồi thì nút thắng, `XEM_THU` không còn tác dụng.

## 5. Hộp thư gửi email (cho G1)

Web gửi email xác minh tài khoản và quên mật khẩu qua máy chủ thư của alwaysdata. Gói Free chưa có tên miền riêng nên không thêm được địa chỉ mới; mỗi tài khoản có sẵn một hộp thư `lernbuch@alwaysdata.net` (Emails → Addresses, dòng `lernbuch` dưới mục alwaysdata.net). Web gửi từ hộp thư này:

1. admin.alwaysdata.com → **Emails → Addresses**, bấm biểu tượng bánh răng ở dòng `lernbuch`.
2. **Password:** đặt một mật khẩu dài, chỉ dùng cho hộp thư này; lưu vào trình quản lý mật khẩu. Mật khẩu hộp thư khác mật khẩu đăng nhập alwaysdata.
3. **Quota:** 50 MB, để thư trả về không chiếm 1 GB dùng chung với web. Các phần khác (Antispam, Redirect, Auto-reply) để mặc định, rồi lưu.
4. GitHub → repo `lernbuch` → Settings → Secrets and variables → Actions → New repository secret: tên `MAIL_PASSWORD`, giá trị là mật khẩu vừa đặt. Claude không thấy giá trị này.
5. Báo Claude là đã xong (không gửi mật khẩu).

Web gửi qua `smtp-lernbuch.alwaysdata.net`, cổng 465 (SSL/TLS), tên đăng nhập là `lernbuch@alwaysdata.net` ([thông số SMTP](https://help.alwaysdata.com/en/docs/emails/use-an-email-address/)). Thư trả về (địa chỉ sai, hộp thư đầy) đọc ở webmail Roundcube của alwaysdata, đăng nhập bằng địa chỉ và mật khẩu trên. Thư từ địa chỉ dùng chung của alwaysdata có thể vào thư rác, đủ cho giai đoạn thử; trước khi bán nên có tên miền riêng, tạo địa chỉ kiểu `noreply@<tên miền>` và bật SPF, DKIM, DMARC.

## Nhắc học (G3 tuần 7)

- Lệnh `app:nhac-hoc` nằm trong lịch (mười phút một lần), chạy cùng tác vụ `schedule:run` đang có; không cần tạo tác vụ mới. Thư và thông báo đi qua hàng đợi.
- Công tắc chung và trần số thư nhắc mỗi ngày ở `/admin` → Hệ thống → **Cài đặt học** → Nhắc học (mặc định bật, 100 thư). Hết trần thì người học chỉ còn nhận thông báo trên máy.
- Khoá VAPID của thông báo trình duyệt tự sinh lần đầu có người bật thông báo, lưu mã hoá ở bảng `settings` (dòng `push.vapid`). Không ai phải nhập khoá. Khoá đi theo bản sao lưu database và chỉ giải mã được bằng `APP_KEY` của máy chủ: đổi `APP_KEY` thì khoá tự sinh lại và mọi máy phải bật lại thông báo.
- Chạy thử không gửi gì: `php artisan app:nhac-hoc --thu` (in số người tới giờ, số thư và thông báo sẽ gửi, số người bị bỏ qua theo lý do).

## Quay lại bản trước

GitHub → Actions → rollback → Run workflow. Workflow đổi `current` về bản tốt gần nhất trước bản đang chạy, chờ trang chủ báo đúng bản đó rồi kiểm `/up`; log ghi `Sau khi quay lại: web chạy Bản …, /up trả 200`. Database giữ nguyên. Muốn về bản mới: Actions → ci → Run workflow trên nhánh `main`.

## Sao lưu và khôi phục database

Mỗi lần deploy có migration mới, máy chủ tự sao lưu database trước khi migrate (`php artisan app:sao-luu`), giữ 7 bản mới nhất. Sao lưu hỏng (ví dụ máy chủ không có `mariadb-dump` hay `mysqldump`) thì deploy dừng, bản đang chạy giữ nguyên, database chưa bị đổi. Dòng `Sao lưu: N bản, X MB` trong log deploy cho biết đang giữ bao nhiêu (bản sao lưu tính vào 1 GB của gói Free).

Khôi phục (ghi đè toàn bộ dữ liệu hiện tại bằng dữ liệu lúc sao lưu; mọi thứ ghi sau lúc đó sẽ mất):

1. Đăng nhập SSH vào alwaysdata, xem các bản: `ls -lh ~/lernbuch/shared/storage/app/sao-luu` (tên file bắt đầu bằng ngày giờ, phần cuối là tên bản deploy).
2. Nếu cần, quay code về bản trước bằng workflow rollback (mục trên) để code khớp với database cũ.
3. Tự gõ lệnh, thay `<file>`, `<user>`, `<database>`; mật khẩu database do bạn nhập khi được hỏi:
   `gunzip -c ~/lernbuch/shared/storage/app/sao-luu/<file> | mysql -h mysql-lernbuch.alwaysdata.net -u <user> -p <database>`

## Lấy bản sao lưu ngoài

Bật một lần: GitHub → Settings → Secrets and variables → Actions → New repository secret, tên `BACKUP_PASSPHRASE`, giá trị là mật khẩu bạn tự đặt (dài, chỉ bạn giữ; mất mật khẩu thì không mở được bản sao lưu). Từ đó workflow `sao-luu-ngoai` chạy mỗi ngày 20:30 UTC: lấy bản mới nhất trong `~/lernbuch/shared/storage/app/sao-luu`, mã hoá, giải mã thử, rồi để bản `.gpg` ở trang lần chạy (Artifacts), giữ 30 ngày. Chưa có secret thì workflow chỉ ghi "chưa bật".

Repo công khai nên ai đăng nhập GitHub cũng tải được artifact; chỉ bản đã mã hoá được đưa lên.

Lấy lại khi máy chủ mất dữ liệu:

1. GitHub → Actions → `sao-luu-ngoai` → lần chạy gần nhất có dấu xanh → Artifacts → tải `sao-luu-YYYYMMDD` (file zip), giải nén ra `sao-luu-YYYYMMDD.sql.gz.gpg`.
2. Giải mã (Windows: cài Gpg4win; gõ mật khẩu khi được hỏi): `gpg -o sao-luu.sql.gz -d sao-luu-YYYYMMDD.sql.gz.gpg`
3. Nạp như bản thường ở mục trên (bước 3), thay đường dẫn bằng file vừa giải mã.

## Diễn tập trước khi deploy

Gói Free không có site thử, nên bản mới được **diễn tập**: chạy trên chính alwaysdata với một bản sao database của web thật, không có địa chỉ web, không đụng bản đang chạy.

**Khi nào chạy:** trước khi đưa lên `main` một bản có migration đổi dữ liệu người học, hoặc có lệnh dữ liệu lớn (như `app:chuyen-fsrs`). Bản chỉ sửa giao diện thì không cần.

**Cách chạy:** GitHub → **Actions → dien-tap → Run workflow**, chọn nhánh cần thử; ô `lenh` là các lệnh chạy sau migration, cách nhau bằng dấu `;` (vd `app:chuyen-fsrs --ghi;app:chuyen-fsrs --ghi`), để trống thì chỉ chạy migration. Chỉ nhận lệnh dạng `app:ten --co=gia-tri`. Workflow cần secret `STAGING_DB_PASSWORD` (database `lernbuch_staging`, người dùng `lernbuch_staging`).

**Đọc báo cáo** ở nhánh `ci-results`, file `latest-dien-tap-dien-tap.txt`:

1. "✔ Bản thử nối lernbuch_staging": chốt an toàn đạt. Thấy "✘ Chốt sai" thì không có gì bị ghi; kiểm lại tên database trong secret và `.env.production.example`.
2. "Đã sao lưu ra goc.sql.gz" và "Đã nạp …": bản sao database thật, kèm dung lượng và thời gian nạp.
3. Danh sách migration chưa chạy, "✔ Migration xong trong N giây": thời gian này gần với thời gian web thật sẽ tạm chậm lúc deploy.
4. Kết quả từng lệnh.
5. "Bảng đổi số dòng (trước → sau)": bảng nào thêm, bớt dòng. Bảng tiến độ của người học (`card_progress`, `review_logs`) mà đổi số dòng là dấu hiệu sai.
6. Mã HTTP của `/up`, `/`, `/app` và ba API: phải dưới 500.
7. Dung lượng database thử và "/up của web thật" sau diễn tập (phải 200).

Dòng cuối "✔ Diễn tập đạt" hay "✘ Diễn tập không đạt". Xong thì bản thử và bản sao bị xoá; chỉ database `lernbuch_staging` ở lại (tốn thêm chừng bằng dung lượng database thật, xem ở **Databases**), lần sau bị ghi đè.

## Đổi lịch ôn

Từ G3 tuần 4, lịch ôn có hai cách: **6 mức cố định** (1, 3, 7, 14, 30 ngày; mặc định) và **FSRS-6** (khoảng ôn theo độ nhớ của từng thẻ). Deploy không đổi lịch; đổi bằng **Actions → chuyen-fsrs → Run workflow**:

1. `chay-thu`: đếm số thẻ cần chuyển theo mức và số người. Không ghi gì.
2. `ghi`: trong một lần, đổi trạng thái FSRS của mọi thẻ đã học từ mức và số lần quên đang có, rồi bật FSRS. Mức (Mới … Thành thạo), hạn ôn, số lượt, lịch sử ôn của từng thẻ **không đổi**; lệnh tự đếm trước và sau, lệch một số là lùi lại hết và báo `✘`. Chạy lại không đổi gì. Nên chạy `dien-tap` với `app:chuyen-fsrs --ghi` trước.
3. `tat`: về 6 mức ngay. Trạng thái FSRS đã có được giữ, bật lại thì dùng tiếp.

Lịch đang dùng xem ở `/admin` → **Hệ thống → Cài đặt học**, khối "Lịch ôn". Mỗi lần đổi có một dòng nhật ký (`hoc.chuyen_fsrs`, `hoc.tat_fsrs`).
