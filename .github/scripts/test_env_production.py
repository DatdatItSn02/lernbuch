"""Test env-production.py: điền đúng mật khẩu, ký tự đặc biệt không làm hỏng .env.

Chạy: python3 -m unittest .github/scripts/test_env_production.py
"""
import importlib.util
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('env_production', HERE / 'env-production.py')
env_production = importlib.util.module_from_spec(spec)
spec.loader.exec_module(env_production)

MAU = 'DB_PASSWORD=__DB_PASSWORD__\nMAIL_PASSWORD=__MAIL_PASSWORD__\n'


class EnvProductionTest(unittest.TestCase):
    def test_dien_ca_hai_mat_khau(self):
        out = env_production.render(MAU, {'DB_PASSWORD': 'abc123', 'MAIL_PASSWORD': 'thu#Mat khau$1'})
        self.assertEqual(out, "DB_PASSWORD=abc123\nMAIL_PASSWORD='thu#Mat khau$1'\n")

    def test_mat_khau_co_nhay_don_thi_dung_nhay_kep_va_thoat_ky_tu(self):
        out = env_production.render(MAU, {'DB_PASSWORD': 'x', 'MAIL_PASSWORD': 'it\'s "a" $b\\c'})
        self.assertIn('MAIL_PASSWORD="it\'s \\"a\\" \\$b\\\\c"', out)

    def test_thieu_bi_mat_thi_de_trong_khong_de_lai_cho_giu_cho(self):
        out = env_production.render(MAU, {})
        self.assertNotIn('__', out)
        self.assertIn('MAIL_PASSWORD=\n', out)

    def test_mau_that_co_du_cho_dien(self):
        mau = (HERE.parents[1] / '.env.production.example').read_text(encoding='utf-8')
        self.assertIn('MAIL_PASSWORD=__MAIL_PASSWORD__', mau)
        self.assertIn('DB_PASSWORD=__DB_PASSWORD__', mau)
        out = env_production.render(mau, {'DB_PASSWORD': 'd', 'MAIL_PASSWORD': 'm'})
        self.assertNotIn('__DB_PASSWORD__', out)
        self.assertNotIn('__MAIL_PASSWORD__', out)
        self.assertIn('GEMINI_API_KEY=__GEMINI_API_KEY__', mau)
        self.assertNotIn('__GEMINI_API_KEY__', env_production.render(mau, {}))
        self.assertIn('AZURE_SPEECH_KEY=__AZURE_SPEECH_KEY__', mau)
        self.assertIn('AZURE_SPEECH_REGION=__AZURE_SPEECH_REGION__', mau)
        self.assertNotIn('__AZURE_SPEECH_', env_production.render(mau, {}))
        self.assertIn('GOOGLE_CLIENT_ID=__GOOGLE_CLIENT_ID__', mau)
        self.assertIn('GOOGLE_CLIENT_SECRET=__GOOGLE_CLIENT_SECRET__', mau)
        self.assertNotIn('__GOOGLE_', env_production.render(mau, {}))
        self.assertIn('SUPADATA_API_KEY=__SUPADATA_API_KEY__', mau)
        self.assertNotIn('__SUPADATA_', env_production.render(mau, {}))
        self.assertIn("SUPADATA_API_KEY='sd-1'", env_production.render(mau, {'SUPADATA_API_KEY': 'sd-1'}))
        # Giọng audio dự phòng: giọng nữ kerstin (03/12), có giấy phép dùng để bán trong tools/audio/giong.json
        self.assertIn('AUDIO_GIONG=de_DE-kerstin-low\n', env_production.render(mau, {}))

    def test_khoa_gemini_boc_nhay_thieu_thi_de_trong(self):
        mau = 'GEMINI_API_KEY=__GEMINI_API_KEY__\n'
        self.assertEqual(env_production.render(mau, {'GEMINI_API_KEY': 'AIza#x$y'}), "GEMINI_API_KEY='AIza#x$y'\n")
        self.assertEqual(env_production.render(mau, {}), 'GEMINI_API_KEY=\n')

    def test_khoa_azure_boc_nhay_thieu_thi_de_trong(self):
        mau = 'AZURE_SPEECH_KEY=__AZURE_SPEECH_KEY__\nAZURE_SPEECH_REGION=__AZURE_SPEECH_REGION__\n'
        ra = env_production.render(mau, {'AZURE_SPEECH_KEY': "a#b$c'd", 'AZURE_SPEECH_REGION': 'westeurope'})
        self.assertEqual(ra, 'AZURE_SPEECH_KEY="a#b\\$c\'d"\nAZURE_SPEECH_REGION=\'westeurope\'\n')
        self.assertEqual(env_production.render(mau, {}), 'AZURE_SPEECH_KEY=\nAZURE_SPEECH_REGION=\n')


    def test_khoa_google_boc_nhay_thieu_thi_de_trong(self):
        mau = 'GOOGLE_CLIENT_ID=__GOOGLE_CLIENT_ID__\nGOOGLE_CLIENT_SECRET=__GOOGLE_CLIENT_SECRET__\n'
        ra = env_production.render(mau, {'GOOGLE_CLIENT_ID': '123-abc.apps.googleusercontent.com', 'GOOGLE_CLIENT_SECRET': "GOC#x$y'z"})
        self.assertEqual(ra, "GOOGLE_CLIENT_ID='123-abc.apps.googleusercontent.com'\nGOOGLE_CLIENT_SECRET=\"GOC#x\\$y'z\"\n")
        self.assertEqual(env_production.render(mau, {}), 'GOOGLE_CLIENT_ID=\nGOOGLE_CLIENT_SECRET=\n')


class DienTapTest(unittest.TestCase):
    def mau(self):
        return (HERE.parents[1] / '.env.production.example').read_text(encoding='utf-8')

    def test_dien_tap_dung_database_thu_va_khong_co_khoa(self):
        env = {'STAGING_DB_PASSWORD': "s#t$g'1", 'DB_PASSWORD': 'Mk-That-9', 'MAIL_PASSWORD': 'Mk-Mail-9', 'GEMINI_API_KEY': 'Mk-Gem-9',
               'AZURE_SPEECH_KEY': 'Mk-Az-9', 'AZURE_SPEECH_REGION': 'Mk-Vung-9',
               'GOOGLE_CLIENT_ID': 'Mk-Gid-9', 'GOOGLE_CLIENT_SECRET': 'Mk-Gsec-9', 'SUPADATA_API_KEY': 'Mk-Sd-9'}
        out = env_production.render_dien_tap(self.mau(), env)
        dong = dict(d.split('=', 1) for d in out.splitlines() if '=' in d and not d.startswith('#'))
        self.assertEqual(dong['DB_DATABASE'], 'lernbuch_staging')
        self.assertEqual(dong['DB_USERNAME'], 'lernbuch_staging')
        self.assertEqual(dong['DB_PASSWORD'], '"s#t\\$g\'1"')
        self.assertEqual(dong['APP_KEY'], '')
        for k, v in {'APP_ENV': 'staging', 'AI_DRIVER': 'fake', 'PRON_DRIVER': 'fake', 'SUB_DRIVER': 'fake', 'MAIL_MAILER': 'log',
                     'QUEUE_CONNECTION': 'sync', 'SESSION_DRIVER': 'array', 'CACHE_STORE': 'array'}.items():
            self.assertEqual(dong[k], v, k)
        for k in ('GEMINI_API_KEY', 'AZURE_SPEECH_KEY', 'AZURE_SPEECH_REGION', 'MAIL_PASSWORD', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'SUPADATA_API_KEY'):
            self.assertNotIn(k, dong)
        for bi_mat in ('Mk-That-9', 'Mk-Mail-9', 'Mk-Gem-9', 'Mk-Az-9', 'Mk-Vung-9', 'Mk-Gid-9', 'Mk-Gsec-9', 'Mk-Sd-9', '__'):
            self.assertNotIn(bi_mat, out)

    def test_dien_tap_thieu_mat_khau_thi_loi(self):
        with self.assertRaises(ValueError) as e:
            env_production.render_dien_tap(self.mau(), {'DB_PASSWORD': 'THAT'})
        self.assertIn('STAGING_DB_PASSWORD', str(e.exception))

    def test_dien_tap_chay_lenh_thieu_mat_khau_ma_1(self):
        import subprocess
        import os
        env = {k: v for k, v in os.environ.items() if k != 'STAGING_DB_PASSWORD'}
        r = subprocess.run(['python3', str(HERE / 'env-production.py'), '--dien-tap'], env=env, capture_output=True, text=True)
        self.assertEqual(r.returncode, 1)
        self.assertEqual(r.stdout, '')
        self.assertIn('STAGING_DB_PASSWORD', r.stderr)


if __name__ == '__main__':
    unittest.main()
