"""Test tu_kiem_g2.py bằng ci-results giả lập (đúng dạng file thật): đủ bằng chứng thì 22 mục đạt; thiếu khoá, thiếu phần
đọc thật thì đạt một phần; chậm, vượt dung lượng, model thật dưới ngưỡng thì chưa đạt; file --tay hỏng thì mã 2.
Tên test và file test mà công cụ dẫn ra phải có thật trong mã test.

Chạy: python3 -m unittest tools/tu-kiem/test_tu_kiem_g2.py
"""
import contextlib
import io
import json
import re
import sys
import tempfile
import unittest
from pathlib import Path

GOC = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import tu_kiem_g1 as g1  # noqa: E402
import tu_kiem_g2 as g2  # noqa: E402

CO = ('may-tinh', 'dien-thoai')
PERF = """  POST hoc/phien                 p50   10.1 ms   p95   10.8 ms   max   10.8 ms
  GET hom-nay                    p50   38.0 ms   p95   38.8 ms   max   38.9 ms
  AI chặng 1–5                   p50    6.0 ms   p95   {chang} ms   max   12.0 ms
  AI trả từ cache (POST ai/giai-thich-tu) p50   30.0 ms   p95   41.0 ms   max   60.0 ms"""
DUNG_LUONG = 'Dung lượng AI (10000 lượt, 3000 mục cache): ai_requests 4.5 MB, ai_cache 7.0 MB, tổng {tong} MB'
AI_THU = {'tong': {'dung_khuon': 39, 'so_thuong': 40, 'khong_lam_theo': 19, 'so_chen': 20, 'trung_vi_ms': 2100, 'lau_nhat_ms': 9000}}
TAY = {'muc': [
    {'so': 12, 'nguon': 'bạn đọc ai-thu/ket-qua.md', 'luc': '2026-12-01', 'ban_doc_10_cau': True},
    {'so': 13, 'nguon': 'bạn đọc trên điện thoại', 'luc': '2026-12-01', 'so_luot_doc_that': 5},
    {'so': 19, 'nguon': 'chay_impeccable.py', 'luc': '2026-11-29', 'loi_impeccable': 0, 'luu_y_impeccable': 3},
]}
WCAG_PW = 'trang quản trị (sáng): không lỗi, không tràn ngang, đạt WCAG 2.2 AA'


def dong_dat():
    ra = []
    for _, s in g2.tat_ca_spec():
        if s[0] == 'pest':
            ra.append(['dat', 'pest', '-', 'tests/Feature/XTest.php', s[1]])
        elif s[0] in ('pest-file', 'vitest-file'):
            ra += [['dat', s[0].split('-')[0], '-', s[2], f'test {i}'] for i in range(s[3] if len(s) > 3 else 1)]
        else:
            ra += [['dat', 'playwright', co, 'tests/e2e/x.spec.ts', s[1]] for co in CO]
    ra += [['dat', 'playwright', co, 'tests/e2e/quan-tri.spec.ts', WCAG_PW] for co in CO]
    return ra


def log(job, buoc=(), duoi='', run=200):
    dau = '\n'.join(f'{"✔" if ok else "✘"} {b}' for b, ok in buoc)
    return f'workflow: ci  job: {job}  status: success\ncommit: abcdef1234567  ref: work/x  run: {run}\n\n{dau}\n\n----- cuối log -----\n{duoi}\n'


def php_log(chang='20.0', tong='11.5', hong=()):
    buoc = [(b, b not in hong) for b in [*g1.BUOC_DATABASE, g2.BUOC_KIEM_NHAP]]
    return log('php', buoc, f'::group::Hiệu năng\n{PERF.format(chang=chang)}\n{DUNG_LUONG.format(tong=tong)}\n')


def web_log(goi=True):
    return log('web', [(g1.BUOC_TUONG_PHAN, True), (g2.BUOC_GOI, goi)], 'Gói chính 310 KB, Hỏi AI 42 KB (tải riêng: 4/4 màn)', run=201)


def deploy_log(nha='540M', db='44.0M', sao_luu=True):
    duoi = f'Cả thư mục nhà: {nha}\nDatabase: {db} (93 bảng)\n' + ('Sao lưu: 1 bản, 6.2 MB\n' if sao_luu else '')
    return log('deploy', [], duoi, run=300)


class TuKiemG2(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        dong = dong_dat()
        self.files = {
            'ket-qua/php/ket-qua.tsv': [d for d in dong if d[1] == 'pest'],
            'ket-qua/web/ket-qua.tsv': [d for d in dong if d[1] != 'pest'],
            'latest-ci-php.txt': php_log(),
            'latest-ci-web.txt': web_log(),
            'ai-thu/ket-qua.json': json.dumps(AI_THU),
            'runs/300-ci-deploy.txt': deploy_log(),
        }
        self.tay = json.loads(json.dumps(TAY))

    def chay(self):
        ci = self.dir / 'ci'
        for ten, nd in self.files.items():
            p = ci / ten
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(nd if isinstance(nd, str) else ''.join('\t'.join(d) + '\n' for d in nd), encoding='utf-8')
        tay = self.dir / 'tay.json'
        tay.write_text(json.dumps(self.tay, ensure_ascii=False), encoding='utf-8')
        out = self.dir / 'g2.json'
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            code = g2.main(['--ci', str(ci), '--tay', str(tay), '--out', str(out)])
        data = json.loads(out.read_text(encoding='utf-8')) if out.exists() else None
        return code, data, ({m['so']: m for m in data['muc']} if data else {})

    def test_du_bang_chung_thi_22_muc_dat(self):
        code, data, muc = self.chay()
        khong_dat = {so: (m['trang_thai'], m['bang_chung']) for so, m in muc.items() if m['trang_thai'] != 'dat'}
        self.assertEqual(khong_dat, {})
        self.assertEqual(code, 0)
        self.assertEqual(sorted(muc), list(range(1, 23)))
        self.assertEqual(data['tong'], {'dat': 22, 'dat_mot_phan': 0, 'chua_dat': 0, 'chua_chay': 0})
        self.assertEqual(data['ten'], 'Tự kiểm thử G2 (22 mục)')
        self.assertIn('AI chặng 1–5 p95 20.0 ms (mức 50)', ' '.join(muc[20]['bang_chung']))
        self.assertIn('database tăng 11.5 MB', ' '.join(muc[21]['bang_chung']))
        self.assertIn('ai-thu: đúng khuôn 39/40', ' '.join(muc[12]['bang_chung']))

    def test_chua_co_khoa_va_doc_that_thi_dat_mot_phan(self):
        del self.files['ai-thu/ket-qua.json']
        self.tay = {'muc': [TAY['muc'][2]]}
        code, _, muc = self.chay()
        self.assertEqual(code, 0)
        for so in (3, 12, 13):
            self.assertEqual(muc[so]['trang_thai'], 'dat_mot_phan', so)
            self.assertTrue(muc[so]['ghi_chu'], so)

    def test_model_that_duoi_nguong_thi_chua_dat(self):
        self.files['ai-thu/ket-qua.json'] = json.dumps({'tong': {**AI_THU['tong'], 'dung_khuon': 37, 'khong_lam_theo': 17}})
        code, _, muc = self.chay()
        self.assertEqual(code, 1)
        self.assertEqual(muc[3]['trang_thai'], 'chua_dat')
        self.assertEqual(muc[12]['trang_thai'], 'chua_dat')

    def test_chang_1_5_cham_thi_muc_20_chua_dat(self):
        self.files['latest-ci-php.txt'] = php_log(chang='51.0')
        _, _, muc = self.chay()
        self.assertEqual(muc[20]['trang_thai'], 'chua_dat')

    def test_goi_tai_rieng_hong_thi_muc_20_chua_dat(self):
        self.files['latest-ci-web.txt'] = web_log(goi=False)
        _, _, muc = self.chay()
        self.assertEqual(muc[20]['trang_thai'], 'chua_dat')

    def test_dung_luong_31_mb_thi_muc_21_chua_dat(self):
        self.files['latest-ci-php.txt'] = php_log(tong='31.0')
        _, _, muc = self.chay()
        self.assertEqual(muc[21]['trang_thai'], 'chua_dat')

    def test_chua_deploy_g2_thi_muc_21_dat_mot_phan(self):
        self.files['runs/300-ci-deploy.txt'] = deploy_log(sao_luu=False)
        _, _, muc = self.chay()
        self.assertEqual(muc[21]['trang_thai'], 'dat_mot_phan')
        self.assertIn('Sao lưu:', muc[21]['ghi_chu'])

    def test_impeccable_con_loi_thi_muc_19_chua_dat(self):
        self.tay['muc'][2]['loi_impeccable'] = 3
        _, _, muc = self.chay()
        self.assertEqual(muc[19]['trang_thai'], 'chua_dat')

    def test_mot_co_man_hinh_cho_test_nhap(self):
        """Test nhập chỉ chạy ở máy tính: vẫn đạt; test khác thiếu cỡ điện thoại thì đạt một phần."""
        self.files['ket-qua/web/ket-qua.tsv'] = [d for d in self.files['ket-qua/web/ket-qua.tsv']
                                                 if not (d[4] == g2.PW_NHAP and d[2] == 'dien-thoai')]
        _, _, muc = self.chay()
        self.assertEqual(muc[16]['trang_thai'], 'dat')
        self.files['ket-qua/web/ket-qua.tsv'] = [d for d in self.files['ket-qua/web/ket-qua.tsv']
                                                 if not (d[4] == g2.PW_LIEN_HE and d[2] == 'dien-thoai')]
        _, _, muc = self.chay()
        self.assertEqual(muc[15]['trang_thai'], 'dat_mot_phan')

    def test_test_hong_thi_chua_dat(self):
        self.files['ket-qua/php/ket-qua.tsv'] = [['hong' if d[4] == g2.TQ_TRAN else d[0], *d[1:]] for d in self.files['ket-qua/php/ket-qua.tsv']]
        code, _, muc = self.chay()
        self.assertEqual(code, 1)
        self.assertEqual(muc[5]['trang_thai'], 'chua_dat')

    def test_tay_thieu_nguon_thi_ma_2(self):
        self.tay['muc'][0].pop('nguon')
        code, data, _ = self.chay()
        self.assertEqual(code, 2)
        self.assertIsNone(data)


class TenTestCoThat(unittest.TestCase):
    """Mọi tên test, file test mà công cụ G2 tìm phải có trong mã test của repo."""

    @classmethod
    def setUpClass(cls):
        doc = lambda ds: {p: p.read_text(encoding='utf-8').replace("\\'", "'") for p in ds}
        cls.php = doc(GOC.glob('tests/**/*.php'))
        cls.e2e = doc(GOC.glob('tests/e2e/*.ts'))
        cls.mau = [re.compile(''.join('.+?' if re.fullmatch(r'\$\{[^}]*\}', p) else re.escape(p) for p in re.split(r'(\$\{[^}]*\})', m)))
                   for c in cls.e2e.values() for m in re.findall(r'\b(?:test|it|describe)(?:\.\w+)*\(\s*`([^`]*\$\{[^`]*)`', c)]

    def co_trong_e2e(self, ten):
        return any(ten in c for c in self.e2e.values()) or any(m.fullmatch(ten) for m in self.mau)

    def test_ten_test_pest_va_playwright(self):
        thieu = []
        for so, s in g2.tat_ca_spec():
            if s[0] == 'pest' and not any(s[1] in c for c in self.php.values()):
                thieu.append((so, s[1]))
            if s[0] == 'pw' and not self.co_trong_e2e(s[1]):
                thieu.append((so, s[1]))
        self.assertEqual(thieu, [])

    def test_file_test_co_du_so_test(self):
        thieu = []
        for so, s in g2.tat_ca_spec():
            if s[0] not in ('pest-file', 'vitest-file'):
                continue
            p = GOC / s[2]
            n = len(re.findall(r'^\s*(?:it|test)\(', p.read_text(encoding='utf-8'), re.M)) if p.is_file() else 0
            if n < s[3]:
                thieu.append((so, s[2], n))
        self.assertEqual(thieu, [])

    def test_du_22_muc(self):
        so = set(g2.KIEM_TEST) | {19, 20, 21}
        self.assertEqual(sorted(so), list(range(1, 23)))


if __name__ == '__main__':
    unittest.main()
