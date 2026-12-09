"""Test sao_luu_ngoai.sh ở chế độ --tu-file (cổng mở bán 1.7, mục tự kiểm 7): không SSH, không mạng."""
import gzip
import hashlib
import json
import os
import shutil
import subprocess
import tempfile
import time
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parent / 'sao_luu_ngoai.sh'
CO_GPG = shutil.which('gpg') is not None


@unittest.skipUnless(CO_GPG, 'máy không có gpg')
class SaoLuuNgoai(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.kq = self.tmp / 'kq'
        self.ra = self.tmp / 'ra'
        self.gnupg = self.tmp / 'gnupg'
        self.gnupg.mkdir(mode=0o700)

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def chay(self, file, mat_khau='mat-khau-thu', env_them=None):
        env = {**os.environ, 'KQ': str(self.kq), 'RA': str(self.ra), 'GNUPGHOME': str(self.gnupg), **(env_them or {})}
        if mat_khau is None:
            env.pop('BACKUP_PASSPHRASE', None)
        else:
            env['BACKUP_PASSPHRASE'] = mat_khau
        r = subprocess.run(['bash', str(SCRIPT), '--tu-file', str(file)], env=env, capture_output=True, text=True, timeout=120)
        kq = json.loads((self.kq / 'ket-qua.json').read_text()) if (self.kq / 'ket-qua.json').exists() else None
        return r, kq

    def ban_gzip(self, ten='ban.sql.gz', tuoi_gio=1):
        f = self.tmp / ten
        with gzip.open(f, 'wb') as g:
            g.write(b'-- dump thu\nCREATE TABLE t (id int);\n' * 200)
        luc = time.time() - tuoi_gio * 3600
        os.utime(f, (luc, luc))
        return f

    def giai_ma(self, mat_khau):
        gpg = next(self.ra.glob('*.gpg'))
        return subprocess.run(['gpg', '--batch', '--quiet', '--pinentry-mode', 'loopback', '--passphrase', mat_khau, '-d', str(gpg)],
                              env={**os.environ, 'GNUPGHOME': str(self.gnupg)}, capture_output=True, timeout=60)

    def test_ma_hoa_giai_ma_dung_bam(self):
        f = self.ban_gzip()
        bam = hashlib.sha256(f.read_bytes()).hexdigest()
        r, kq = self.chay(f)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertTrue(kq['dat'])
        self.assertEqual(kq['byte'], f.stat().st_size)
        self.assertLess(kq['tuoi_gio'], 2)
        self.assertNotIn('mat-khau-thu', r.stdout + r.stderr)
        ra = self.giai_ma('mat-khau-thu')
        self.assertEqual(ra.returncode, 0)
        self.assertEqual(hashlib.sha256(ra.stdout).hexdigest(), bam)
        self.assertNotIn(b'CREATE TABLE', next(self.ra.glob('*.gpg')).read_bytes())

    def test_mat_khau_sai_giai_ma_hong(self):
        r, _ = self.chay(self.ban_gzip())
        self.assertEqual(r.returncode, 0)
        self.assertNotEqual(self.giai_ma('sai').returncode, 0)

    def test_khong_phai_gzip_thi_dung(self):
        f = self.tmp / 'hong.sql.gz'
        f.write_bytes(b'khong phai gzip')
        r, kq = self.chay(f)
        self.assertNotEqual(r.returncode, 0)
        self.assertFalse(kq['dat'])
        self.assertIn('không phải gzip', r.stdout)
        self.assertEqual(list(self.ra.glob('*.gpg')), [])

    def test_ban_cu_hon_26_gio_khong_dat(self):
        r, kq = self.chay(self.ban_gzip(tuoi_gio=30))
        self.assertNotEqual(r.returncode, 0)
        self.assertFalse(kq['dat'])
        self.assertGreater(kq['tuoi_gio'], 26)

    def test_thieu_mat_khau_thi_dung(self):
        r, kq = self.chay(self.ban_gzip(), mat_khau=None)
        self.assertNotEqual(r.returncode, 0)
        self.assertFalse(kq['dat'])


class Workflow(unittest.TestCase):
    def test_khong_secret_thi_thoat_0(self):
        wf = (Path(__file__).resolve().parents[2] / '.github/workflows/sao-luu-ngoai.yml').read_text()
        self.assertIn('chưa bật', wf)
        self.assertIn('exit 0', wf)
        self.assertIn('retention-days: 30', wf)
        self.assertIn('*.gpg', wf)
        self.assertNotIn('.sql.gz\n', wf.split('upload-artifact')[1].split('\n\n')[0])


if __name__ == '__main__':
    unittest.main()
