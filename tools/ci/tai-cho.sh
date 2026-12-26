#!/usr/bin/env bash
# Chạy đủ test ngay trong môi trường Linux của Claude, khỏi chờ CI (docs/huong-dan-lam-viec.md mục 3). Không cần Docker, không đọc
# và không ghi file .env: mọi cấu hình là biến môi trường của script này.
#
#   bash tools/ci/tai-cho.sh dung               # một lần cho mỗi máy: dịch PHP 8.4, cài MariaDB, gói composer (10 đến 15 phút)
#   bash tools/ci/tai-cho.sh pest [file …]      # Pest; không ghi file nào thì chạy hết (khoảng 5 phút)
#   bash tools/ci/tai-cho.sh php                # Pint, Larastan (20 giây)
#   bash tools/ci/tai-cho.sh nap                # dựng lại database cho test trình duyệt, đúng các lệnh của web-checks.sh (30 giây)
#   bash tools/ci/tai-cho.sh e2e [tham số …]    # Playwright, ví dụ: e2e trang-chu.spec.ts -g "bảng giá"; nhớ npx vite build trước
#   bash tools/ci/tai-cho.sh lenh <lệnh …>      # chạy một lệnh với cấu hình của database test trình duyệt, ví dụ: lenh php artisan tinker
#   bash tools/ci/tai-cho.sh tat                # tắt database
#
# CI vẫn là chỗ quyết định: ở đây là MariaDB 10.11 (như máy chủ thật), CI là 11.4 và chạy thêm các bước so cấu trúc database.
set -euo pipefail
cd "$(dirname "$0")/../.."

NHA="${TAI_CHO:-/tmp/lernbuch-tai-cho}"   # dữ liệu database, log, file tạm
PHP84="${PHP84:-/opt/php84}"
PHP_BAN=8.4.28
CONG=3316
mkdir -p "$NHA"

export PATH="$PHP84/bin:$PATH"
export APP_ENV=local APP_DEBUG=true APP_NAME=Lernbuch APP_LOCALE=vi SESSION_DRIVER=database QUEUE_CONNECTION=sync MAIL_MAILER=log LOG_CHANNEL=single
export DB_CONNECTION=mariadb DB_HOST=127.0.0.1 DB_PORT=$CONG DB_USERNAME=root DB_PASSWORD=root
export PRON_DRIVER=fake SUB_DRIVER=fake AI_DRIVER=fake CHEP_NGAY=true SEPAY_WEBHOOK_SECRET=khoa-gia-cua-ci

sql() { mariadb --no-defaults -h127.0.0.1 -P"$CONG" -uroot -proot "$@"; }

khoa() { # khoá giả cho phiên và mã hoá, chỉ dùng ở đây
    [ -s "$NHA/khoa" ] || php -r 'echo "base64:".base64_encode(random_bytes(32));' > "$NHA/khoa"
    APP_KEY="$(cat "$NHA/khoa")"
    export APP_KEY
}

may() { # bật database, chờ tới khi trả lời
    [ -x "$PHP84/bin/php" ] && [ -d vendor ] || { echo "Chưa dựng: bash tools/ci/tai-cho.sh dung" >&2; exit 2; }
    khoa
    if ! sql -e 'SELECT 1' > /dev/null 2>&1; then
        if [ ! -d "$NHA/db/mysql" ]; then
            install -d -o mysql -g mysql "$NHA/db"
            mariadb-install-db --no-defaults --user=mysql --datadir="$NHA/db" --auth-root-authentication-method=normal > "$NHA/db.log" 2>&1
            moi=1
        fi
        setsid mariadbd --no-defaults --user=mysql --datadir="$NHA/db" --port="$CONG" --bind-address=127.0.0.1 --socket="$NHA/db/s.sock" --pid-file="$NHA/db/pid" \
            --innodb-buffer-pool-size=512M --innodb-flush-log-at-trx-commit=0 --skip-log-bin --character-set-server=utf8mb4 --max-allowed-packet=64M >> "$NHA/db.log" 2>&1 < /dev/null &
        for _ in $(seq 60); do [ -S "$NHA/db/s.sock" ] && break; sleep 0.5; done
        [ -z "${moi:-}" ] || mariadb --no-defaults -S "$NHA/db/s.sock" -uroot -e "ALTER USER 'root'@'localhost' IDENTIFIED BY 'root'; CREATE USER IF NOT EXISTS 'root'@'127.0.0.1' IDENTIFIED BY 'root'; GRANT ALL ON *.* TO 'root'@'127.0.0.1' WITH GRANT OPTION"
    fi
    sql -e "CREATE DATABASE IF NOT EXISTS lernbuch_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci; CREATE DATABASE IF NOT EXISTS lernbuch_e2e CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
}

moi_truong_e2e() { # như job web của CI, trừ nhớ đệm: để trong database cho khỏi lẫn với web đang chạy trên cùng thư mục
    export DB_DATABASE=lernbuch_e2e APP_URL=http://127.0.0.1:8002 E2E_PORT=8002 CACHE_STORE=database API_MOI_PHUT=5000 CONG_KHAI_MOI_PHUT=5000
    # Môi trường của Claude có sẵn Chromium khác số hiệu với bản Playwright đòi: nối tên thư mục là chạy được
    if [ -d /opt/pw-browsers ]; then
        mkdir -p "$NHA/trinh-duyet"
        for loai in chromium chromium-headless-shell; do
            so=$(node -p "require('./node_modules/playwright-core/browsers.json').browsers.find((b) => b.name === '$loai').revision")
            co=$(ls -d /opt/pw-browsers/"${loai//-/_}"-[0-9]* | sort -V | tail -1)
            ln -sfn "$co" "$NHA/trinh-duyet/${loai//-/_}-$so"
        done
        export PLAYWRIGHT_BROWSERS_PATH="$NHA/trinh-duyet"
    fi
}

viec="${1:-}"
shift || true
case "$viec" in
    dung)
        export DEBIAN_FRONTEND=noninteractive
        apt-get update -q > "$NHA/apt.log" 2>&1 || true
        apt-get install -y -q mariadb-server build-essential autoconf bison re2c pkg-config libxml2-dev libssl-dev libicu-dev libcurl4-openssl-dev libzip-dev libpng-dev \
            libjpeg-dev libwebp-dev libfreetype-dev libonig-dev libsqlite3-dev libsodium-dev zlib1g-dev >> "$NHA/apt.log" 2>&1
        if [ ! -x "$PHP84/bin/php" ]; then
            echo "Dịch PHP $PHP_BAN vào $PHP84 (log: $NHA/php.log)"
            rm -rf "$NHA/php-src" && mkdir -p "$NHA/php-src"
            curl -fsSL "https://github.com/php/php-src/archive/refs/tags/php-$PHP_BAN.tar.gz" | tar -xz -C "$NHA/php-src" --strip-components=1
            (
                cd "$NHA/php-src"
                ./buildconf --force
                ./configure --prefix="$PHP84" --enable-mbstring --enable-intl --enable-bcmath --enable-pcntl --enable-sockets --enable-exif --enable-calendar --enable-gd --with-jpeg \
                    --with-webp --with-freetype --with-openssl --with-curl --with-zip --with-zlib --with-sodium --with-mysqli=mysqlnd --with-pdo-mysql=mysqlnd --with-pdo-sqlite \
                    --disable-cgi --disable-phpdbg --enable-cli
                make -j"$(nproc)"
                make install
            ) > "$NHA/php.log" 2>&1
            printf 'memory_limit=1536M\nzend_extension=opcache\nopcache.enable=1\nopcache.enable_cli=0\nopcache.revalidate_freq=0\nupload_max_filesize=64M\npost_max_size=64M\ndate.timezone=UTC\n' > "$PHP84/lib/php.ini"
            rm -rf "$NHA/php-src"
        fi
        khoa
        php "$(command -v composer)" install --no-interaction --prefer-dist --no-progress
        [ -d node_modules ] || npm ci --no-audit --no-fund
        may
        echo "Xong: $(php -r 'echo PHP_VERSION;'), $(sql -N -e 'SELECT VERSION()')"
        ;;
    may) may ;;
    pest)
        may
        DB_DATABASE=lernbuch_test APP_ENV=testing CACHE_STORE=array SESSION_DRIVER=array APP_URL=http://localhost vendor/bin/pest "$@" --colors=never
        ;;
    php)
        may
        vendor/bin/pint --test
        vendor/bin/phpstan analyse --no-progress --memory-limit=1G
        ;;
    nap)
        may
        moi_truong_e2e
        # Lấy đúng dây lệnh của CI: thêm bước nạp ở web-checks.sh thì ở đây cũng có
        lenh=$(sed -n 's/^step "Database cho test trình duyệt.*" bash -c "\(.*\)"$/\1/p' .github/scripts/web-checks.sh)
        [ -n "$lenh" ] || { echo "Không thấy bước nạp database trong web-checks.sh" >&2; exit 2; }
        sql -e "DROP DATABASE lernbuch_e2e; CREATE DATABASE lernbuch_e2e CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
        bash -c "$lenh" > "$NHA/nap.log" 2>&1 || { tail -20 "$NHA/nap.log"; exit 1; }
        echo "Đã nạp lernbuch_e2e"
        ;;
    e2e)
        may
        moi_truong_e2e
        [ "$(sql -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='lernbuch_e2e'")" -gt 0 ] || bash "$0" nap
        npx playwright test "$@"
        ;;
    lenh)
        may
        moi_truong_e2e
        "$@"
        ;;
    tat) [ ! -f "$NHA/db/pid" ] || kill "$(cat "$NHA/db/pid")" ;;
    *) sed -n '2,15p' "$0"; exit 2 ;;
esac
