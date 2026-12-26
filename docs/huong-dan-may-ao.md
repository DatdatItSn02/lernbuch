# Chạy Lernbuch trên máy ảo (thay alwaysdata)

Viết 24/12/2026, khi alwaysdata khoá tài khoản máy chủ và hẹn xoá ngày 26/12. Người dùng chọn: chạy tạm trên máy ảo miễn phí
của Google Cloud ở Singapore (300 USD tín dụng dùng thử trong 90 ngày), địa chỉ tạm dạng `<IP>.sslip.io`, sau này chuyển
sang máy chủ tự thuê. Cách làm dưới đây dùng lại được cho máy chủ Ubuntu bất kỳ: đổi địa chỉ là xong.

## Máy ảo được dựng thế nào

- Ubuntu 24.04, Apache + PHP-FPM 8.4 + MariaDB 10.11 (cùng bản MariaDB với alwaysdata), dựng bằng `deploy/may-ao/dung-may.sh`.
- Hai người dùng: **người quản trị** (mặc định `quantri`, có sudo, chỉ dùng để dựng máy) và **`lernbuch`** (không có sudo, giữ
  app ở `~/lernbuch`, PHP chạy bằng người này, deploy vào bằng người này). Cả hai vào bằng cùng một khoá SSH.
- Thư mục y như trên alwaysdata: `~/lernbuch/releases`, `shared`, `incoming`, `current`. Vì vậy `deploy/remote-deploy.sh`,
  quay lại bản trước, sao lưu, các workflow nhập nội dung đều chạy như cũ.
- Hai tác vụ mỗi phút (lịch, hàng đợi) nằm ở `/etc/cron.d/lernbuch`, cùng lệnh với alwaysdata.
- Tường lửa chỉ mở SSH, 80, 443; chỉ vào SSH bằng khoá; tự cài bản vá bảo mật; chứng chỉ HTTPS của Let's Encrypt tự gia hạn.
- Database chỉ nghe trên chính máy đó (`127.0.0.1`).
- PHP có file `/etc/php/8.4/fpm/conf.d/60-lernbuch.ini` với `opcache.revalidate_path = 1` và `realpath_cache_ttl = 1`, đúng
  hai dòng đã phải thêm ở ô php.ini trên alwaysdata: deploy đổi symlink `current` sang bản mới, thiếu hai dòng này PHP chạy
  tiếp code của bản cũ và workflow deploy tự quay lại sau 240 giây.

`may-ao-thu` (workflow) thử toàn bộ việc này trên máy của GitHub mỗi khi sửa script: dựng máy trắng, deploy, gọi web, deploy
lần hai rồi quay lại bản trước (web phải sang đúng bản trong vài giây), chờ cron ghi nhịp, dựng lại lần hai, nạp lại
database. Riêng việc xin chứng chỉ HTTPS không thử được ở đó (máy của GitHub không có tên trên mạng): lần đầu nó chạy là
trên máy ảo thật.

## Việc của người dùng (một lần)

1. Đăng ký Google Cloud (cloud.google.com → Start free), xác minh bằng thẻ. Không bấm Upgrade: tài khoản dùng thử không bị trừ tiền.
2. Tạo khoá SSH mới trên Windows (PowerShell), để trống passphrase:
   `ssh-keygen -t ed25519 -C quantri -f $env:USERPROFILE\.ssh\lernbuch_mayao`
   Chữ `quantri` ở cuối khoá công khai là tên người quản trị mà Google Cloud sẽ tạo trên máy.
3. Tạo máy ảo: Compute Engine → VM instances → Create instance. Tên `lernbuch`, Region `asia-southeast1` (Singapore),
   Machine type `e2-small`, Boot disk Ubuntu 24.04 LTS (x86/64) 30 GB, đánh dấu Allow HTTP traffic và Allow HTTPS traffic,
   External IPv4 address chọn Reserve static external IP address, Security → Add manually generated SSH keys: dán nội dung
   file `lernbuch_mayao.pub`.
4. GitHub → repo → Settings → Secrets and variables → Actions → New repository secret:
   - `MAY_AO_SSH_KEY`: toàn bộ nội dung file khoá riêng `lernbuch_mayao`.
   - `MAY_AO_DB_PASSWORD`: mật khẩu database mới, từ 24 ký tự, chỉ chữ và số.
   - Giữ nguyên `ALWAYSDATA_SSH_KEY` cũ (để kéo dữ liệu về nếu alwaysdata mở lại) và `BACKUP_PASSPHRASE` (để giải mã bản sao lưu ngoài).
5. Gửi địa chỉ IP của máy ảo cho Claude. Không gửi khoá riêng hay mật khẩu vào chat.

## Việc Claude làm (theo thứ tự)

Mọi việc trên máy ảo đi qua workflow `may-ao`, Claude không cầm khoá hay mật khẩu. Khi workflow mới chỉ có ở nhánh
`work/may-ao` (chưa lên `main`) thì nút Run workflow chưa hiện, chạy bằng lệnh:
`gh workflow run may-ao.yml --ref work/may-ao -f viec=kiem -f may_chu=<IP>` (GitHub nhận lệnh này vì workflow đã chạy một
lần lúc push; `may-ao-thu` cũng chạy tay được như vậy). Lên `main` rồi thì bấm ở Actions → may-ao → Run workflow.

0. `viec=xem-alwaysdata` (không cần máy ảo): xem máy chủ cũ còn vào được bằng SSH không, bản sao lưu database mới nhất ở đó
   có từ lúc nào, mỗi thư mục dùng chung có bao nhiêu file. Chỉ lệnh đọc, không ghi gì lên máy chủ cũ.
1. `viec=kiem`, `may_chu=<IP>`: xem vào được máy chưa, có sudo chưa. Không đổi gì.
2. `viec=dung-may`: dựng máy, xin chứng chỉ HTTPS. Cuối log in sẵn ba biến cần đặt.
   Tên `<IP>.sslip.io` không nằm trong Public Suffix List (kiểm 24/12/2026), nên Let's Encrypt tính chung mọi tên
   `*.sslip.io` vào một hạn mức chứng chỉ mỗi tuần (sslip.io ghi họ đã được nâng hạn mức nhiều lần, nhưng vẫn có lúc
   hết). Bước xin chứng chỉ báo hết hạn mức thì máy vẫn dựng xong và web tạm chạy http; chạy lại `dung-may` với
   `ten_mien=<IP đổi dấu chấm thành gạch>.nip.io` (cùng kiểu tên, hạn mức riêng). Vẫn không được thì người dùng đăng ký
   một tên miễn phí ở duckdns.org (có trong Public Suffix List, mỗi tên một hạn mức riêng) trỏ về IP của máy, hoặc mua tên
   miền, rồi chạy lại với `ten_mien=<tên đó>`. Đổi tên thì đổi cả `SITE_URL` và dòng `APP_URL` của `ENV_GHI_DE`.
3. `viec=nap-database` (`ban_sao_luu=sao-luu-YYYYMMDD`): tải bản sao lưu ngoài, giải mã bằng `BACKUP_PASSPHRASE`, nạp vào
   database của máy ảo. Database đang có bảng thì dừng, trừ khi `ghi_de=co` (bản đang có được sao lưu trước ở `/root/lernbuch-truoc-khi-nap`).
4. Máy chủ mà mọi workflow dùng (deploy, sao lưu ngoài, giám sát, nhập nội dung...). **Từ 25/12/2026 mặc định ghi ngay
   trong workflow là máy ảo đang có** (`vars.SSH_HOST || '35.198.247.83'`, `vars.SITE_URL ||
   'https://35-198-247-83.sslip.io'`, khoá `MAY_AO_SSH_KEY`, mật khẩu `MAY_AO_DB_PASSWORD`), nên **không cần đặt biến nào**;
   không còn workflow nào mặc định chạy sang alwaysdata. Ba **biến** của repo (Variables, không phải Secrets) chỉ để ghi
   đè khi chuyển sang máy khác mà chưa sửa workflow:

   | Biến | Giá trị | Không đặt thì |
   |---|---|---|
   | `SSH_HOST` | địa chỉ IP của máy chủ | `35.198.247.83` |
   | `SITE_URL` | địa chỉ web, có `https://` | `https://35-198-247-83.sslip.io` |
   | `ENV_GHI_DE` | các dòng `.env` ghi đè, mỗi dòng một cặp | ba dòng: `APP_URL=<SITE_URL>`, `DB_HOST=127.0.0.1`, `MAIL_MAILER=log` |

   `viec=kiem` (không cần điền ô nào) in ra giá trị đang có hiệu lực và dựng thử `.env` như job deploy sẽ dựng.
   Chuyển sang máy chủ tự thuê: đặt ba biến này, hoặc sửa mặc định trong các workflow bằng một lượt tìm và thay.
5. Deploy: đưa nhánh `work/may-ao` lên `main` (người dùng đồng ý trước; chạy `viec=kiem` trước để chắc deploy nhắm đúng
   máy), `ci` chạy xong thì job deploy đưa bản lên máy ảo. Những lần sau chạy lại bằng
   `gh workflow run ci.yml --ref main`. Lần đầu máy chủ tự sinh `APP_KEY` mới rồi gọi
   `app:don-ma-hoa-cu`: tài khoản nào có mã xác thực hai bước mã hoá bằng khoá cũ thì được gỡ hai bước (đăng nhập bằng mật
   khẩu, bật lại sau). Khoá thông báo đẩy tự sinh lại.
6. File không nằm trong database: `viec=nap-file-cu` (`ban_file=file-cu-20261224`) chép gói file đã cứu từ máy chủ cũ sang
   thư mục dùng chung của máy ảo (ảnh mỗi ngày, ảnh thẻ, audio, file nguồn nhập) và đếm lại từng thư mục. Không còn gói thì
   dựng lại bằng `nap-anh`, `nap-anh-tu` (`tai_lai=co`) và `audio`. Sau đó `nhap-de-thi`: `chay-thu` → `xuat-ban` →
   `xuat-ban` (hai đợt nhập đề ngày 23/12 có sau bản sao lưu). `viec=lay-tu-alwaysdata` chỉ dùng được nếu alwaysdata mở lại
   dòng lệnh SSH.
7. Kiểm: `giam-sat` (từ ngoài), vai khách trên web (`/api/v1/toi` có `shared: true`), `sao-luu-ngoai` chạy được với máy mới.

## Máy ảo đang có (24/12/2026)

Google Cloud, tài khoản dùng thử (300 USD, hết hạn khoảng 24/03/2027), máy `lernbuch`: e2-small ở Singapore, Ubuntu 24.04.5,
IP tĩnh `35.198.247.83`, tên tạm `35-198-247-83.sslip.io` (đã có chứng chỉ Let's Encrypt). Dựng bằng `viec=dung-may` đêm
24/12; database nạp từ `sao-luu-20261223` (125 bảng, 50 migration); thư mục dùng chung nạp từ `file-cu-20261224` (9.474 file).
Địa chỉ máy này là mặc định ghi trong mọi workflow (mục "Việc Claude làm", bước 4), không cần biến nào của repo.
`gh` ở môi trường của Claude không đọc, không ghi được secret và biến của repo: muốn biết giá trị đang có hiệu lực thì
chạy `viec=kiem`.

**Web đã chạy trên máy này từ 00:36 ngày 25/12/2026** (bản `20261224173536-650042a`, deploy bằng `ci` trên `main`;
lần deploy thứ hai lúc 01:52, bản `20261224185144-1c0a797`: web sang bản mới sau 0 giây, `APP_KEY` giữ nguyên):
`/up` 200, trang chủ có dòng Bản, giám sát ngoài 4/4, nhịp cron 10/10; `nhap-de-thi` chạy lại (30 đề, lần hai 0 mới 0
sửa); vai khách kiểm bằng GET: `/api/v1/toi` có `shared: true` và gói đủ quyền, `ai.state` là `need_birth_date`, bìa đề
A1 có nút Bắt đầu, ảnh mỗi ngày và audio đọc được từ thư mục dùng chung.

Lỗi đã gặp trong lúc chuyển, để lần sau tránh (`viec=kiem` nói rõ từng trường hợp):

- Phần của người dùng: dán nhầm khoá cũ vào secret; khoá mới có passphrase (bỏ bằng
  `ssh-keygen -p -N "" -f "%USERPROFILE%\.ssh\lernbuch_mayao"` trong cmd, không phải PowerShell); mật khẩu database có ký
  tự ngoài chữ và số; máy tạo lại sau lỗi hết đĩa ở một vùng con thì mất hai ô Allow HTTP traffic, Allow HTTPS traffic;
  ba biến của repo không được tạo ở thẻ Variables (vì vậy mặc định trong workflow đã đổi sang máy này).
- Cron bật lịch và worker cùng một giây: worker xong trước khi lịch kịp đưa việc của phút đó vào hàng đợi, nhịp chỉ còn
  6/10 và `/up/nhip` trả 503. Đã sửa: worker chạy sau lịch 15 giây (`/etc/cron.d/lernbuch`).
- `composer audit` đỏ ngay lúc deploy vì một cảnh báo mới ra trước đó một giờ: cập nhật gói qua nhánh `deps/**` rồi đẩy lại.
- PHP nhớ bản cũ sau khi đổi symlink `current`: file `60-lernbuch.ini` (mục Kiến trúc).

## Diễn biến 24 và 25/12/2026 (ghi lại cho đủ)

- 24/12 00:14: alwaysdata gửi thư khoá tài khoản, không ghi lý do, hẹn xoá toàn bộ dữ liệu ngày 26/12; mọi trang trả 503
  "Account suspended". Người dùng đã gửi ticket. Trước đó, 18/12, alwaysdata báo sự cố bảo mật 15 và 16/12 (mục cuối).
- 24/12 11:26: người dùng chốt chạy tạm trên máy ảo miễn phí; chọn Google Cloud ở Singapore, tên tạm `sslip.io`.
- 24/12 12:36: người dùng đồng ý cho tải file và database từ alwaysdata. Tải được 9.474 file qua SFTP (dòng lệnh SSH ở
  đó đã bị chặn); database cũ từ chối kết nối nên dùng bản sao lưu ngoài `sao-luu-20261223`.
- 24/12 chiều và tối: người dùng tạo máy ảo, ghi hai secret, mở tường lửa. 23:08 đến 23:14: dựng máy, chứng chỉ, nạp
  database (125 bảng), chép file.
- 24/12 23:49: người dùng nói "deploy đi". 25/12 00:36: web chạy trên máy ảo.

## Máy chủ cũ còn lấy được gì (xem 24/12/2026, 12:25)

Xem bằng `viec=xem-alwaysdata`, chỉ lệnh đọc, bằng khoá deploy cũ:

- Dòng lệnh (SSH) bị chặn: máy chủ trả "This account is currently not available". Vì vậy `lay-tu-alwaysdata` (cần chạy
  lệnh ở máy chủ cũ) không dùng được.
- Đường chép file (SFTP) còn vào được. Trong `shared/`: `anh-ngay` 300 file (70 MB), `anh-tu` 514 file (15 MB), `audio`
  8.466 file (40 MB), `lernweb` 194 file (127 MB), `storage/app/private` 2 file, `storage/app/public` trống.
- Bản sao lưu database mới nhất nằm ở đó là `20261222194727-hang-ngay.sql.gz`, chính là bản đã cất ở artifact
  `sao-luu-20261223`. Sau bản này web có thêm hai đợt `nhap-de-thi` ngày 23/12 (chạy lại được trên máy mới).
- **Đã tải về 24/12/2026** (người dùng đồng ý lúc 12:36; `viec=luu-tu-may-cu`, run 51519335008): đủ 9.474 file của bốn thư
  mục `anh-ngay`, `anh-tu`, `audio`, `lernweb` (253 MB), mã hoá bằng `BACKUP_PASSPHRASE`, giải mã thử đếm đủ, cất ở artifact
  **`file-cu-20261224`** (hết hạn 22/02/2027). Không tải `.env`, `storage/app/private`, log.
- Database cũ **không nối thẳng được** từ ngoài: máy chủ database trả "Access denied" cho người dùng `lernbuch_app`. Vì vậy
  không có bản sao lưu nào mới hơn `sao-luu-20261223` (chụp lúc 19:47 UTC ngày 22/12, tức 02:47 ngày 23/12 giờ Việt Nam).
  Những gì đổi trên web trong ngày 23/12 ngoài hai đợt nhập đề thì không lấy lại được. alwaysdata hẹn xoá ngày 26/12/2026.
- Không lấy được file thì dựng lại: `nap-anh` và `nap-anh-tu` với `tai_lai=co`, `audio`. Thư mục `lernweb` là file nguồn
  của các lần nhập Đức–Anh, nội dung đã nằm trong database: phần `lo-trinh/raw_v7` workflow `nhap-lernweb` tự chép lại từ
  nhánh `work/raw-lernweb`; ba gói `lesen`, `schreiben`, `sprechen` do người dùng tự tải lên, chỉ cần tải lại khi muốn nhập lại.

## Khác với alwaysdata, cần nhớ

- **Thư**: máy ảo không có hộp thư của alwaysdata. `MAIL_MAILER=log` nghĩa là thư chỉ ghi vào log. Web đang tắt đăng nhập nên
  chưa cần; trước khi bật đăng nhập phải nối một dịch vụ gửi thư (SMTP) và thêm các dòng `MAIL_*` vào `ENV_GHI_DE`, mật khẩu
  vào secret `MAIL_PASSWORD`.
- **Địa chỉ web đổi**: đăng nhập Google và webhook SePay khai theo địa chỉ, đổi địa chỉ thì phải khai lại ở Google và SePay.
  Google: thêm `https://<địa chỉ mới>/dang-nhap/google/ve` vào **Authorized redirect URIs** của OAuth client (26/12/2026 người
  dùng bật đăng nhập, Google báo `redirect_uri_mismatch` vì chưa khai; cách làm ở mục 13 của `docs/viec-cua-nguoi-dung.md`). Passkey của tài khoản quản trị gắn với tên miền cũ, phải tạo lại.
- **Diễn tập** (`dien-tap`) cần database `lernbuch_staging`, máy ảo chưa có: chưa dùng được.
- **Hết 90 ngày dùng thử** Google dừng máy nếu chưa nâng lên tài khoản trả phí. Trước ngày đó phải chuyển sang máy chủ thuê
  (dựng bằng cùng script, đổi ba biến) hoặc nâng cấp. Bản sao lưu ngoài hằng ngày vẫn chạy nên dữ liệu không phụ thuộc máy ảo.
- **Máy ảo là máy tự quản**: hệ điều hành tự cài bản vá, nhưng hỏng thì không có ai sửa hộ. Xem tình trạng bằng `viec=kiem`.
- **`.env` ghi đè**: biến `ENV_GHI_DE` chỉ nhận khoá viết hoa, mỗi dòng một cặp, và từ chối khoá của bí mật (bí mật ở Secrets).
  Test: `.github/scripts/test_env_production.py`.

## Sự cố bảo mật của alwaysdata (15 và 16/12/2026)

Kẻ tấn công đã quét file trên máy chủ alwaysdata để lấy bí mật, nên mọi bí mật từng nằm trong `.env` ở đó coi như đã lộ.
Máy ảo dùng khoá SSH mới, mật khẩu database mới và `APP_KEY` mới. Còn phải đổi ở từng nơi rồi ghi giá trị mới vào Secrets:
`GEMINI_API_KEY`, `AZURE_SPEECH_KEY`, `SUPADATA_API_KEY`, `GOOGLE_CLIENT_SECRET`, `SEPAY_WEBHOOK_SECRET`,
`SEPAY_WEBHOOK_SECRET_TEST`, `SEPAY_API_TOKEN`, mật khẩu tài khoản quản trị của web, và mật khẩu tài khoản alwaysdata.
Deploy lại là máy chủ nhận giá trị mới.
