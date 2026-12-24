#!/usr/bin/env bash
# Dựng một máy ảo Ubuntu thành máy chủ của Lernbuch (thay alwaysdata): Apache + PHP-FPM 8.4 + MariaDB, người dùng
# lernbuch (không có sudo) giữ app ở ~/lernbuch đúng cách sắp xếp mà deploy/remote-deploy.sh đang dùng, hai tác vụ mỗi phút
# (lịch và hàng đợi) như trên alwaysdata, tường lửa, tự cập nhật bảo mật, chứng chỉ HTTPS của Let's Encrypt.
#
# Chạy bằng root trên máy ảo (workflow may-ao.yml làm việc này qua SSH):
#   sudo TEN_MIEN=34-1-2-3.sslip.io HTTPS=co bash dung-may.sh
# Chạy lại bao nhiêu lần cũng được: việc đã làm thì bỏ qua, cấu hình thì ghi lại cho đúng.
#
# Biến:
#   TEN_MIEN     tên của web (bắt buộc), vd 34-1-2-3.sslip.io hay tên miền riêng đã trỏ về máy này
#   HTTPS        co (mặc định): xin chứng chỉ Let's Encrypt và chuyển http sang https; khong: chỉ http (máy thử)
#   TEP_MAT_KHAU file chứa mật khẩu database (mặc định /root/.lernbuch-db); có thì đặt mật khẩu rồi xoá file.
#                Không có file: giữ mật khẩu đang có (lần chạy đầu thì bắt buộc phải có).
#   QUAN_TRI     người dùng quản trị đang SSH vào (mặc định: SUDO_USER); khoá SSH của người này được chép cho lernbuch
#   PHP_BAN      bản PHP (mặc định 8.4, đúng bản CI kiểm và deploy đòi)
# Không in mật khẩu, không ghi mật khẩu vào dòng lệnh.
set -euo pipefail

TEN_MIEN="${TEN_MIEN:-}"
HTTPS="${HTTPS:-co}"
TEP_MAT_KHAU="${TEP_MAT_KHAU:-/root/.lernbuch-db}"
QUAN_TRI="${QUAN_TRI:-${SUDO_USER:-}}"
PHP_BAN="${PHP_BAN:-8.4}"
NGUOI=lernbuch
NHA="/home/$NGUOI"
APP="$NHA/lernbuch"
DB=lernbuch_app

buoc() { echo; echo "== $*"; }
dung() { echo "✘ $*" >&2; exit 1; }

[ "$(id -u)" = 0 ] || dung "Phải chạy bằng root (sudo)"
[ -n "$TEN_MIEN" ] || dung "Thiếu TEN_MIEN"
[[ "$TEN_MIEN" =~ ^[A-Za-z0-9]([A-Za-z0-9.-]{0,251}[A-Za-z0-9])?$ ]] || dung "TEN_MIEN không hợp lệ: $TEN_MIEN"
[ "$HTTPS" = co ] || [ "$HTTPS" = khong ] || dung "HTTPS phải là co hay khong"
# shellcheck disable=SC1091
. /etc/os-release
[ "${ID:-}" = ubuntu ] || dung "Script này viết cho Ubuntu (máy đang chạy ${PRETTY_NAME:-không rõ})"
export DEBIAN_FRONTEND=noninteractive
# Máy ảo vừa bật thường đang tự cập nhật gói (apt-daily, unattended-upgrades): chờ nó nhả khoá của dpkg tối đa 15 phút
APT=(apt-get -y -q -o DPkg::Lock::Timeout=900 -o Dpkg::Options::=--force-confdef -o Dpkg::Options::=--force-confold)
# Khoá của danh sách gói thì apt không tự chờ: thử lại vài lần
apt_update() {
    local i
    for i in 1 2 3 4 5 6 7 8 9; do
        "${APT[@]}" update && return 0
        echo "(apt đang bận hoặc mạng chưa sẵn: chờ 20 giây rồi thử lại, lần $i)"
        sleep 20
    done
    return 1
}

buoc "Máy: ${PRETTY_NAME}, $(nproc) nhân, $(awk '/MemTotal/ {printf "%d MB RAM", $2/1024}' /proc/meminfo), đĩa còn $(df -h / | awk 'NR==2 {print $4}')"

buoc "Vùng nhớ tráo đổi (máy dưới 4 GB RAM cần để MariaDB và PHP không bị hệ điều hành tắt)"
if [ "$(awk '/MemTotal/ {print int($2/1024)}' /proc/meminfo)" -lt 3900 ] && [ "$(swapon --noheadings | wc -l)" = 0 ]; then
    if [ ! -f /swapfile ]; then
        fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048 status=none
        chmod 600 /swapfile
        mkswap /swapfile >/dev/null
    fi
    swapon /swapfile
    grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
    echo 'vm.swappiness=10' > /etc/sysctl.d/60-lernbuch.conf
    sysctl -q -p /etc/sysctl.d/60-lernbuch.conf || true
    echo "Đã bật 2 GB"
else
    echo "Không cần hoặc đã có: $(swapon --noheadings --show=NAME,SIZE | tr '\n' ' ')"
fi

buoc "Gói hệ thống"
# Lần bật đầu tiên của máy ảo: chờ cloud-init của nhà cung cấp làm xong phần của nó rồi mới cài gói
if command -v cloud-init >/dev/null 2>&1; then timeout 300 cloud-init status --wait >/dev/null 2>&1 || true; fi
apt_update
"${APT[@]}" install ca-certificates curl gnupg lsb-release software-properties-common acl unzip cron
if ! apt-cache show "php${PHP_BAN}-fpm" >/dev/null 2>&1; then
    # Ubuntu 24.04 chỉ có PHP 8.3: lấy 8.4 từ kho ondrej/php (kho PHP quen dùng của Debian và Ubuntu)
    add-apt-repository -y ppa:ondrej/php
    apt_update
fi
"${APT[@]}" install apache2 mariadb-server mariadb-client \
    "php${PHP_BAN}-fpm" "php${PHP_BAN}-cli" "php${PHP_BAN}-mysql" "php${PHP_BAN}-sqlite3" "php${PHP_BAN}-mbstring" \
    "php${PHP_BAN}-intl" "php${PHP_BAN}-zip" "php${PHP_BAN}-bcmath" "php${PHP_BAN}-gd" "php${PHP_BAN}-curl" "php${PHP_BAN}-xml" \
    ufw fail2ban unattended-upgrades
[ "$HTTPS" = co ] && "${APT[@]}" install certbot python3-certbot-apache
update-alternatives --set php "/usr/bin/php${PHP_BAN}" >/dev/null
php -r 'exit(version_compare(PHP_VERSION, "8.4.0", ">=") ? 0 : 1);' || dung "Lệnh php không phải 8.4 trở lên: $(php -r 'echo PHP_VERSION;')"
echo "PHP $(php -r 'echo PHP_VERSION;'), $(mariadb --version | awk '{print $1, $5}' | tr -d ','), $(apache2 -v | head -1 | awk '{print $3}')"

buoc "Người dùng $NGUOI (giữ app, chạy PHP; không có sudo)"
id "$NGUOI" >/dev/null 2>&1 || useradd -m -s /bin/bash "$NGUOI"
# Người dùng quản trị của máy ảo có thể được nhà cung cấp cho sudo; lernbuch thì không bao giờ
gpasswd -d "$NGUOI" sudo >/dev/null 2>&1 || true
gpasswd -d "$NGUOI" google-sudoers >/dev/null 2>&1 || true
install -d -m 700 -o "$NGUOI" -g "$NGUOI" "$NHA/.ssh"
if [ -n "$QUAN_TRI" ] && [ "$QUAN_TRI" != root ] && [ -s "$(getent passwd "$QUAN_TRI" | cut -d: -f6)/.ssh/authorized_keys" ]; then
    # Cùng khoá SSH của người quản trị (secret MAY_AO_SSH_KEY): deploy vào bằng lernbuch, dựng máy vào bằng người quản trị
    install -m 600 -o "$NGUOI" -g "$NGUOI" "$(getent passwd "$QUAN_TRI" | cut -d: -f6)/.ssh/authorized_keys" "$NHA/.ssh/authorized_keys"
    echo "Đã chép $(grep -c . "$NHA/.ssh/authorized_keys") khoá SSH của $QUAN_TRI"
elif [ ! -s "$NHA/.ssh/authorized_keys" ]; then
    echo "Chưa có khoá SSH cho $NGUOI (không biết người quản trị): tự chép vào $NHA/.ssh/authorized_keys"
fi
# Apache (www-data) phải đi qua được thư mục nhà để đọc file tĩnh; chỉ nhóm lernbuch, không mở cho mọi người
usermod -aG "$NGUOI" www-data
chmod 750 "$NHA"
for d in "$APP" "$APP/releases" "$APP/shared" "$APP/incoming" "$APP/bin"; do install -d -m 755 -o "$NGUOI" -g "$NGUOI" "$d"; done
chmod 700 "$APP/incoming"

buoc "MariaDB: database $DB"
systemctl enable --now mariadb >/dev/null
cat > /etc/mysql/mariadb.conf.d/60-lernbuch.cnf <<'CNF'
# Lernbuch: máy nhỏ (1 đến 4 GB RAM), chỉ nghe trên máy này
[mysqld]
bind-address = 127.0.0.1
innodb_buffer_pool_size = 256M
max_connections = 60
character-set-server = utf8mb4
CNF
systemctl restart mariadb
mariadb -e "CREATE DATABASE IF NOT EXISTS \`$DB\` CHARACTER SET utf8mb4"
CO_NGUOI=$(mariadb -N -e "SELECT COUNT(*) FROM mysql.user WHERE User = '$DB'")
if [ -s "$TEP_MAT_KHAU" ]; then
    MK=$(tr -d '\r\n' < "$TEP_MAT_KHAU")
    # Mật khẩu đi vào .env nguyên văn (deploy điền DB_PASSWORD không bọc nháy): chỉ nhận chữ và số để khỏi hỏng cả hai nơi
    [[ "$MK" =~ ^[A-Za-z0-9]{16,128}$ ]] || { rm -f "$TEP_MAT_KHAU"; dung "Mật khẩu database phải từ 16 ký tự, chỉ gồm chữ và số (secret MAY_AO_DB_PASSWORD)"; }
    for may in localhost 127.0.0.1; do
        mariadb -e "CREATE USER IF NOT EXISTS '$DB'@'$may' IDENTIFIED BY '$MK'; ALTER USER '$DB'@'$may' IDENTIFIED BY '$MK'; GRANT ALL PRIVILEGES ON \`$DB\`.* TO '$DB'@'$may';"
    done
    mariadb -e "FLUSH PRIVILEGES"
    unset MK
    rm -f "$TEP_MAT_KHAU"
    echo "Đã đặt mật khẩu cho người dùng database $DB"
elif [ "$CO_NGUOI" = 0 ]; then
    dung "Chưa có người dùng database và không có file mật khẩu ($TEP_MAT_KHAU)"
else
    echo "Giữ mật khẩu database đang có"
fi
echo "Số bảng đang có: $(mariadb -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '$DB'")"

buoc "PHP-FPM: nhóm tiến trình chạy bằng $NGUOI"
cat > "/etc/php/${PHP_BAN}/fpm/pool.d/lernbuch.conf" <<CONF
; Lernbuch: PHP chạy bằng chính người giữ file (như alwaysdata), Apache nối vào qua socket
[lernbuch]
user = $NGUOI
group = $NGUOI
listen = /run/php/lernbuch.sock
listen.owner = www-data
listen.group = www-data
listen.mode = 0660
pm = dynamic
pm.max_children = 8
pm.start_servers = 2
pm.min_spare_servers = 1
pm.max_spare_servers = 3
pm.max_requests = 500
php_admin_value[memory_limit] = 256M
php_admin_value[upload_max_filesize] = 32M
php_admin_value[post_max_size] = 34M
php_admin_value[max_execution_time] = 60
php_admin_value[opcache.enable] = 1
php_admin_value[expose_php] = 0
CONF
# Mọi tiến trình PHP-FPM dùng chung một vùng opcache, cấp lúc khởi động: cỡ vùng đó phải đặt ở php.ini (đặt trong nhóm
# tiến trình thì không có tác dụng). Hai dòng cuối giống ô php.ini của site trên alwaysdata (docs/huong-dan-alwaysdata.md):
# deploy đổi symlink current sang bản mới; thiếu hai dòng này PHP chạy tiếp code của bản cũ vì nó nhớ current trỏ vào đâu,
# và workflow deploy không thấy bản mới sau 240 giây nên tự quay lại.
cat > "/etc/php/${PHP_BAN}/fpm/conf.d/60-lernbuch.ini" <<'INI'
; Lernbuch (deploy/may-ao/dung-may.sh ghi file này)
opcache.memory_consumption = 192
opcache.max_accelerated_files = 30000
opcache.interned_strings_buffer = 16
opcache.revalidate_path = 1
realpath_cache_ttl = 1
INI
# Nhóm www mặc định không dùng tới: tắt cho đỡ tốn RAM (đổi tên, cập nhật gói không ghi đè)
[ -f "/etc/php/${PHP_BAN}/fpm/pool.d/www.conf" ] && mv -f "/etc/php/${PHP_BAN}/fpm/pool.d/www.conf" "/etc/php/${PHP_BAN}/fpm/pool.d/www.conf.tat"
"php-fpm${PHP_BAN}" -t 2>&1 | tail -1
systemctl enable "php${PHP_BAN}-fpm" >/dev/null
systemctl restart "php${PHP_BAN}-fpm"

buoc "Apache: site $TEN_MIEN trỏ vào $APP/current/public"
a2enmod -q rewrite proxy proxy_fcgi setenvif headers ssl http2 deflate expires >/dev/null
cat > /etc/apache2/conf-available/lernbuch-chung.conf <<'CONF'
ServerTokens Prod
ServerSignature Off
TraceEnable Off
CONF
a2enconf -q lernbuch-chung >/dev/null
cat > /etc/apache2/sites-available/lernbuch.conf <<CONF
# Lernbuch (deploy/may-ao/dung-may.sh ghi file này; certbot thêm bản :443 vào lernbuch-le-ssl.conf)
<VirtualHost *:80>
    ServerName $TEN_MIEN
    DocumentRoot $APP/current/public
    <Directory $APP/current/public>
        Options FollowSymLinks
        AllowOverride All
        Require all granted
    </Directory>
    <FilesMatch "\.php$">
        SetHandler "proxy:unix:/run/php/lernbuch.sock|fcgi://lernbuch"
    </FilesMatch>
    # File build của Vite có mã băm trong tên: cho trình duyệt giữ lâu
    <LocationMatch "^/build/assets/">
        Header set Cache-Control "public, max-age=31536000, immutable"
    </LocationMatch>
    AddOutputFilterByType DEFLATE text/html text/css application/javascript application/json image/svg+xml text/plain
    ErrorLog \${APACHE_LOG_DIR}/lernbuch-error.log
    CustomLog \${APACHE_LOG_DIR}/lernbuch-access.log combined
</VirtualHost>
CONF
a2dissite -q 000-default >/dev/null 2>&1 || true
a2ensite -q lernbuch >/dev/null
apache2ctl configtest 2>&1 | tail -1
systemctl enable apache2 >/dev/null
systemctl restart apache2

buoc "Hai tác vụ mỗi phút: lịch và hàng đợi (như trên alwaysdata)"
cat > /etc/cron.d/lernbuch <<CRON
# Lernbuch (deploy/may-ao/dung-may.sh ghi file này). Chưa deploy lần nào thì hai dòng tự bỏ qua.
# Worker chạy sau lịch 15 giây: cron bật cả hai cùng một giây, worker mà xong trước khi lịch kịp đưa việc của phút đó
# vào hàng đợi thì việc nằm chờ sang phút sau, và /up/nhip (cần 8 nhịp trong 10 phút) chỉ đếm được chừng 6.
PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
* * * * * $NGUOI [ -f $APP/current/artisan ] && php $APP/current/artisan schedule:run >/dev/null 2>&1
* * * * * $NGUOI sleep 15; [ -f $APP/current/artisan ] && php $APP/current/artisan queue:work --stop-when-empty --tries=3 --max-time=40 --memory=96 >/dev/null 2>&1
CRON
chmod 644 /etc/cron.d/lernbuch
systemctl enable --now cron >/dev/null

buoc "Tường lửa: chỉ mở SSH, 80, 443"
ufw allow OpenSSH >/dev/null
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw --force enable >/dev/null
ufw status | sed -n '1,12p'

buoc "Tự cập nhật bảo mật, chặn dò mật khẩu SSH"
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'CONF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
CONF
systemctl enable --now unattended-upgrades >/dev/null 2>&1 || true
systemctl enable --now fail2ban >/dev/null 2>&1 || true
# Chỉ vào bằng khoá SSH, không vào bằng mật khẩu, không cho root vào thẳng
if [ -d /etc/ssh/sshd_config.d ] && command -v sshd >/dev/null; then
    cat > /etc/ssh/sshd_config.d/60-lernbuch.conf <<'CONF'
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
CONF
    if sshd -t; then
        systemctl reload ssh 2>/dev/null || systemctl reload sshd 2>/dev/null || true
    else
        rm -f /etc/ssh/sshd_config.d/60-lernbuch.conf
        echo "Bỏ qua cấu hình SSH (sshd -t không đạt)"
    fi
fi

if [ "$HTTPS" = co ]; then
    buoc "Chứng chỉ HTTPS của Let's Encrypt cho $TEN_MIEN"
    # Chưa có bản nào được deploy thì thư mục public chưa có: certbot vẫn xác minh được qua Apache
    if certbot --apache -d "$TEN_MIEN" --non-interactive --agree-tos --register-unsafely-without-email --redirect --keep-until-expiring; then
        systemctl enable --now certbot.timer >/dev/null 2>&1 || true
        echo "✔ Có chứng chỉ, tự gia hạn bằng certbot.timer"
    else
        echo "✘ Chưa xin được chứng chỉ cho $TEN_MIEN: web tạm chạy http. Kiểm tên có trỏ về máy này và cổng 80 đã mở chưa, rồi chạy lại."
        KHONG_HTTPS=1
    fi
fi

buoc "Kết quả"
echo "Người dùng app: $NGUOI (nhà $NHA, app ở $APP)"
echo "Database: $DB trên 127.0.0.1:3306, người dùng $DB"
echo "Web: $([ "$HTTPS" = co ] && [ -z "${KHONG_HTTPS:-}" ] && echo https || echo http)://$TEN_MIEN"
DV=$(systemctl is-active apache2 "php${PHP_BAN}-fpm" mariadb cron | paste -sd' ' || true)
echo "Dịch vụ (apache2, php-fpm, mariadb, cron): $DV"
[ "$DV" = "active active active active" ] || dung "Có dịch vụ chưa chạy"
[ -z "${KHONG_HTTPS:-}" ] || exit 3
echo "✔ Dựng máy xong"
