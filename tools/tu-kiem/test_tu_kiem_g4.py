"""Test tu_kiem_g4.py bằng ci-results giả lập: đủ bằng chứng thì 18 mục đạt; phép đo trước 09/12 thì chưa chạy; mục của người dùng
chưa báo thì chưa chạy; sao lưu ngoài cũ thì chưa đạt; file --tay hỏng thì mã 2. File test được dẫn ra phải có thật.

Chạy: python3 -m unittest tools/tu-kiem/test_tu_kiem_g4.py
"""
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import test_tu_kiem_g3 as tg3  # noqa: E402
import tu_kiem_g4 as g4  # noqa: E402

LUC = '2026-12-10T00:00:00Z'

TAY = {'muc': [
    {'so': 15, 'nguon': 'chay_impeccable.py', 'luc': '2026-12-09', 'loi_impeccable': 0, 'luu_y_impeccable': 9, 'so_trang': 240},
    {'so': 17, 'nguon': 'người dùng, việc 43', 'luc': '2026-12-12', 'dat': True, 'ket_qua': 'webhook thử mở gói đúng'},
    {'so': 18, 'nguon': 'người dùng, việc 48', 'luc': '2026-12-15', 'dat': True, 'ket_qua': 'đơn 99.000 đ, hoàn 99.000 đ'},
]}

KIEM_NGOAI = json.dumps({'luc': LUC, 'muc': [{'ten': '/up trả 200', 'dat': True}, {'ten': '/vi/preise trả 200', 'dat': True}]})
LIGHTHOUSE = json.dumps({'luc': LUC, 'trang': [{'trang': t, 'P': 95, 'dat': True, 'ly': []} for t in ('/', '/vi/preise', '/app/goi')]})


class TuKiemG4(tg3.TuKiemG3):
    mod = g4
    so_muc = 18

    def setUp(self):
        super().setUp()
        self.tay = json.loads(json.dumps(TAY))
        f = self.files
        f['cong-beta/kiem-ngoai/ket-qua.json'] = KIEM_NGOAI
        f['cong-beta/lighthouse/ket-qua.json'] = LIGHTHOUSE
        f['latest-cong-beta-cong-beta-zap.txt'] = tg3.log('cong-beta-zap', workflow='cong-beta') + f'Lúc: {LUC}\nKẾT QUẢ bảo mật: đạt (gitleaks 0)\n'
        f['cong-beta/sao-luu-ngoai/ket-qua.json'] = json.dumps({'luc': LUC, 'dat': True, 'byte': 4568074, 'tuoi_gio': 2.5})

    def test_file_tay_thieu_nguon_thi_ma_2(self):
        self.tay = {'muc': [{'so': 15, 'loi_impeccable': 0}]}
        code, data, _ = self.chay()
        self.assertEqual(code, 2)
        self.assertIsNone(data)


class TuKiemG4Rieng(unittest.TestCase):
    def mau(self):
        t = TuKiemG4('test_du_bang_chung_thi_moi_muc_dat')
        t.setUp()
        return t

    def test_nguoi_dung_chua_bao_thi_17_18_chua_chay(self):
        t = self.mau()
        t.tay = {'muc': [TAY['muc'][0]]}
        code, _, muc = t.chay()
        self.assertEqual(code, 0)
        self.assertEqual((muc[17]['trang_thai'], muc[18]['trang_thai']), ('chua_chay', 'chua_chay'))
        self.assertIn('việc 43', muc[17]['bang_chung'][0])

    def test_nguoi_dung_bao_hong_thi_chua_dat(self):
        t = self.mau()
        t.tay['muc'][2]['dat'] = False
        code, _, muc = t.chay()
        self.assertEqual(muc[18]['trang_thai'], 'chua_dat')
        self.assertEqual(code, 1)

    def test_chua_dat_secret_thi_sao_luu_dat_mot_phan(self):
        t = self.mau()
        del t.files['cong-beta/sao-luu-ngoai/ket-qua.json']
        _, _, muc = t.chay()
        self.assertEqual(muc[11]['trang_thai'], 'dat_mot_phan')
        self.assertIn('BACKUP_PASSPHRASE', ' '.join(muc[11]['bang_chung']))

    def test_sao_luu_cu_thi_chua_dat(self):
        t = self.mau()
        t.files['cong-beta/sao-luu-ngoai/ket-qua.json'] = json.dumps({'luc': LUC, 'dat': False, 'byte': 1, 'tuoi_gio': 30})
        code, _, muc = t.chay()
        self.assertEqual(muc[11]['trang_thai'], 'chua_dat')
        self.assertEqual(code, 1)

    def test_do_truoc_09_12_hay_ban_kiem_cu_thi_khong_dat_tron(self):
        t = self.mau()
        t.files['cong-beta/kiem-ngoai/ket-qua.json'] = json.dumps({'luc': '2026-12-08T00:00:00Z', 'muc': [{'ten': '/up trả 200', 'dat': True}]})
        _, _, muc = t.chay()
        self.assertEqual(muc[12]['trang_thai'], 'dat_mot_phan')
        t.files['cong-beta/kiem-ngoai/ket-qua.json'] = json.dumps({'luc': LUC, 'muc': [{'ten': '/up trả 200', 'dat': True}]})
        _, _, muc = t.chay()
        self.assertIn('bản kiem_ngoai.py cũ', ' '.join(muc[12]['bang_chung']))

    def test_chi_con_https_thi_dat_mot_phan(self):
        t = self.mau()
        t.files['cong-beta/kiem-ngoai/ket-qua.json'] = json.dumps({'luc': LUC, 'muc': [
            {'ten': '/vi/preise trả 200', 'dat': True}, {'ten': 'HTTP chuyển sang HTTPS', 'dat': False}]})
        code, _, muc = t.chay()
        self.assertEqual(muc[12]['trang_thai'], 'dat_mot_phan')
        self.assertIn('việc 22', ' '.join(muc[12]['bang_chung']))
        self.assertEqual(code, 0)

    def test_lighthouse_thieu_trang_mo_ban_thi_dat_mot_phan(self):
        t = self.mau()
        t.files['cong-beta/lighthouse/ket-qua.json'] = json.dumps({'luc': LUC, 'trang': [{'trang': '/', 'P': 95, 'dat': True, 'ly': []}]})
        _, _, muc = t.chay()
        self.assertEqual(muc[14]['trang_thai'], 'dat_mot_phan')


if __name__ == '__main__':
    unittest.main()
