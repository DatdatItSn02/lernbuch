#!/usr/bin/env bash
# Nạp một bản sao lưu database (.sql.gz của app:sao-luu) vào database của Lernbuch trên máy ảo, dùng khi chuyển máy chủ.
# Chạy bằng root trên máy ảo (workflow may-ao.yml làm việc này qua SSH):
#   sudo bash nap-database.sh /duong/dan/ban.sql.gz             database đang có bảng thì dừng, không đụng gì
#   sudo GHI_DE=co bash nap-database.sh /duong/dan/ban.sql.gz   thay hết bảng đang có (bản đang có được sao lưu trước)
#
# An toàn: bản sao lưu được nạp vào một database tạm trước; nạp xong và có bảng thì mới đổi sang database thật.
# File hỏng hay nạp dở thì database thật giữ nguyên. Không in dòng dữ liệu nào, chỉ in số đếm.
set -euo pipefail

TEP="${1:-}"
GHI_DE="${GHI_DE:-khong}"
DB=lernbuch_app
TAM=lernbuch_nap_tam
GIU=/root/lernbuch-truoc-khi-nap

dung() { echo "✘ $*" >&2; exit 1; }
dem_bang() { mariadb -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '$1' AND table_type = 'BASE TABLE'"; }

[ "$(id -u)" = 0 ] || dung "Phải chạy bằng root (sudo)"
[ -n "$TEP" ] && [ -f "$TEP" ] || dung "Không có file: ${TEP:-(chưa đưa)}"
[[ "$TEP" == *.sql.gz ]] || dung "File phải có đuôi .sql.gz"
gzip -t "$TEP" 2>/dev/null || dung "File không phải gzip lành: $(basename "$TEP")"
mariadb -e "SELECT 1" >/dev/null 2>&1 || dung "Không nối được MariaDB bằng root"
mariadb -N -e "SHOW DATABASES LIKE '$DB'" | grep -qx "$DB" || dung "Chưa có database $DB: chạy dung-may.sh trước"

CO=$(dem_bang "$DB")
if [ "$CO" -gt 0 ] && [ "$GHI_DE" != co ]; then
    echo "✘ Database $DB đang có $CO bảng: không nạp đè. Muốn thay hết thì chạy lại với GHI_DE=co (bản đang có sẽ được sao lưu trước)." >&2
    exit 2
fi

echo "== Nạp $(basename "$TEP") ($(du -h "$TEP" | cut -f1)) vào database tạm"
mariadb -e "DROP DATABASE IF EXISTS \`$TAM\`; CREATE DATABASE \`$TAM\` CHARACTER SET utf8mb4"
trap 'mariadb -e "DROP DATABASE IF EXISTS \`$TAM\`" >/dev/null 2>&1 || true' EXIT
if ! gunzip -c "$TEP" | mariadb --default-character-set=utf8mb4 "$TAM" 2>/tmp/nap-database.err; then
    echo "Lỗi của MariaDB (dòng đầu): $(head -1 /tmp/nap-database.err | cut -c1-200)" >&2
    rm -f /tmp/nap-database.err
    dung "Nạp vào database tạm không xong: database $DB giữ nguyên"
fi
rm -f /tmp/nap-database.err
MOI=$(dem_bang "$TAM")
[ "$MOI" -gt 0 ] || dung "Bản sao lưu không có bảng nào: database $DB giữ nguyên"
mariadb -N -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '$TAM' AND table_name = 'migrations'" | grep -qx 1 \
    || dung "Bản sao lưu không có bảng migrations (không phải database của Lernbuch): database $DB giữ nguyên"
echo "Bản sao lưu có $MOI bảng, $(mariadb -N -e "SELECT COUNT(*) FROM \`$TAM\`.migrations") migration đã chạy"

if [ "$CO" -gt 0 ]; then
    echo "== Sao lưu $CO bảng đang có trước khi thay (giữ 3 bản ở $GIU)"
    install -d -m 700 "$GIU"
    mariadb-dump --single-transaction --quick --no-tablespaces --skip-lock-tables --default-character-set=utf8mb4 "$DB" | gzip > "$GIU/$(date -u +%Y%m%d%H%M%S).sql.gz"
    ls -1t "$GIU"/*.sql.gz | tail -n +4 | xargs -r rm -f
fi

echo "== Đổi sang database $DB"
# Không có khoá ngoại, trigger hay view (quy ước của dự án), nên chuyển từng bảng bằng RENAME TABLE là đủ
{
    echo "SET FOREIGN_KEY_CHECKS = 0;"
    mariadb -N -e "SELECT CONCAT('DROP TABLE IF EXISTS \`$DB\`.\`', table_name, '\`;') FROM information_schema.tables WHERE table_schema = '$DB' AND table_type = 'BASE TABLE'"
    mariadb -N -e "SELECT CONCAT('RENAME TABLE \`$TAM\`.\`', table_name, '\` TO \`$DB\`.\`', table_name, '\`;') FROM information_schema.tables WHERE table_schema = '$TAM' AND table_type = 'BASE TABLE'"
} | mariadb

SAU=$(dem_bang "$DB")
[ "$SAU" = "$MOI" ] || dung "Sau khi đổi, database $DB có $SAU bảng, mong $MOI"
echo "✔ Đã nạp: database $DB có $SAU bảng, $(mariadb -N -e "SELECT COUNT(*) FROM \`$DB\`.migrations") migration đã chạy"
