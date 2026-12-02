#!/usr/bin/env bash
# Diễn tập trên alwaysdata (docs/viec-dien-tap.md). Dùng: remote-dien-tap.sh <tên-bản> [lệnh...]
# Cần sẵn: ~/lernbuch/incoming/<tên-bản>.tgz và ~/lernbuch/incoming/<tên-bản>.dien-tap.env (từ workflow dien-tap).
# Giải nén bản mới vào ~/lernbuch-thu/ban, nạp bản sao database của web thật vào lernbuch_staging, chạy migration và các
# lệnh truyền vào, đếm bảng trước và sau, gọi thử các trang bên trong PHP. Không đụng current, shared, releases, audio,
# tác vụ định kỳ. Xong (kể cả khi lỗi) thì xoá bản thử, bản sao và hai file trong incoming; giữ database thử để xem lại.
set -uo pipefail
NAME="${1:-}"
[ $# -gt 0 ] && shift
APP="$HOME/lernbuch"
IN="$APP/incoming"
THU="$HOME/lernbuch-thu"
BAN="$THU/ban"
DB_THU="lernbuch_staging"
MAU_LENH='^app:[a-z-]+( --[a-z-]+(=[A-Za-z0-9_./-]+)?)*$'
KQ=0

loi() { echo "✘ $*"; exit 1; }
don() {
  rm -rf "$BAN" "$THU/goc.sql.gz" "$THU/truoc.json" "$THU/sau.json"
  if [[ "$NAME" =~ ^[A-Za-z0-9._-]+$ ]] && [[ "$NAME" != *..* ]]; then rm -f "$IN/$NAME.tgz" "$IN/$NAME.dien-tap.env"; fi
}
trap don EXIT

[[ "$NAME" =~ ^[A-Za-z0-9._-]+$ ]] && [[ "$NAME" != *..* ]] || loi "Tên bản không hợp lệ"
# Kiểm mọi lệnh trước khi làm gì: chỉ lệnh app:..., tham số không có dấu cách hay ký tự đặc biệt
for l in "$@"; do
  [[ "$l" =~ $MAU_LENH ]] || loi "Lệnh không được nhận: $l (chỉ nhận dạng app:ten --co=gia-tri)"
done
[ -f "$IN/$NAME.tgz" ] || loi "Thiếu $NAME.tgz trong incoming"
[ -f "$IN/$NAME.dien-tap.env" ] || loi "Thiếu $NAME.dien-tap.env trong incoming"
[ -f "$APP/shared/.env" ] || loi "Web thật chưa có .env"

echo "== 1. Giải nén $NAME vào bản diễn tập"
rm -rf "$BAN" && mkdir -p "$BAN"
timeout 600 tar xzf "$IN/$NAME.tgz" -C "$BAN" || loi "Không giải nén được"
mkdir -p "$BAN/storage/app" "$BAN/storage/logs" "$BAN/storage/framework/cache" "$BAN/storage/framework/sessions" \
         "$BAN/storage/framework/views" "$BAN/bootstrap/cache"
# Cấu hình nhớ sẵn (nếu gói có) là của nơi đóng gói: bỏ, để bản thử đọc đúng .env của nó
rm -f "$BAN/bootstrap/cache/config.php" "$BAN"/bootstrap/cache/routes-*.php
cp "$IN/$NAME.dien-tap.env" "$BAN/.env" && chmod 600 "$BAN/.env"
KEY=$(grep -E '^APP_KEY=.+' "$APP/shared/.env" | head -1 | cut -d= -f2- || true)
[ -n "$KEY" ] || loi "Web thật chưa có APP_KEY"
sed -i "s|^APP_KEY=.*|APP_KEY=$KEY|" "$BAN/.env"
unset KEY

echo "== 2. Chốt: bản thử phải nối $DB_THU, khác database của web thật"
gia_tri() { grep -E "^$1=" "$2" | head -1 | cut -d= -f2- | tr -d "'\""; }
DB_ENV=$(gia_tri DB_DATABASE "$BAN/.env")
DB_THAT=$(gia_tri DB_DATABASE "$APP/shared/.env")
cd "$BAN" || loi "Không vào được bản thử"
DB_APP=$(php -r 'require "vendor/autoload.php"; $a = require "bootstrap/app.php"; $a->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap(); echo config("database.connections.".config("database.default").".database");' 2>/dev/null || true)
if [ "$DB_ENV" != "$DB_THU" ] || [ "$DB_APP" != "$DB_THU" ] || [ -z "$DB_THAT" ] || [ "$DB_THAT" = "$DB_THU" ]; then
  loi "Chốt sai: bản thử nối '${DB_APP:-?}' (.env: '${DB_ENV:-?}'), web thật nối '${DB_THAT:-?}'. Không chạy gì thêm."
fi
echo "✔ Bản thử nối $DB_THU, web thật nối database khác"

echo "== 3. Sao lưu database thật (bản đang chạy chỉ đọc, không ghi gì vào nó)"
php "$APP/current/artisan" app:sao-luu --ra="$THU/goc.sql.gz" -n || loi "Sao lưu database thật hỏng"

echo "== 4. Nạp bản sao vào $DB_THU"
php artisan db:wipe --force -n || loi "Không xoá được database thử"
php artisan app:nap-sao-luu "$THU/goc.sql.gz" --force -n || loi "Nạp bản sao hỏng"
php artisan app:dem-bang --json="$THU/truoc.json" -n >/dev/null || loi "Không đếm được bảng trước migration"

echo "== 5. Migration"
php artisan migrate:status -n --pending 2>/dev/null || php artisan migrate:status -n
BAT=$(date +%s)
if php artisan migrate --force -n; then
  echo "✔ Migration xong trong $(( $(date +%s) - BAT )) giây"
  MIGRATE=1
else
  echo "✘ Migration hỏng sau $(( $(date +%s) - BAT )) giây"
  MIGRATE=0; KQ=1
fi

echo "== 6. Lệnh"
if [ "$MIGRATE" = 1 ]; then
  for l in "$@"; do
    BAT=$(date +%s)
    # $l đã khớp MAU_LENH (không có dấu cách trong giá trị): tách từ ở đây là cố ý
    # shellcheck disable=SC2086
    if php artisan $l -n; then
      echo "✔ $l ($(( $(date +%s) - BAT )) giây)"
    else
      echo "✘ $l hỏng; bỏ các lệnh sau"; KQ=1; break
    fi
  done
else
  [ $# -gt 0 ] && echo "Bỏ qua $# lệnh vì migration hỏng"
fi

echo "== 7. Đếm bảng sau, gọi thử trang"
php artisan app:dem-bang --json="$THU/sau.json" --so-voi="$THU/truoc.json" -n || KQ=1
php artisan app:thu-trang -n || KQ=1

echo "== 8. Dung lượng database thử"
php artisan app:dung-luong -n 2>/dev/null | head -1 || true

if [ "$KQ" = 0 ]; then echo "✔ Diễn tập đạt: $NAME"; else echo "✘ Diễn tập không đạt: $NAME"; fi
exit "$KQ"
