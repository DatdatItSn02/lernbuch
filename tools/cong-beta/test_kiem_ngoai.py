"""Test kiem_ngoai.py bằng phản hồi giả (cổng beta, mục tự kiểm 13)."""
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kiem_ngoai as k  # noqa: E402

GOC = 'https://lernbuch.example'
CSP = ("default-src 'self'; script-src 'self' 'nonce-abc'; style-src 'self' 'unsafe-inline'; object-src 'none'; "
       "base-uri 'self'; form-action 'self'; frame-ancestors 'none'")
DAU_TOT = [('X-Content-Type-Options', 'nosniff'), ('Referrer-Policy', 'strict-origin-when-cross-origin'), ('X-Frame-Options', 'DENY'),
           ('Cross-Origin-Opener-Policy', 'same-origin'), ('Strict-Transport-Security', 'max-age=31536000'),
           ('Content-Security-Policy', CSP),
           ('Set-Cookie', 'XSRF-TOKEN=abc; expires=x; Max-Age=7200; path=/; secure; samesite=lax'),
           ('Set-Cookie', 'lernbuch-session=xyz; expires=x; Max-Age=7200; path=/; secure; httponly; samesite=lax')]


def may_chu(doi=None, webhook=401):
    """Hàm lay giả: web tốt, `doi` thay phản hồi của từng URL."""
    tot = {
        GOC + '/up': k.PhanHoi(200, [], ''),
        GOC + '/up/nhip': k.PhanHoi(200, [], '{"ok":true}'),
        GOC + '/': k.PhanHoi(200, DAU_TOT, '<p>Bản 20261204-abc</p>'),
        'http://lernbuch.example/': k.PhanHoi(301, [('Location', GOC + '/')]),
        GOC + '/admin': k.PhanHoi(302, [('Location', GOC + '/admin/login')]),
        GOC + '/robots.txt': k.PhanHoi(200, [], 'User-agent: *\nDisallow: /admin\nDisallow: /api\nDisallow: /app\n'),
        GOC + '/api/v1/toi': k.PhanHoi(401, []),
        GOC + '/app/hom-nay': k.PhanHoi(302, [('Location', GOC + '/dang-nhap')]),
        GOC + '/vi/preise': k.PhanHoi(200, [], '<h1>Bảng giá</h1>'),
        GOC + '/en/preise': k.PhanHoi(200, [], '<h1>Pricing</h1>'),
        GOC + '/api/v1/don/' + k.DON_GIA: k.PhanHoi(404, [], '{"code":"khong_tim_thay","message":"Không tìm thấy."}'),
    }
    tot.update(doi or {})
    goi = []

    def lay(url):
        goi.append(url)
        return tot.get(url, k.PhanHoi(404, []))
    lay.goi = goi
    lay.gui = lambda url: k.PhanHoi(webhook if url == GOC + '/api/webhook/sepay' else 404, [])
    return lay


def chua_dat(kq):
    return [t for t, d, _ in kq if not d]


class KiemNgoaiTest(unittest.TestCase):
    def test_web_tot_dat_het_ca_khi_dang_nhap_bat(self):
        kq = k.kiem(GOC, lay=may_chu(), ngay_tls=lambda h: 80, dang_nhap=True)
        self.assertEqual(chua_dat(kq), [])
        self.assertEqual(len(kq), 19)

    def test_nhanh_chi_bon_muc_khong_goi_file_noi_bo(self):
        lay = may_chu()
        kq = k.kiem(GOC, lay=lay, ngay_tls=lambda h: 80, nhanh=True)
        self.assertEqual(len(kq), 4)
        self.assertNotIn(GOC + '/.env', lay.goi)

    def test_thieu_mot_dau_va_csp_long(self):
        dau = [d for d in DAU_TOT if d[0] != 'X-Frame-Options' and d[0] != 'Content-Security-Policy']
        dau.append(('Content-Security-Policy', CSP.replace("script-src 'self' 'nonce-abc'", "script-src 'self' 'unsafe-inline'")))
        kq = k.kiem(GOC, lay=may_chu({GOC + '/': k.PhanHoi(200, dau, 'Bản x')}), ngay_tls=lambda h: 80)
        self.assertEqual(chua_dat(kq), ['Đủ đầu bảo mật ở trang chủ', 'CSP chặt (script không unsafe-inline, unsafe-eval)'])

    def test_lo_env(self):
        kq = k.kiem(GOC, lay=may_chu({GOC + '/.env': k.PhanHoi(200, [], 'APP_KEY=...')}), ngay_tls=lambda h: 80)
        self.assertEqual(chua_dat(kq), ['File nội bộ không lộ (403 hoặc 404)'])
        self.assertIn('/.env 200', [c for t, _, c in kq if t.startswith('File')][0])

    def test_cookie_phien_thieu_secure_xsrf_khong_can_httponly(self):
        dau = [d for d in DAU_TOT if d[0] != 'Set-Cookie'] + [
            ('Set-Cookie', 'XSRF-TOKEN=a; path=/; secure; samesite=lax'),
            ('Set-Cookie', 'lernbuch-session=b; path=/; httponly; samesite=lax')]
        kq = k.kiem(GOC, lay=may_chu({GOC + '/': k.PhanHoi(200, dau, 'Bản x')}), ngay_tls=lambda h: 80)
        self.assertEqual(chua_dat(kq), ['Cookie có Secure, HttpOnly, SameSite'])
        self.assertIn('lernbuch-session thiếu secure', [c for t, _, c in kq if t.startswith('Cookie')][0])

    def test_tls_sap_het_han_hoac_khong_doc_duoc(self):
        for ngay in (21, None):
            kq = k.kiem(GOC, lay=may_chu(), ngay_tls=lambda h, n=ngay: n, nhanh=True)
            self.assertEqual(chua_dat(kq), ['Chứng chỉ TLS còn hơn 21 ngày'])

    def test_thieu_nhip_va_mat_mang(self):
        kq = k.kiem(GOC, lay=may_chu({GOC + '/up/nhip': k.PhanHoi(503, [], '{"ok":false}'), GOC + '/up': k.PhanHoi(0, [])}),
                    ngay_tls=lambda h: 80, nhanh=True)
        self.assertEqual(chua_dat(kq), ['/up trả 200', '/up/nhip: lịch và hàng đợi chạy đều'])

    def test_dang_nhap_bat_ma_api_mo(self):
        kq = k.kiem(GOC, lay=may_chu({GOC + '/api/v1/toi': k.PhanHoi(200, [])}), ngay_tls=lambda h: 80, dang_nhap=True)
        self.assertEqual(chua_dat(kq), ['Đăng nhập bật: /api/v1/toi không cookie trả 401'])

    def test_cong_mo_ban_bang_gia_404_webhook_200_don_lo(self):
        lay = may_chu({GOC + '/en/preise': k.PhanHoi(404, []),
                       GOC + '/api/v1/don/' + k.DON_GIA: k.PhanHoi(200, [], '{"data":{"code":"LB1234567890"}}')}, webhook=200)
        kq = k.kiem(GOC, lay=lay, ngay_tls=lambda h: 80)
        self.assertEqual(chua_dat(kq), ['/en/preise trả 200', 'Webhook SePay không chữ ký trả 401 hoặc 503',
                                        '/api/v1/don/<mã> không đăng nhập không trả đơn (401, 403 hoặc 404)'])

    def test_cong_mo_ban_webhook_503_khi_chua_co_khoa_van_dat_500_thi_khong(self):
        self.assertEqual(chua_dat(k.kiem(GOC, lay=may_chu(webhook=503), ngay_tls=lambda h: 80)), [])
        self.assertEqual(chua_dat(k.kiem(GOC, lay=may_chu(webhook=500), ngay_tls=lambda h: 80)), ['Webhook SePay không chữ ký trả 401 hoặc 503'])

    def test_kiem_cookie(self):
        self.assertEqual(k.kiem_cookie('XSRF-TOKEN=a; Secure; SameSite=Lax'), ('XSRF-TOKEN', []))
        self.assertEqual(k.kiem_cookie('s=a; path=/'), ('s', ['secure', 'samesite', 'httponly']))
        self.assertEqual(k.kiem_cookie('ngon_ngu=vi; Secure; SameSite=Lax'), ('ngon_ngu', []))
        self.assertEqual(k.kiem_cookie('ngon_ngu=vi; path=/'), ('ngon_ngu', ['secure', 'samesite']))


if __name__ == '__main__':
    unittest.main()
