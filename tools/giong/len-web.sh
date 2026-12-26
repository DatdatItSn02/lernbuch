#!/usr/bin/env bash
# Đưa file giọng Lernbuch lên máy chủ web, ghi vào media_assets, bật hay tắt bộ giọng (docs/viec-giong-lernbuch.md mục 7).
# Workflow giong-doc chạy script này với web thật (qua SSH); workflow may-ao-thu chạy đúng nó trên máy thử.
#
#   MAY="ssh lernbuch@máy" SITE_URL=https://… tools/giong/len-web.sh <việc>
#     chep <thư mục>  giải nén mọi giong-*.tar trong thư mục vào ~/lernbuch/shared/audio (chỉ thêm, đè file cùng tên)
#     ghi <thư mục>   gộp mọi manifest-*.jsonl trong thư mục (thư mục con xếp theo tên, sau đè trước), kiểm từng file trên máy chủ
#                     đúng số byte, rồi ghi vào media_assets
#     bat | tat       đặt hay bỏ file đánh dấu bo-giong.json, rồi xem trang app có bật theo không. Không xoá file giọng nào
#     thu             gọi một file giọng qua web
# CURL_THEM: tuỳ chọn thêm cho curl (máy thử không có tên miền).
set -euo pipefail
GOC=$(cd "$(dirname "$0")" && pwd)
: "${MAY:?thiếu MAY: lệnh chạy trên máy chủ, ví dụ ssh lernbuch@máy}"
viec=${1:?thiếu việc: chep, ghi, bat, tat, thu}

# shellcheck disable=SC2086 # MAY là cả lệnh kèm tham số
may() { $MAY "$1"; }
# shellcheck disable=SC2086
goi() { curl -sS --max-time 30 ${CURL_THEM:-} "$@"; }

chep() {
  may 'mkdir -p ~/lernbuch/shared/audio' < /dev/null
  local n=0 t
  while IFS= read -r t; do
    may 'tar xf - -C ~/lernbuch/shared/audio --no-same-owner --no-same-permissions' < "$t"
    echo "✔ Đã chép $(basename "$t") ($(tar tf "$t" | grep -c '\.mp3$') file)"
    n=$((n + 1))
  done < <(find "$1" -name 'giong-*.tar' | sort -V)
  [ "$n" -gt 0 ] || { echo "✘ Không thấy giong-*.tar nào trong $1"; exit 1; }
}

ghi() {
  local tam thieu
  tam=$(mktemp -d)
  python3 "$GOC/tong_ket.py" "$1" --ra "$tam"
  jq -c '{hash, path, text, voice, speed, bytes, duration_ms}' "$tam/manifest.jsonl" > "$tam/gui.jsonl"
  [ -s "$tam/gui.jsonl" ] || { echo "✘ Không có dòng manifest nào trong $1"; exit 1; }
  # Mọi file trong manifest phải có trên máy chủ, đúng số byte; thiếu thì chưa ghi gì vào database
  jq -r '"\(.bytes) \(.path)"' "$tam/gui.jsonl" | LC_ALL=C sort > "$tam/can.txt"
  may 'cd ~/lernbuch/shared/audio && find st3-* -name "*.mp3" -printf "%s %p\n"' < /dev/null | LC_ALL=C sort > "$tam/co.txt"
  LC_ALL=C comm -23 "$tam/can.txt" "$tam/co.txt" > "$tam/thieu.txt"
  thieu=$(wc -l < "$tam/thieu.txt")
  if [ "$thieu" != 0 ]; then
    echo "✘ Thiếu hay khác cỡ $thieu file so với manifest: chưa ghi vào database"
    head -5 "$tam/thieu.txt"
    exit 1
  fi
  may 'mkdir -p ~/lernbuch/incoming && cat > ~/lernbuch/incoming/giong-manifest.jsonl' < "$tam/gui.jsonl"
  may 'set -e
    cd ~/lernbuch
    php current/artisan app:audio-dang-ky incoming/giong-manifest.jsonl -n
    rm -f incoming/giong-manifest.jsonl
    echo "✔ Máy chủ có $(find shared/audio/st3-* -name "*.mp3" | wc -l) file giọng Lernbuch; cả thư mục audio $(du -sh shared/audio | cut -f1); ổ đĩa: $(df -h ~ | tail -1)"' < /dev/null
  rm -rf "$tam"
}

# Trang app có thẻ giong-doc hay không phải đúng với việc vừa làm
xem_the() {
  local co
  co=$(goi "${SITE_URL:?thiếu SITE_URL}/app/hom-nay" | grep -c 'name="giong-doc"' || true)
  if [ "$co" = "$1" ]; then echo "✔ Trang app: $([ "$1" = 1 ] && echo đang || echo không) dùng giọng Lernbuch"; else echo "✘ Trang app có $co thẻ giong-doc, mong $1"; exit 1; fi
}

bat() {
  may 'cd ~/lernbuch/shared/audio && n=$(find st3-f4 -name "*.mp3" 2>/dev/null | wc -l) && if [ "$n" -gt 0 ]; then
      printf "{\"giong\":\"st3\",\"so_file\":%s,\"luc\":%s}\n" "$(find st3-* -name "*.mp3" | wc -l)" "$(date +%s)" > bo-giong.json.moi && mv bo-giong.json.moi bo-giong.json && echo "✔ Đã bật giọng Lernbuch: $(cat bo-giong.json)"
    else echo "✘ Chưa có file giọng nào trên máy chủ: không bật"; exit 1; fi' < /dev/null
  xem_the 1
}

tat() {
  may 'rm -f ~/lernbuch/shared/audio/bo-giong.json && echo "✔ Đã tắt giọng Lernbuch: web đọc bằng giọng có sẵn của máy người học; file giọng còn nguyên"' < /dev/null
  xem_the 0
}

thu() {
  local f ma tam
  f=$(may 'cd ~/lernbuch/shared/audio && find st3-f4 -name "*.mp3" | sort | sed -n 1p' < /dev/null)
  tam=$(mktemp)
  ma=$(goi -o "$tam" -w '%{http_code} %{content_type}' "${SITE_URL:?thiếu SITE_URL}/audio/$f")
  if [ "$ma" = "200 audio/mpeg" ]; then echo "✔ $SITE_URL/audio/$f trả $ma, $(stat -c %s "$tam") byte"; else echo "✘ $SITE_URL/audio/$f trả $ma"; exit 1; fi
  rm -f "$tam"
}

case "$viec" in
  chep | ghi) "$viec" "${2:?thiếu thư mục}" ;;
  bat | tat | thu) "$viec" ;;
  *) echo "✘ Không có việc $viec"; exit 1 ;;
esac
