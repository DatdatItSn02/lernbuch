"""Test cham_zap.py bằng báo cáo ZAP mẫu rút gọn (cổng beta, mục 1.4 d)."""
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from io import StringIO
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import cham_zap as z  # noqa: E402

LUAT = "10055-6\tIGNORE\tstyle-src 'unsafe-inline' vì Tailwind và React đặt style trực tiếp\n# ghi chú\n\n"


def canh_bao(ref, ten, risk, uris=('https://x.example/',), evidence='bi-mat'):
    return {'pluginid': ref.split('-')[0], 'alertRef': ref, 'alert': ten, 'riskcode': str(risk), 'count': str(len(uris)),
            'instances': [{'uri': u + '?token=abc', 'evidence': evidence} for u in uris]}


def bao_cao(*cb):
    return {'site': [{'@name': 'https://x.example', 'alerts': list(cb)}]}


class ChamZapTest(unittest.TestCase):
    def test_doc_luat_bo_dong_trong_va_ghi_chu(self):
        self.assertEqual(z.doc_luat(LUAT), {'10055-6': ("style-src 'unsafe-inline' vì Tailwind và React đặt style trực tiếp", None)})
        self.assertEqual(z.doc_luat('10055-5\tIGNORE\tLivewire\t/admin, /livewire\n'), {'10055-5': ('Livewire', ['/admin', '/livewire'])})

    def test_luat_theo_duong_chi_ap_khi_moi_cho_nam_duoi_duong_do(self):
        luat = z.doc_luat('10055-5\tIGNORE\tLivewire cần script viết thẳng\t/admin\n')
        o_admin = z.cham(bao_cao(canh_bao('10055-5', 'CSP', 2, ('https://x.example/admin', 'https://x.example/admin/login'))), luat)
        self.assertTrue(o_admin['dat'])
        lan_ra = z.cham(bao_cao(canh_bao('10055-5', 'CSP', 2, ('https://x.example/admin', 'https://x.example/app'))), luat)
        self.assertFalse(lan_ra['dat'])
        gan_giong = z.cham(bao_cao(canh_bao('10055-5', 'CSP', 2, ('https://x.example/administrator',))), luat)
        self.assertFalse(gan_giong['dat'])

    def test_luat_thieu_ly_do_hoac_hanh_dong_la_thi_loi(self):
        with self.assertRaisesRegex(ValueError, 'thiếu lý do'):
            z.doc_luat('10038\tIGNORE\t  \n')
        with self.assertRaisesRegex(ValueError, 'IGNORE hoặc INFO'):
            z.doc_luat('10038\tFAIL\tvì sao đó\n')

    def test_dat_khi_medium_co_ly_do_va_low_info_chi_liet_ke(self):
        kq = z.cham(bao_cao(canh_bao('10055-6', 'CSP: style-src unsafe-inline', 2),
                            canh_bao('10021', 'X-Content-Type-Options Header Missing', 1),
                            canh_bao('10104', 'User Agent Fuzzer', 0)), z.doc_luat(LUAT))
        self.assertTrue(kq['dat'])
        dong = z.in_ket_qua('baseline', kq)
        self.assertIn('KẾT QUẢ ZAP baseline: đạt · 0 High · 0 Medium chưa có lý do · 1 Medium có lý do · 1 Low · 1 Info', dong[-1])

    def test_high_hoac_medium_chua_ly_do_thi_chua_dat(self):
        kq = z.cham(bao_cao(canh_bao('40012', 'Cross Site Scripting (Reflected)', 3),
                            canh_bao('10055-4', 'CSP: Wildcard Directive', 2, ('https://x.example/a', 'https://x.example/b'))),
                    z.doc_luat(LUAT))
        self.assertFalse(kq['dat'])
        dong = z.in_ket_qua('full', kq)
        self.assertEqual(dong[0], '✘ High 40012 Cross Site Scripting (Reflected) (1 chỗ: /)')
        self.assertEqual(dong[1], '✘ Medium 10055-4 CSP: Wildcard Directive (2 chỗ: /a, /b)')

    def test_luat_theo_pluginid_ap_cho_moi_alertref_cua_no(self):
        kq = z.cham(bao_cao(canh_bao('10038-1', 'CSP Header Not Set', 2)), {'10038': ('lý do', None)})
        self.assertTrue(kq['dat'])

    def test_khong_in_bang_chung_hay_tham_so(self):
        kq = z.cham(bao_cao(canh_bao('40012', 'XSS', 3)), {})
        chu = '\n'.join(z.in_ket_qua('x', kq))
        self.assertNotIn('bi-mat', chu)
        self.assertNotIn('token=abc', chu)

    def test_main_ma_thoat_va_json(self):
        with tempfile.TemporaryDirectory() as d:
            bc, luat, ra = Path(d, 'bc.json'), Path(d, 'rules.tsv'), Path(d, 'ra.json')
            bc.write_text(json.dumps(bao_cao(canh_bao('10055-6', 'CSP', 2))), encoding='utf-8')
            luat.write_text(LUAT, encoding='utf-8')
            with redirect_stdout(StringIO()):
                self.assertEqual(z.main([str(bc), '--luat', str(luat), '--json', str(ra)]), 0)
            self.assertTrue(json.loads(ra.read_text(encoding='utf-8'))['dat'])

            bc.write_text(json.dumps(bao_cao(canh_bao('40012', 'XSS', 3))), encoding='utf-8')
            with redirect_stdout(StringIO()):
                self.assertEqual(z.main([str(bc), '--luat', str(luat)]), 1)
            out = StringIO()
            with redirect_stdout(out):
                self.assertEqual(z.main([str(Path(d, 'khong-co.json')), '--luat', str(luat)]), 1)
            self.assertIn('✘ không chấm được', out.getvalue())

    def test_file_luat_that_cua_repo_doc_duoc(self):
        goc = Path(__file__).resolve().parents[2]
        luat = z.doc_luat((goc / '.zap' / 'rules.tsv').read_text(encoding='utf-8'))
        self.assertTrue(luat)


if __name__ == '__main__':
    unittest.main()
