"""In ra .env cho alwaysdata từ .env.production.example, điền bí mật lấy từ biến môi trường (GitHub Secrets).

DB_PASSWORD giữ cách điền cũ (nguyên văn). MAIL_PASSWORD, GEMINI_API_KEY, AZURE_SPEECH_KEY, AZURE_SPEECH_REGION, SUPADATA_API_KEY, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, SEPAY_WEBHOOK_SECRET, SEPAY_WEBHOOK_SECRET_TEST, SEPAY_API_TOKEN bọc nháy để ký tự đặc biệt (#, $, khoảng trắng) không làm hỏng .env.
Chạy: DB_PASSWORD=... MAIL_PASSWORD=... python3 .github/scripts/env-production.py > /tmp/ten.env

--dien-tap: .env cho bản diễn tập (docs/viec-dien-tap.md): database lernbuch_staging, mật khẩu từ STAGING_DB_PASSWORD,
không có khoá nào khác (AI, chấm phát âm giả; mail ghi log); APP_KEY để trống, máy chủ chép từ .env của web thật.
"""
import os
import sys
from pathlib import Path


def dotenv_value(value):
    if value == '':
        return ''
    if "'" not in value:
        return "'" + value + "'"
    return '"' + value.replace('\\', '\\\\').replace('"', '\\"').replace('$', '\\$') + '"'


def render(template, env):
    out = template.replace('__DB_PASSWORD__', env.get('DB_PASSWORD', ''))
    out = out.replace('__MAIL_PASSWORD__', dotenv_value(env.get('MAIL_PASSWORD', '')))
    for ten in ('GEMINI_API_KEY', 'AZURE_SPEECH_KEY', 'AZURE_SPEECH_REGION', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'SUPADATA_API_KEY', 'SEPAY_WEBHOOK_SECRET', 'SEPAY_WEBHOOK_SECRET_TEST', 'SEPAY_API_TOKEN'):
        out = out.replace('__' + ten + '__', dotenv_value(env.get(ten, '')))
    return out


DB_DIEN_TAP = 'lernbuch_staging'

# Dòng được thay hẳn (khoá → giá trị) trong .env của bản diễn tập; dòng có khoá trong BO thì bỏ
DIEN_TAP = {
    'APP_ENV': 'staging',
    'APP_DEBUG': 'false',
    'LOG_CHANNEL': 'single',
    'DB_DATABASE': DB_DIEN_TAP,
    'DB_USERNAME': DB_DIEN_TAP,
    'SESSION_DRIVER': 'array',
    'QUEUE_CONNECTION': 'sync',
    'CACHE_STORE': 'array',
    'MAIL_MAILER': 'log',
    'AI_DRIVER': 'fake',
    'PRON_DRIVER': 'fake',
    'SUB_DRIVER': 'fake',
}
BO = ('MAIL_PASSWORD', 'MAIL_USERNAME', 'GEMINI_API_KEY', 'AZURE_SPEECH_KEY', 'AZURE_SPEECH_REGION', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'SUPADATA_API_KEY', 'SEPAY_WEBHOOK_SECRET', 'SEPAY_WEBHOOK_SECRET_TEST', 'SEPAY_API_TOKEN')


def render_dien_tap(template, env):
    mat_khau = env.get('STAGING_DB_PASSWORD', '')
    if mat_khau == '':
        raise ValueError('Chưa có secret STAGING_DB_PASSWORD: xem docs/viec-cua-nguoi-dung.md, việc 8')
    ra, da = [], set()
    for dong in template.splitlines():
        if dong.startswith('#'):
            continue
        khoa = dong.split('=', 1)[0] if '=' in dong and not dong.startswith('#') else None
        if khoa in BO:
            continue
        if khoa == 'DB_PASSWORD':
            dong = 'DB_PASSWORD=' + dotenv_value(mat_khau)
        elif khoa in DIEN_TAP:
            dong = khoa + '=' + DIEN_TAP[khoa]
            da.add(khoa)
        elif khoa == 'APP_KEY':
            dong = 'APP_KEY='
        ra.append(dong)
    ra += [k + '=' + v for k, v in DIEN_TAP.items() if k not in da]
    return '\n'.join(ra) + '\n'


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[2]
    mau = (root / '.env.production.example').read_text(encoding='utf-8')
    if sys.argv[1:] == ['--dien-tap']:
        try:
            sys.stdout.write(render_dien_tap(mau, os.environ))
        except ValueError as loi:
            print('✘ ' + str(loi), file=sys.stderr)
            sys.exit(1)
    else:
        sys.stdout.write(render(mau, os.environ))
