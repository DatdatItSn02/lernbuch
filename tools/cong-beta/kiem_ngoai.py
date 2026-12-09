"""Kiểm web thật từ bên ngoài (cổng beta, docs/viec-cong-beta.md mục 1.4 e): HTTPS, đầu bảo mật, cookie, file không được lộ,
/admin, /up, /up/nhip, chứng chỉ TLS, robots.txt; khi đăng nhập đã bật thì API và app đòi đăng nhập.

Chỉ dùng thư viện chuẩn. Chỉ gửi yêu cầu GET bình thường (không dò, không tấn công). Không in thân trang hay giá trị cookie.

Dùng:
  python3 tools/cong-beta/kiem_ngoai.py https://lernbuch.alwaysdata.net [--dang-nhap] [--nhanh] [--json ra.json]
--nhanh: chỉ /up, /up/nhip, trang chủ có "Bản ", TLS (workflow giam-sat). Mã thoát 1 khi có mục chưa đạt.
"""
import argparse
import http.client
import json
import re
import socket
import ssl
import sys
import time
from datetime import datetime, timezone
from urllib.parse import urlsplit

DAU_CAN = {
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'x-frame-options': 'DENY',
    'cross-origin-opener-policy': 'same-origin',
}
CSP_CAN = ("default-src 'self'", "object-src 'none'", "frame-ancestors 'none'", "base-uri 'self'")
KHONG_DUOC_LO = ('/.env', '/.git/config', '/composer.json', '/storage/logs/laravel.log', '/vendor/autoload.php',
                 '/database/sql/schema.sql', '/.env.example', '/artisan')
TLS_NGAY_TOI_THIEU = 21
COOKIE_JS = ('XSRF-TOKEN', 'ngon_ngu')
# Mã đơn đúng khuôn ULID nhưng không có thật
DON_GIA = '01JF0000000000000000000000'


class PhanHoi:
    def __init__(self, status, headers, body=''):
        self.status = status
        # headers: list[(tên, giá trị)], giữ cả các Set-Cookie trùng tên
        self.headers = [(k.lower(), v) for k, v in headers]
        self.body = body

    def dau(self, ten):
        ten = ten.lower()
        for k, v in self.headers:
            if k == ten:
                return v
        return None

    def cac(self, ten):
        return [v for k, v in self.headers if k == ten.lower()]


def lay_that(url, timeout=20):
    """GET không theo chuyển hướng. Trả PhanHoi; lỗi mạng thì status 0."""
    p = urlsplit(url)
    Lop = http.client.HTTPSConnection if p.scheme == 'https' else http.client.HTTPConnection
    try:
        c = Lop(p.hostname, p.port, timeout=timeout)
        c.request('GET', (p.path or '/') + (('?' + p.query) if p.query else ''),
                  headers={'User-Agent': 'lernbuch-kiem-ngoai/1', 'Accept': 'text/html,application/json'})
        r = c.getresponse()
        body = r.read(400_000).decode('utf-8', 'replace')
        kq = PhanHoi(r.status, r.getheaders(), body)
        c.close()
        return kq
    except (OSError, http.client.HTTPException):
        return PhanHoi(0, [], '')


def gui_that(url, than=b'{}', timeout=20):
    """POST JSON không chữ ký (kiểm webhook từ chối). Trả PhanHoi; lỗi mạng thì status 0."""
    p = urlsplit(url)
    Lop = http.client.HTTPSConnection if p.scheme == 'https' else http.client.HTTPConnection
    try:
        c = Lop(p.hostname, p.port, timeout=timeout)
        c.request('POST', p.path or '/', body=than, headers={'User-Agent': 'lernbuch-kiem-ngoai/1', 'Content-Type': 'application/json',
                                                          'Accept': 'application/json'})
        r = c.getresponse()
        kq = PhanHoi(r.status, r.getheaders(), r.read(20_000).decode('utf-8', 'replace'))
        c.close()
        return kq
    except (OSError, http.client.HTTPException):
        return PhanHoi(0, [], '')


def ngay_tls_that(host, port=443, timeout=20):
    """Số ngày còn lại của chứng chỉ TLS; lỗi thì None."""
    try:
        ctx = ssl.create_default_context()
        with socket.create_connection((host, port), timeout=timeout) as s, ctx.wrap_socket(s, server_hostname=host) as t:
            het = ssl.cert_time_to_seconds(t.getpeercert()['notAfter'])
        return int((het - time.time()) // 86400)
    except (OSError, ssl.SSLError, KeyError, ValueError):
        return None


def kiem_cookie(gia_tri):
    """(tên, thiếu) của một dòng Set-Cookie. Cookie phiên cần Secure, HttpOnly, SameSite. Cookie JS phải đọc, ghi
    (XSRF-TOKEN; ngon_ngu: Cài đặt đổi ngôn ngữ ngay trên máy, không chứa gì bí mật) chỉ cần Secure, SameSite."""
    phan = [x.strip() for x in gia_tri.split(';')]
    ten = phan[0].split('=', 1)[0]
    co = {x.split('=', 1)[0].lower() for x in phan[1:]}
    can = ['secure', 'samesite'] + ([] if ten in COOKIE_JS else ['httponly'])
    return ten, [c for c in can if c not in co]


def kiem(goc, lay=lay_that, ngay_tls=ngay_tls_that, dang_nhap=False, nhanh=False, gui=None):
    """Danh sách (tên mục, đạt, chi tiết)."""
    goc = goc.rstrip('/')
    host = urlsplit(goc).hostname
    kq = []

    def them(ten, dat, chi_tiet=''):
        kq.append((ten, bool(dat), chi_tiet))

    up = lay(goc + '/up')
    them('/up trả 200', up.status == 200, str(up.status))
    nhip = lay(goc + '/up/nhip')
    them('/up/nhip: lịch và hàng đợi chạy đều', nhip.status == 200 and '"ok":true' in nhip.body.replace(' ', ''), str(nhip.status))
    chu = lay(goc + '/')
    them('Trang chủ 200, có dòng "Bản …"', chu.status == 200 and 'Bản ' in chu.body, str(chu.status))
    ngay = ngay_tls(host)
    them(f'Chứng chỉ TLS còn hơn {TLS_NGAY_TOI_THIEU} ngày', ngay is not None and ngay > TLS_NGAY_TOI_THIEU,
         'không đọc được' if ngay is None else f'còn {ngay} ngày')
    if nhanh:
        return kq

    http_ = lay('http://' + host + '/')
    them('HTTP chuyển sang HTTPS', http_.status in (301, 302, 307, 308) and (http_.dau('location') or '').startswith('https://'),
         f'{http_.status} {http_.dau("location") or ""}'.strip())

    thieu = [k for k, v in DAU_CAN.items() if (chu.dau(k) or '') != v]
    them('Đủ đầu bảo mật ở trang chủ', not thieu, ', '.join(thieu))
    them('Có HSTS', (chu.dau('strict-transport-security') or '').startswith('max-age='), chu.dau('strict-transport-security') or 'thiếu')
    csp = chu.dau('content-security-policy') or ''
    thieu_csp = [x for x in CSP_CAN if x not in csp]
    script = next((p for p in csp.split(';') if p.strip().startswith('script-src')), '')
    them('CSP chặt (script không unsafe-inline, unsafe-eval)', csp and not thieu_csp and 'unsafe' not in script,
         ', '.join(thieu_csp) or script.strip())
    them('Không có X-Powered-By', chu.dau('x-powered-by') is None, chu.dau('x-powered-by') or '')

    cookie_loi = []
    for gt in chu.cac('set-cookie'):
        ten, thieu_c = kiem_cookie(gt)
        if thieu_c:
            cookie_loi.append(f'{ten} thiếu {"/".join(thieu_c)}')
    them('Cookie có Secure, HttpOnly, SameSite', not cookie_loi, '; '.join(cookie_loi))

    lo = []
    for duong in KHONG_DUOC_LO:
        r = lay(goc + duong)
        if r.status not in (403, 404):
            lo.append(f'{duong} {r.status}')
    them('File nội bộ không lộ (403 hoặc 404)', not lo, ', '.join(lo))

    ad = lay(goc + '/admin')
    them('/admin chưa đăng nhập thì về trang đăng nhập quản trị', ad.status in (302, 303) and '/admin/login' in (ad.dau('location') or ''),
         f'{ad.status} {ad.dau("location") or ""}'.strip())

    rb = lay(goc + '/robots.txt')
    them('robots.txt chặn /admin, /api, /app', rb.status == 200 and all(f'Disallow: {d}' in rb.body for d in ('/admin', '/api', '/app')),
         str(rb.status))

    # Cổng mở bán 1.8: bảng giá công khai, webhook không chữ ký bị từ chối, đơn đòi đăng nhập
    for l in ('vi', 'en'):
        g = lay(f'{goc}/{l}/preise')
        them(f'/{l}/preise trả 200', g.status == 200, str(g.status))
    # Hàm lay giả của test mang theo hàm gui giả (lay.gui) để không bao giờ gửi thật
    gui = gui or getattr(lay, 'gui', None) or gui_that
    wh = gui(goc + '/api/webhook/sepay')
    them('Webhook SePay không chữ ký trả 401 hoặc 503', wh.status in (401, 503), str(wh.status))
    don = lay(goc + '/api/v1/don/' + DON_GIA)
    # Thân lỗi cũng có khoá "code" (mã lỗi): chỉ coi là lộ khi có mã đơn LB + 10 số
    them('/api/v1/don/<mã> không đăng nhập không trả đơn (401, 403 hoặc 404)', don.status in (401, 403, 404) and not re.search(r'LB\d{10}', don.body),
         str(don.status))

    if dang_nhap:
        toi = lay(goc + '/api/v1/toi')
        them('Đăng nhập bật: /api/v1/toi không cookie trả 401', toi.status == 401, str(toi.status))
        app = lay(goc + '/app/hom-nay')
        them('Đăng nhập bật: /app/hom-nay về /dang-nhap', app.status in (302, 303) and '/dang-nhap' in (app.dau('location') or ''),
             f'{app.status} {app.dau("location") or ""}'.strip())
    return kq


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument('goc')
    ap.add_argument('--dang-nhap', action='store_true')
    ap.add_argument('--nhanh', action='store_true')
    ap.add_argument('--json')
    a = ap.parse_args(argv)
    kq = kiem(a.goc, dang_nhap=a.dang_nhap, nhanh=a.nhanh)
    for ten, dat, ct in kq:
        print(('✔ ' if dat else '✘ ') + ten + (f': {ct}' if ct else ''))
    so_dat = sum(1 for _, d, _ in kq if d)
    print(f'KẾT QUẢ kiểm từ ngoài: {so_dat}/{len(kq)} đạt')
    if a.json:
        with open(a.json, 'w', encoding='utf-8') as f:
            json.dump({'luc': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'goc': a.goc, 'dang_nhap': a.dang_nhap,
                       'muc': [{'ten': t, 'dat': d, 'chi_tiet': c} for t, d, c in kq]}, f, ensure_ascii=False, indent=1)
    return 0 if so_dat == len(kq) else 1


if __name__ == '__main__':
    sys.exit(main())
