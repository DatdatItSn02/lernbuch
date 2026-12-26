"""Test kiem_goi.py (cả trường hợp lỗi). Chạy: python3 -m unittest tools/ci/test_kiem_goi.py"""
import contextlib
import io
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kiem_goi as kg  # noqa: E402


def manifest_dat():
    m = {kg.GOI_CHINH: {'file': 'assets/main.js', 'isEntry': True, 'imports': ['_chung.js'], 'dynamicImports': list(kg.MAN_AI)},
         '_chung.js': {'file': 'assets/chung.js'}}
    for k in kg.MAN_AI:
        m[k] = {'file': f'assets/{Path(k).stem}.js', 'isDynamicEntry': True, 'imports': [kg.GOI_CHINH, '_chung.js']}
    return m


class KiemGoi(unittest.TestCase):
    def chay(self, noi_dung):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / 'manifest.json'
            p.write_text(noi_dung if isinstance(noi_dung, str) else json.dumps(noi_dung), encoding='utf-8')
            (Path(d) / 'assets').mkdir()
            (Path(d) / 'assets' / 'main.js').write_bytes(b'x' * 4096)
            ra = io.StringIO()
            with contextlib.redirect_stdout(ra):
                ma = kg.main(['--manifest', str(p)])
            return ma, ra.getvalue()

    def test_manifest_dat(self):
        ma, ra = self.chay(manifest_dat())
        self.assertEqual(ma, 0, ra)
        self.assertIn('Gói chính 4 KB', ra)
        self.assertIn('3/3 màn', ra)

    def test_thieu_khoa(self):
        m = manifest_dat()
        del m['resources/js/app/screens/ai/XemBaiHocAi.tsx']
        ma, ra = self.chay(m)
        self.assertEqual(ma, 1)
        self.assertIn('✘ resources/js/app/screens/ai/XemBaiHocAi.tsx: không có trong manifest', ra)

    def test_khong_phai_goi_tai_sau(self):
        m = manifest_dat()
        m['resources/js/app/screens/ai/HoiAi.tsx'].pop('isDynamicEntry')
        ma, ra = self.chay(m)
        self.assertEqual(ma, 1)
        self.assertIn('HoiAi.tsx: không phải gói tải sau', ra)

    def test_bi_nhap_thang_qua_mot_tang(self):
        m = manifest_dat()
        m['_chung.js']['imports'] = ['resources/js/app/screens/ai/CuocTroChuyen.tsx']
        ma, ra = self.chay(m)
        self.assertEqual(ma, 1)
        self.assertIn('CuocTroChuyen.tsx: bị gói chính nhập thẳng', ra)

    def test_vong_nhap_khong_treo(self):
        m = manifest_dat()
        m['_chung.js']['imports'] = [kg.GOI_CHINH]
        self.assertEqual(self.chay(m)[0], 0)

    def test_khong_phai_json(self):
        ma, ra = self.chay('{ hỏng')
        self.assertEqual(ma, 1)
        self.assertIn('✘ Không đọc được', ra)

    def test_thieu_goi_chinh(self):
        m = manifest_dat()
        del m[kg.GOI_CHINH]
        ma, ra = self.chay(m)
        self.assertEqual(ma, 1)
        self.assertIn('main.tsx: không có trong manifest', ra)


if __name__ == '__main__':
    unittest.main()
