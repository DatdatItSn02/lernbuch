"""Test tu_kiem_g3.py bằng ci-results giả lập: đủ bằng chứng thì 22 mục đạt; thiếu phép đo thì đạt một phần hay chưa chạy;
test hỏng, nightly hỏng, đo tải chưa đạt thì chưa đạt; file --tay hỏng thì mã 2. File test được dẫn ra phải có thật.

Chạy: python3 -m unittest tools/tu-kiem/test_tu_kiem_g3.py
"""
import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path

import sys

GOC = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))
import tu_kiem_cong as c  # noqa: E402
import tu_kiem_g3 as g3  # noqa: E402

CO = ('may-tinh', 'dien-thoai')


def log(job, buoc=(), duoi='', status='success', ref='main', run=500, workflow='ci'):
    dau = '\n'.join(f'{"✔" if ok else "✘"} {b}' for b, ok in buoc)
    return f'workflow: {workflow}  job: {job}  status: {status}\ncommit: abcdef1234567  ref: {ref}  run: {run}\n\n{dau}\n\n----- cuối log -----\n{duoi}\n'


def dong_dat(specs):
    ra = []
    for _, s in specs:
        if s[1].startswith('tests/e2e/'):
            ra += [['dat', 'playwright', co, s[1], 'x đạt WCAG 2.2 AA'] for co in CO]
        else:
            ra.append(['dat', 'vitest' if s[1].endswith('.ts') or s[1].endswith('.tsx') else 'pest', '-', s[1], 'x'])
    return ra


def ci_files(specs):
    dong = dong_dat(specs)
    files = {
        'ket-qua/php/ket-qua.tsv': [d for d in dong if d[1] == 'pest'],
        'ket-qua/web/ket-qua.tsv': [d for d in dong if d[1] != 'pest'],
        'latest-ci-php.txt': log('php', [(g3.BUOC_AUDIT[0], True)]),
        'latest-ci-web.txt': log('web', [(g3.BUOC_AUDIT[1], True)]),
        'latest-windows-setup.txt': log('setup', workflow='windows'),
        'cong-beta/tai/ket-qua.json': json.dumps({'luc': '2026-12-09T00:00:00Z', 'dat': True, 'bac': [
            {'ten': 'bậc 1', 'dat': True, 'nhom': {'trang': {'p95': 251}, 'api-doc': {'p95': 366}}},
            {'ten': 'bậc 2', 'dat': True, 'nhom': {'trang': {'p95': 438}, 'api-doc': {'p95': 604}}}]}),
        'cong-beta/lighthouse/ket-qua.json': json.dumps({'luc': '2026-12-09T00:00:00Z', 'trang': [{'trang': '/', 'P': 98, 'dat': True, 'ly': []}]}),
        'cong-beta/khoi-phuc/ket-qua.json': json.dumps({'dat': True, 'co_file_byte': 4568074, 'giay': {'tong': 49}}),
        'cong-beta/kiem-ngoai/ket-qua.json': json.dumps({'luc': '2026-12-09T00:00:00Z', 'muc': [{'ten': '/up trả 200', 'dat': True}]}),
        'cong-beta/do-viec-hoc/ket-qua.json': json.dumps({'luc': 1796355978, 'quay_lai': []}),
        'latest-cong-beta-cong-beta-zap.txt': log('cong-beta-zap', duoi='', workflow='cong-beta') + 'KẾT QUẢ bảo mật: đạt (gitleaks 0)\n',
        'runs/280-ci-deploy.txt': log('deploy', duoi='Cả thư mục nhà: 451M\nDatabase: 51.0M (113 bảng)\n'),
    }
    for i, n in enumerate(('work/g3-tuan5', 'work/g3-tuan7', 'work/g3-tuan8', 'work/g3-tuan9')):
        files[f'runs/{i + 1}-dien-tap-dien-tap.txt'] = log('dien-tap', [('Diễn tập đạt: x', True)], ref=n, workflow='dien-tap')
    for n in c.NIGHTLY:
        files[f'latest-{n}.txt'] = log(n.removeprefix('nightly-'), workflow='nightly')
    return files


TAY = {'muc': [
    {'so': 17, 'nguon': 'chay_impeccable.py', 'luc': '2026-12-08', 'loi_impeccable': 0, 'luu_y_impeccable': 9, 'so_trang': 213},
    {'so': 19, 'nguon': 'ước tính', 'luc': '2026-12-08', 'du_bao_90_ngay_mb': 640, 'cach_tinh': 'x'},
    {'so': 21, 'nguon': 'app:so-loi --thu', 'luc': '2026-12-08', 'loi_server_mo': 0},
    {'so': 22, 'nguon': 'gh run list --workflow giam-sat', 'luc': '2026-12-08', 'giam_sat_da_chay': True},
]}


class TuKiemG3(unittest.TestCase):
    mod = g3
    so_muc = 22

    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.files = ci_files(list(self.mod.tat_ca_spec()))
        self.tay = json.loads(json.dumps(TAY))

    def chay(self):
        ci = self.dir / 'ci'
        for ten, nd in self.files.items():
            p = ci / ten
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(nd if isinstance(nd, str) else ''.join('\t'.join(d) + '\n' for d in nd), encoding='utf-8')
        tay = self.dir / 'tay.json'
        tay.write_text(json.dumps(self.tay, ensure_ascii=False), encoding='utf-8')
        out = self.dir / 'kq.json'
        with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            code = self.mod.main(['--ci', str(ci), '--tay', str(tay), '--out', str(out)])
        data = json.loads(out.read_text(encoding='utf-8')) if out.exists() else None
        return code, data, ({m['so']: m for m in data['muc']} if data else {})

    def test_du_bang_chung_thi_moi_muc_dat(self):
        code, data, muc = self.chay()
        khong_dat = {so: (m['trang_thai'], m['bang_chung']) for so, m in muc.items() if m['trang_thai'] != 'dat'}
        self.assertEqual(khong_dat, {})
        self.assertEqual(code, 0)
        self.assertEqual(sorted(muc), list(range(1, self.so_muc + 1)))

    def test_mot_test_hong_thi_muc_do_chua_dat(self):
        f = 'ket-qua/php/ket-qua.tsv'
        self.files[f] = [['hong' if i == 0 else d[0], *d[1:]] for i, d in enumerate(self.files[f])]
        code, _, muc = self.chay()
        self.assertEqual(code, 1)
        self.assertIn('chua_dat', {m['trang_thai'] for m in muc.values()})

    def test_nightly_hong_thi_chua_dat(self):
        self.files['latest-nightly-php-mysql-4.txt'] = log('php-mysql-4', [('composer audit (lỗ hổng đã biết của gói PHP)', False)], status='failure', workflow='nightly')
        code, _, muc = self.chay()
        self.assertEqual(code, 1)
        so = next(s for s, m in muc.items() if 'Windows' in m['ten'])
        self.assertEqual(muc[so]['trang_thai'], 'chua_dat')
        self.assertIn('composer audit', ' '.join(muc[so]['bang_chung']))

    def test_thieu_phep_do_va_phan_tay_thi_khong_dat_tron(self):
        for k in [k for k in self.files if k.startswith('cong-beta/')]:
            del self.files[k]
        self.tay = {'muc': []}
        code, data, muc = self.chay()
        self.assertEqual(code, 0)
        self.assertGreater(data['tong']['chua_chay'] + data['tong']['dat_mot_phan'], 3)
        self.assertEqual(data['tong']['chua_dat'], 0)

    def test_file_tay_thieu_nguon_thi_ma_2(self):
        self.tay = {'muc': [{'so': 17, 'loi_impeccable': 0}]}
        code, data, _ = self.chay()
        self.assertEqual(code, 2)
        self.assertIsNone(data)

    def test_file_test_duoc_dan_ra_co_that(self):
        self.assertEqual(c.tim_tep(GOC, [s for _, s in self.mod.tat_ca_spec()]), [])
        for _, s in self.mod.tat_ca_spec():
            if s[0] == 'pest':
                self.assertTrue(c.tim_ten(GOC, s[1]), s[1])


class TuKiemG3Rieng(unittest.TestCase):
    def test_tai_chua_dat_thi_chua_dat(self):
        t = TuKiemG3('test_du_bang_chung_thi_moi_muc_dat')
        t.setUp()
        t.files['cong-beta/tai/ket-qua.json'] = json.dumps({'dat': False, 'bac': [{'ten': 'bậc 1', 'dat': False, 'nhom': {}}, {'ten': 'bậc 2', 'dat': True, 'nhom': {}}]})
        code, _, muc = t.chay()
        self.assertEqual(muc[13]['trang_thai'], 'chua_dat')
        self.assertEqual(code, 1)

    def test_chi_con_http_sang_https_thi_bao_mat_dat_mot_phan(self):
        t = TuKiemG3('test_du_bang_chung_thi_moi_muc_dat')
        t.setUp()
        t.files['cong-beta/kiem-ngoai/ket-qua.json'] = json.dumps({'muc': [{'ten': '/up trả 200', 'dat': True}, {'ten': 'HTTP chuyển sang HTTPS', 'dat': False}]})
        _, _, muc = t.chay()
        self.assertEqual(muc[15]['trang_thai'], 'dat_mot_phan')
        self.assertIn('Force HTTPS', ' '.join(muc[15]['bang_chung']))


if __name__ == '__main__':
    unittest.main()
