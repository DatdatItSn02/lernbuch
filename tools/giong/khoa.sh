#!/usr/bin/env bash
# Khoá và mở file trung gian của workflow giong-doc khi nội dung lấy từ máy chủ (nguon=may-chu). Kho này công khai nên ai cũng tải được artifact,
# mà nội dung trên máy chủ có phần không nằm trong kho. Mật khẩu suy từ secret ở biến KHOA, không in ra đâu.
#   KHOA=… tools/giong/khoa.sh khoa <file…>     file → file.enc, bỏ bản gốc
#   KHOA=… tools/giong/khoa.sh mo <thư mục>     mọi *.enc trong thư mục → bản gốc; không có file nào thì thôi (nội dung diễn tập không khoá)
set -euo pipefail
viec=${1:?thiếu việc: khoa, mo}
shift
mat_khau() { printf '%s' "$KHOA" | sha256sum | cut -d' ' -f1; }
ssl() { # ssl <vào> <ra> [-d]: ghi ra file tạm trước, hỏng thì không để lại file dở
  local vao=$1 ra=$2
  shift 2
  [ -n "${KHOA:-}" ] || { echo "✘ Thiếu biến KHOA"; exit 1; }
  openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -pass file:<(mat_khau) "$@" -in "$vao" -out "$ra.tam" || { rm -f "$ra.tam"; exit 1; }
  mv "$ra.tam" "$ra" && rm -f "$vao"
}
case "$viec" in
  khoa)
    for f in "$@"; do ssl "$f" "$f.enc" -salt; done
    ;;
  mo)
    ds=$(find "${1:?thiếu thư mục}" -name '*.enc')
    while IFS= read -r f; do [ -z "$f" ] || ssl "$f" "${f%.enc}" -d; done <<< "$ds"
    ;;
  *) echo "✘ Không có việc $viec"; exit 1 ;;
esac
