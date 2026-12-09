#!/usr/bin/env bash
# Sao lưu ra ngoài alwaysdata (cổng mở bán 1.7): lấy bản sao lưu mới nhất trong storage/app/sao-luu của web thật qua SSH,
# kiểm gzip, mã hoá bằng gpg (AES256, mật khẩu đối xứng), giải mã thử và so sha256, xoá bản chưa mã hoá.
# Workflow sao-luu-ngoai.yml tải bản .gpg lên artifact (repo công khai: chỉ bản đã mã hoá rời khỏi runner).
# Luật như khoi_phuc.sh: không set -x; không in dữ liệu, chỉ in cỡ file và tuổi.
#
#   sao_luu_ngoai.sh                    cần SSH_USER, SSH_HOST, BACKUP_PASSPHRASE, KQ, RA (thư mục chứa bản .gpg)
#   sao_luu_ngoai.sh --tu-file <file>   không SSH (để test): dùng file .sql.gz có sẵn; tuổi tính theo giờ sửa file
set -uo pipefail
umask 077
TUOI_TOI_DA=26
KQ=${KQ:-/tmp/ket-qua}
RA=${RA:-/tmp/sao-luu-ngoai}
mkdir -p "$KQ" "$RA" /tmp/sln
DAT=1
CO=0
TUOI=""
NGAY=$(date -u +%Y%m%d)

ghi_json() {
    python3 - "$KQ/ket-qua.json" <<PY
import json, sys
from datetime import datetime, timezone
json.dump({'dat': bool($DAT), 'luc': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'ngay': '$NGAY', 'byte': int('${CO:-0}' or 0), 'tuoi_gio': (None if '$TUOI' == '' else float('$TUOI'))},
          open(sys.argv[1], 'w'), indent=2)
PY
}
dung() { echo "✘ $*"; DAT=0; ghi_json; exit 1; }

MK=$(mktemp /tmp/sln/mk.XXXXXX)
trap 'rm -f "$MK" /tmp/sln/goc.sql.gz /tmp/sln/thu.sql.gz' EXIT
chmod 600 "$MK"
[ -n "${BACKUP_PASSPHRASE:-}" ] || dung "Thiếu BACKUP_PASSPHRASE"
printf '%s' "$BACKUP_PASSPHRASE" > "$MK"

GOC=/tmp/sln/goc.sql.gz
if [ "${1:-}" = "--tu-file" ]; then
    [ -f "${2:-}" ] || dung "Không có file ${2:-}"
    cp "$2" "$GOC"
    LUC=$(stat -c %Y "$2")
else
    MOI=$(ssh "$SSH_USER@$SSH_HOST" 'ls -1t ~/lernbuch/shared/storage/app/sao-luu/*.sql.gz 2>/dev/null | head -1')
    [ -n "$MOI" ] || dung "Không có bản sao lưu nào trên máy chủ"
    LUC=$(ssh "$SSH_USER@$SSH_HOST" "stat -c %Y '$MOI'") || dung "Không đọc được giờ của bản sao lưu"
    scp -q "$SSH_USER@$SSH_HOST:$MOI" "$GOC" || dung "Tải bản sao lưu về hỏng"
fi
TUOI=$(python3 -c "import time; print(round((time.time() - $LUC) / 3600, 1))")
CO=$(stat -c %s "$GOC")

gzip -t "$GOC" 2>/dev/null || dung "Bản sao lưu không phải gzip hợp lệ"
RA_FILE="$RA/sao-luu-$NGAY.sql.gz.gpg"
gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-file "$MK" --symmetric --cipher-algo AES256 -o "$RA_FILE" "$GOC" \
    || dung "Mã hoá hỏng"
gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-file "$MK" -d -o /tmp/sln/thu.sql.gz "$RA_FILE" 2>/dev/null \
    || dung "Giải mã thử hỏng"
[ "$(sha256sum < "$GOC")" = "$(sha256sum < /tmp/sln/thu.sql.gz)" ] || dung "Giải mã ra khác bản gốc"
rm -f "$GOC" /tmp/sln/thu.sql.gz
echo "✔ Mã hoá và giải mã thử đúng băm; cỡ $(( CO / 1024 )) KB; bản sao lưu ${TUOI} giờ tuổi"

if python3 -c "import sys; sys.exit(0 if $TUOI <= $TUOI_TOI_DA else 1)"; then
    echo "✔ Bản sao lưu mới (dưới $TUOI_TOI_DA giờ)"
else
    echo "✘ Bản sao lưu cũ hơn $TUOI_TOI_DA giờ: lệnh app:sao-luu hằng ngày có chạy không?"
    DAT=0
fi
ghi_json
[ "$DAT" = 1 ]
