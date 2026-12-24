#!/usr/bin/env bash
# Chạy trên máy chủ (alwaysdata hay máy ảo dựng bằng deploy/may-ao/dung-may.sh). Dùng: remote-deploy.sh <tên-bản>
# Cần sẵn: ~/lernbuch/incoming/<tên-bản>.tgz và ~/lernbuch/incoming/<tên-bản>.env (từ workflow deploy).
# Sao lưu (khi có migration mới) rồi migration chạy trên bản mới trước khi đổi current: lỗi thì dừng, bản đang chạy giữ nguyên.
set -euo pipefail
NAME="$1"
APP="$HOME/lernbuch"
REL="$APP/releases/$NAME"
IN="$APP/incoming"

mkdir -p "$APP/releases" "$APP/shared/storage/app/public" "$APP/shared/storage/logs" \
         "$APP/shared/storage/framework/cache" "$APP/shared/storage/framework/sessions" "$APP/shared/storage/framework/views" \
         "$APP/shared/audio" "$APP/shared/anh-ngay" "$APP/shared/anh-tu"

php -r 'exit(version_compare(PHP_VERSION, "8.4.0", ">=") ? 0 : 1);' || {
  echo "Cần PHP 8.4 cho tài khoản alwaysdata (đang dùng $(php -r 'echo PHP_VERSION;'))"; exit 1; }

# Lỗi ở bất kỳ bước nào trước khi đổi current thì xoá bản dở dang, để lần quay lại sau không chọn nhầm nó
trap 'echo "✘ Deploy dừng, giữ nguyên bản đang chạy: $(basename "$(readlink -f "$APP/current")")"; rm -rf "$REL"' ERR

# Bản dở: mới hơn bản đang chạy mà chưa qua kiểm /up (deploy bị ngắt giữa chừng, hoặc hỏng /up rồi bị quay lại)
if [ -L "$APP/current" ]; then
  CUR=$(basename "$(readlink -f "$APP/current")")
  for r in $(ls -1 "$APP/releases" | sort); do
    if [[ "$r" > "$CUR" ]] && [ "$r" != "$NAME" ] && [ ! -f "$APP/releases/$r/.da-kiem" ]; then
      echo "Xoá bản dở: $r"
      rm -rf "${APP:?}/releases/$r"
    fi
  done
fi

echo "== Giải nén $NAME"
rm -rf "$REL" && mkdir -p "$REL"
timeout 600 tar xzf "$IN/$NAME.tgz" -C "$REL"
rm -rf "$REL/storage" && ln -s "$APP/shared/storage" "$REL/storage"
# Audio Piper: một thư mục dùng chung cho mọi bản (workflow audio chép file vào đó), web đọc thẳng ở /audio
mkdir -p "$REL/public" && ln -sfn "$APP/shared/audio" "$REL/public/audio"
# Ảnh mỗi ngày (giao diện L, đợt 3): file ảnh tải lên ở quản trị, dùng chung cho mọi bản, web đọc ở /anh-ngay
ln -sfn "$APP/shared/anh-ngay" "$REL/public/anh-ngay"
# Ảnh chụp thật cho thẻ từ (lệnh app:nap-anh-tu), web đọc ở /anh-tu
ln -sfn "$APP/shared/anh-tu" "$REL/public/anh-tu"

echo "== Cập nhật .env (giữ APP_KEY cũ)"
KEY=""
[ -f "$APP/shared/.env" ] && KEY=$(grep -E '^APP_KEY=.+' "$APP/shared/.env" | head -1 | cut -d= -f2- || true)
cp "$IN/$NAME.env" "$APP/shared/.env.new" && chmod 600 "$APP/shared/.env.new"
if [ -n "$KEY" ]; then
  sed -i "s|^APP_KEY=.*|APP_KEY=$KEY|" "$APP/shared/.env.new"
fi
mv -f "$APP/shared/.env.new" "$APP/shared/.env"
ln -sfn "$APP/shared/.env" "$REL/.env"
cd "$REL"
KHOA_MOI=""
if [ -z "$KEY" ]; then php artisan key:generate --force -n; KHOA_MOI=1; fi

# Có migration mới thì sao lưu database trước (storage/app/sao-luu, giữ 7 bản); sao lưu hỏng thì dừng, không migrate
echo "== Sao lưu database (khi có migration mới, giữ 7 bản)"
php artisan app:sao-luu --neu-co-migration --ten="$NAME" -n

echo "== Migration"
php artisan migrate --force -n

echo "== Dữ liệu khởi tạo (seed.sql: ngôn ngữ, khoá học, vai trò; chạy lại không nhân đôi, không đè chỗ đã sửa trong admin)"
php artisan db:seed --force -n

# Máy chủ vừa sinh APP_KEY (máy mới, database nạp từ máy cũ): mã xác thực hai bước mã hoá bằng khoá cũ không đọc được nữa,
# gỡ để các tài khoản đó còn đăng nhập được bằng mật khẩu. Lệnh hỏng thì vẫn deploy tiếp (chạy tay được sau).
if [ -n "$KHOA_MOI" ]; then
  echo "== APP_KEY mới: gỡ xác thực hai bước không còn giải mã được"
  php artisan app:don-ma-hoa-cu -n || echo "(bỏ qua: app:don-ma-hoa-cu không chạy được, chạy tay sau khi deploy)"
fi

echo "== Cache cấu hình, route, view"
php artisan optimize -n

echo "== Đổi current sang $NAME"
ln -sfn "$REL" "$APP/current.new" && mv -Tf "$APP/current.new" "$APP/current"
trap - ERR
php artisan queue:restart -n || true

# Gói Free chỉ có 1 GB, mỗi bản khoảng 120 MB: giữ 2 bản gần nhất, bản tốt gần nhất và bản vừa chạy trước (cổng beta)
echo "== Giữ 2 bản gần nhất (và luôn giữ bản tốt gần nhất, bản vừa chạy trước, để còn chỗ quay lại)"
TOT=$(ls -1 "$APP/releases" | sort -r | while read -r r; do [ -f "$APP/releases/$r/.da-kiem" ] && { echo "$r"; break; }; done || true)
ls -1 "$APP/releases" | sort | head -n -2 | while read -r r; do
  [ "$r" = "$TOT" ] || [ "$r" = "${CUR:-}" ] || rm -rf "${APP:?}/releases/$r"
done
rm -f "$IN/$NAME.tgz" "$IN/$NAME.env"

# Gói Free tính chung 1 GB cho file, mail và database: ghi cả ba để theo dõi (tools/tu-kiem đọc các dòng này)
echo "== Dung lượng (gói Free: 1 GB tính chung file, mail và database)"
# Máy chủ chậm thì du có thể chạy rất lâu: quá giờ thì bỏ hai dòng số (công cụ tự kiểm đọc số ở hai dòng này), vẫn xong
DU_TOI_DA="${DU_TOI_DA:-60}"
# du báo lỗi ở thư mục không đọc được nhưng vẫn in tổng; quá giờ thì không in gì
APP_DU=$(timeout "$DU_TOI_DA" du -sh "$APP" 2>/dev/null | cut -f1 || true)
NHA_DU=""
[ -n "$APP_DU" ] && NHA_DU=$(timeout "$DU_TOI_DA" du -sh "$HOME" 2>/dev/null | cut -f1 || true)
if [ -n "$APP_DU" ] && [ -n "$NHA_DU" ]; then
  echo "Thư mục app: $APP_DU"
  echo "Cả thư mục nhà: $NHA_DU"
else
  echo "Chưa đo được dung lượng (quá $DU_TOI_DA giây)"
fi
php artisan app:dung-luong -n 2>/dev/null || true
echo "Xong: $NAME"
