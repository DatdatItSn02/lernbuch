"""Test tu_kiem_g5.py bằng ci-results giả lập: đủ bằng chứng thì 23 mục đạt; phép đo trước 08/12 thì chưa chạy;
ai-thu sai khuôn, nightly hỏng thì chưa đạt; chi phí thiếu loại thì đạt một phần; file --tay hỏng thì mã 2. File test được dẫn ra phải có thật.

Chạy: python3 -m unittest tools/tu-kiem/test_tu_kiem_g5.py
"""
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import test_tu_kiem_g3 as tg3  # noqa: E402
import tu_kiem_g3 as g3  # noqa: E402
import tu_kiem_g5 as g5  # noqa: E402

LUC = '2026-12-09T00:00:00Z'

TAY = {'muc': [
    {'so': 20, 'nguon': 'chay_impeccable.py', 'luc': '2026-12-09', 'loi_impeccable': 0, 'luu_y_impeccable': 9, 'so_trang': 207},
    {'so': 23, 'nguon': 'app:so-loi --thu', 'luc': '2026-12-08', 'loi_server_mo': 0},
]}


def ai_thu(dat=True, luc=LUC, loai=g5.LOAI_AI_G5):
    return json.dumps({'model': 'gemini-3.1-flash-lite', 'luc': luc, 'tong': {'so_thuong': 12, 'dung_khuon': 12 if dat else 7, 'dat': dat,
                       'dong': ['✔ Đúng khuôn', '✔ Bài có lỗi cố ý mà AI nêu được lỗi: 5/5']}, 'cau': [{'loai': l} for l in loai]})


def chi_phi(thieu=()):
    muc = {m: {'micro': 100000, 'azure_giay': 600, 'thieu': list(thieu), 'khong_gioi_han': []} for m in ('tran', 'deu', 'nhe')}
    return json.dumps({'luc': LUC, 'theo_han_muc': {'free': muc, 'premium_1m': muc}})


class TuKiemG5(tg3.TuKiemG3):
    mod = g5
    so_muc = 23

    def setUp(self):
        super().setUp()
        self.tay = json.loads(json.dumps(TAY))
        f = self.files
        f['latest-ci-php.txt'] = tg3.log('php', [(g3.BUOC_AUDIT[0], True), (g5.BUOC_HIEU_NANG, True)])
        f['latest-cong-beta-cong-beta-zap.txt'] = tg3.log('cong-beta-zap', workflow='cong-beta') + f'Lúc: {LUC}\nKẾT QUẢ bảo mật: đạt (gitleaks 0)\n'
        f['cong-beta/khoi-phuc/ket-qua.json'] = json.dumps({'luc': LUC, 'dat': True, 'co_file_byte': 4568074, 'giay': {'tong': 49}})
        f['cong-beta/chi-phi-ai/ket-qua.json'] = chi_phi()
        f['ai-thu-g5/ket-qua.json'] = ai_thu()
        f['phat-am-thu/ket-qua.json'] = json.dumps({'ket_luan': {'nhan_chu': True}, 'nhan_chu': [{'id': 'dai', 'khop': 0.94}], 'giay_nhan_chu': 13})
        for i, n in enumerate(g5.NHANH_DIEN_TAP):
            f[f'runs/{i + 10}-dien-tap-dien-tap.txt'] = tg3.log('dien-tap', [('Diễn tập đạt: x', True)], ref=n, workflow='dien-tap')

    def test_file_tay_thieu_nguon_thi_ma_2(self):
        self.tay = {'muc': [{'so': 20, 'loi_impeccable': 0}]}
        code, data, _ = self.chay()
        self.assertEqual(code, 2)
        self.assertIsNone(data)


class TuKiemG5Rieng(unittest.TestCase):
    def mau(self):
        t = TuKiemG5('test_du_bang_chung_thi_moi_muc_dat')
        t.setUp()
        return t

    def test_ai_thu_sai_khuon_thi_chua_dat(self):
        t = self.mau()
        t.files['ai-thu-g5/ket-qua.json'] = ai_thu(dat=False)
        code, _, muc = t.chay()
        self.assertEqual(muc[13]['trang_thai'], 'chua_dat')
        self.assertEqual(code, 1)

    def test_ai_thu_thieu_loai_hay_truoc_moc_thi_khong_dat_tron(self):
        t = self.mau()
        t.files['ai-thu-g5/ket-qua.json'] = ai_thu(loai=('write',))
        _, _, muc = t.chay()
        self.assertEqual(muc[13]['trang_thai'], 'dat_mot_phan')
        self.assertIn('thiếu loại extract', ' '.join(muc[13]['bang_chung']))
        t.files['ai-thu-g5/ket-qua.json'] = ai_thu(luc='2026-12-01T00:00:00Z')
        _, _, muc = t.chay()
        self.assertEqual(muc[13]['trang_thai'], 'dat_mot_phan')

    def test_phep_do_truoc_08_12_thi_chua_chay(self):
        t = self.mau()
        t.files['cong-beta/tai/ket-qua.json'] = json.dumps({'luc': '2026-12-04T00:00:00Z', 'dat': True, 'bac': []})
        code, _, muc = t.chay()
        self.assertEqual(muc[15]['trang_thai'], 'chua_chay')
        self.assertIn('04/12/2026', muc[15]['bang_chung'][0])
        self.assertEqual(code, 0)

    def test_chi_phi_thieu_loai_thi_dat_mot_phan(self):
        t = self.mau()
        t.files['cong-beta/chi-phi-ai/ket-qua.json'] = chi_phi(thieu=['transcribe_daily'])
        _, _, muc = t.chay()
        self.assertEqual(muc[14]['trang_thai'], 'dat_mot_phan')
        self.assertIn('transcribe_daily', ' '.join(muc[14]['bang_chung']))

    def test_khong_co_khoi_phuc_moi_thi_dat_mot_phan(self):
        t = self.mau()
        del t.files['cong-beta/khoi-phuc/ket-qua.json']
        _, _, muc = t.chay()
        self.assertEqual(muc[18]['trang_thai'], 'dat_mot_phan')
        self.assertIn('việc 33', ' '.join(muc[18]['bang_chung']))


    def test_log_khong_ghi_gio_thi_lay_gio_commit_tren_ci_results(self):
        import subprocess
        import tu_kiem_cong as c
        t = self.mau()
        t.files['latest-cong-beta-cong-beta-zap.txt'] = tg3.log('cong-beta-zap', workflow='cong-beta') + 'KẾT QUẢ bảo mật: đạt (gitleaks 0)\n'
        t.chay()  # ghi file ra thư mục ci
        ci = t.dir / 'ci'
        self.assertIsNone(c.PhepDo(ci, 'zap').luc)  # chưa phải kho git: không rõ giờ, không tính cho G5
        moi_truong = {'GIT_AUTHOR_NAME': 'x', 'GIT_AUTHOR_EMAIL': 'x@x', 'GIT_COMMITTER_NAME': 'x', 'GIT_COMMITTER_EMAIL': 'x@x',
                      'GIT_COMMITTER_DATE': '2026-12-09T03:00:00+00:00', 'PATH': __import__('os').environ['PATH']}
        for lenh in (['init', '-q'], ['add', '-A'], ['commit', '-qm', 'x']):
            subprocess.run(['git', '-C', str(ci), *lenh], check=True, env=moi_truong)
        pd = c.PhepDo(ci, 'zap')
        self.assertEqual(pd.ngay(), '09/12/2026')
        self.assertTrue(pd.co(g5.MOC))
        moi_truong['GIT_COMMITTER_DATE'] = '2026-12-04T03:00:00+00:00'
        (ci / 'latest-cong-beta-cong-beta-zap.txt').write_text('x\n', encoding='utf-8')
        subprocess.run(['git', '-C', str(ci), 'commit', '-qam', 'cu'], check=True, env=moi_truong)
        self.assertFalse(c.PhepDo(ci, 'zap').co(g5.MOC))


if __name__ == '__main__':
    unittest.main()
