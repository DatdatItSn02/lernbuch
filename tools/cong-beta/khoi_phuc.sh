#!/usr/bin/env bash
# Khôi phục bản sao lưu của web thật ra một máy khác (runner GitHub) và kiểm (cổng beta 1.6, việc 16 người dùng đã đồng ý).
# Chạy trong job khoi-phuc của cong-beta.yml (đã nạp khoá SSH, có PHP, Node, Docker).
# Luật: không set -x; không in dòng dữ liệu nào, chỉ in số đếm; không upload-artifact. Bước dọn của job xoá file và database.
# Cần biến: DICH, SSH_USER, SSH_HOST, KP_DB, KP_ANH, KQ, GITHUB_RUN_ID.
set -uo pipefail
umask 077
mkdir -p /tmp/kp "$KQ"
TEN="khoi-phuc-$GITHUB_RUN_ID"
XA="lernbuch/incoming/$TEN"
KQ_DAT=1
loi() { echo "✘ $*"; KQ_DAT=0; }
dung() { echo "✘ $*"; ghi_json; exit 1; }
giay() { date +%s; }
declare -A T

ghi_json() {
    python3 - "$KQ/ket-qua.json" <<PY
import json, sys
json.dump({'dat': bool($KQ_DAT), 'ban': '${BAN:-}', 'co_file_byte': int('${CO:-0}' or 0),
           'giay': {'sao_luu': ${T[sao_luu]:-None}, 'tai_ve': ${T[tai_ve]:-None}, 'nap': ${T[nap]:-None},
                    'dung_app': ${T[dung_app]:-None}, 'tong': ${T[tong]:-None}}}, open(sys.argv[1], 'w'), indent=2)
PY
}

# Mọi file trên máy chủ bị xoá khi script kết thúc, kể cả khi hỏng giữa chừng
trap 'ssh "$SSH_USER@$SSH_HOST" "rm -f ~/$XA.*" >/dev/null 2>&1 || true' EXIT

BAT_DAU=$(giay)
BAN=$(curl -sS --max-time 20 "$DICH/" | grep -o 'Bản [0-9]\{14\}-[0-9a-f]\{7\}' | head -1 | cut -d' ' -f2)
[ -n "$BAN" ] || dung "Không đọc được dòng \"Bản …\" ở trang chủ $DICH"
SHA=${BAN##*-}
echo "Web thật đang chạy bản $BAN (commit $SHA)"

# 1. Sao lưu trên máy chủ, đếm bảng trước và sau (bảng đổi trong lúc sao lưu được phép lệch trong khoảng hai lần đếm)
t=$(giay)
ssh "$SSH_USER@$SSH_HOST" "cd ~/lernbuch/current && mkdir -p ~/lernbuch/incoming \
  && php artisan app:dem-bang --json=\$HOME/$XA.truoc.json -n >/dev/null \
  && php artisan app:sao-luu --ra=\$HOME/$XA.sql.gz -n >/dev/null \
  && php artisan app:dem-bang --json=\$HOME/$XA.sau.json -n >/dev/null" || dung "Sao lưu hoặc đếm bảng trên máy chủ hỏng"
T[sao_luu]=$(( $(giay) - t ))

t=$(giay)
scp -q "$SSH_USER@$SSH_HOST:$XA.sql.gz" "$SSH_USER@$SSH_HOST:$XA.truoc.json" "$SSH_USER@$SSH_HOST:$XA.sau.json" /tmp/kp/ || dung "Tải bản sao lưu về hỏng"
ssh "$SSH_USER@$SSH_HOST" "rm -f ~/$XA.*" || true
T[tai_ve]=$(( $(giay) - t ))
CO=$(stat -c %s "/tmp/kp/$TEN.sql.gz")
echo "✔ Sao lưu ${T[sao_luu]} giây, tải về ${T[tai_ve]} giây, cỡ file $(( CO / 1024 )) KB; đã xoá trên máy chủ"

# 2. MariaDB trống, nạp bản sao lưu
t=$(giay)
docker run -d --name kp-db -e MARIADB_ROOT_PASSWORD=root -e MARIADB_DATABASE="$KP_DB" -p 3307:3306 \
    --health-cmd="healthcheck.sh --connect --innodb_initialized" --health-interval=3s "$KP_ANH" >/dev/null || dung "Không chạy được MariaDB"
for i in $(seq 1 60); do [ "$(docker inspect -f '{{.State.Health.Status}}' kp-db)" = "healthy" ] && break; sleep 2; done
gunzip -c "/tmp/kp/$TEN.sql.gz" | docker exec -i kp-db mariadb -uroot -proot "$KP_DB" || dung "Nạp bản sao lưu hỏng"
rm -f "/tmp/kp/$TEN.sql.gz"
T[nap]=$(( $(giay) - t ))
echo "✔ Nạp vào MariaDB trống: ${T[nap]} giây"

# 3. Code đúng bản web thật, .env tối thiểu trỏ vào database vừa nạp
t=$(giay)
git worktree add -q /tmp/kp/app "$SHA" 2>/dev/null || dung "Không checkout được commit $SHA"
cd /tmp/kp/app
composer install --no-dev --no-interaction --prefer-dist --no-progress -q || dung "composer install hỏng"
cat > .env <<ENV
APP_NAME=Lernbuch
APP_ENV=local
APP_DEBUG=false
APP_URL=http://127.0.0.1:8010
APP_KEY=base64:$(head -c 32 /dev/urandom | base64)
DB_CONNECTION=mariadb
DB_HOST=127.0.0.1
DB_PORT=3307
DB_DATABASE=$KP_DB
DB_USERNAME=root
DB_PASSWORD=root
SESSION_DRIVER=array
CACHE_STORE=array
QUEUE_CONNECTION=sync
MAIL_MAILER=log
XEM_THU=true
ENV
mkdir -p public/build && echo '{}' > public/build/manifest.json

cho=$(php artisan migrate:status -n --no-ansi 2>&1 | grep -c 'Pending' || true)
[ "$cho" = "0" ] && echo "✔ migrate:status: không còn migration chờ" || loi "migrate:status: $cho migration chờ"

php artisan app:dem-bang --json=/tmp/kp/khoi-phuc.json -n >/dev/null || loi "Không đếm được bảng của bản khôi phục"
python3 - /tmp/kp/"$TEN".truoc.json /tmp/kp/"$TEN".sau.json /tmp/kp/khoi-phuc.json <<'PY' || KQ_DAT=0
import json, sys
truoc, sau, kp = (json.load(open(p)) for p in sys.argv[1:4])
sai, doi = [], []
for bang in sorted(set(truoc) | set(sau) | set(kp)):
    a, b, c = truoc.get(bang), sau.get(bang), kp.get(bang)
    if a is None or b is None or c is None:
        sai.append(f'{bang} (thiếu ở một phía)')
    elif a == b and c != a:
        sai.append(f'{bang}: máy chủ {a}, khôi phục {c}')
    elif a != b:
        (doi if min(a, b) <= c <= max(a, b) else sai).append(f'{bang}: {a}→{b}, khôi phục {c}')
if doi:
    print('   Bảng đổi trong lúc sao lưu (khôi phục nằm trong khoảng hai lần đếm): ' + '; '.join(doi))
if sai:
    print(f'✘ Số dòng lệch ở {len(sai)} bảng: ' + '; '.join(sai))
    sys.exit(1)
print(f'✔ Số dòng khớp ở cả {len(kp)} bảng')
PY

(php artisan serve --host=127.0.0.1 --port=8010 --no-ansi >/tmp/kp/serve.log 2>&1 &)
for i in $(seq 1 30); do curl -sf -o /dev/null http://127.0.0.1:8010/up && break; sleep 1; done
up=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8010/up)
T[dung_app]=$(( $(giay) - t ))
[ "$up" = "200" ] && echo "✔ Bản khôi phục chạy: /up trả 200 (dựng app ${T[dung_app]} giây)" || loi "Bản khôi phục: /up trả $up"

cd "$GITHUB_WORKSPACE"
so=$(node -e "import('./tools/cong-beta/web.mjs').then(async (w) => console.log(await w.demChuDe(process.argv[1]), await w.demChuDe(process.argv[2])))" "$DICH" http://127.0.0.1:8010 2>&1 || true)
read -r soThat soKp <<< "$so"
if [ -n "${soThat:-}" ] && [ "${soThat}" = "${soKp:-}" ] && [ "$soThat" -gt 0 ] 2>/dev/null; then
    echo "✔ /api/v1/chu-de?bo=vocab: $soKp chủ đề, đúng bằng web thật"
else
    loi "/api/v1/chu-de?bo=vocab: web thật ${soThat:-?}, bản khôi phục ${soKp:-?} ($so)"
fi

T[tong]=$(( $(giay) - BAT_DAU ))
ghi_json
echo "KẾT QUẢ khôi phục: $([ "$KQ_DAT" = 1 ] && echo đạt || echo 'chưa đạt') · tổng ${T[tong]} giây từ lúc bắt đầu sao lưu tới lúc bản khôi phục chạy; dữ liệu mất tối đa 24 giờ (sao lưu hằng ngày)"
[ "$KQ_DAT" = 1 ]
