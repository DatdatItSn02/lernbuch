import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(__file__))
import kiem_trung as k  # noqa: E402


class KiemTrung(unittest.TestCase):
    def tao(self, thu_muc, ten, chu):
        d = os.path.join(thu_muc, ten)
        with open(d, 'w', encoding='utf-8') as f:
            f.write(chu)
        return d

    def test_trung_va_khong_trung(self):
        nguon = 'Der Zug nach Leipzig fährt heute von Gleis sieben ab und kommt später an. ' * 200
        self.assertEqual(k.trung('Morgen fährt kein Bus zum Bahnhof in der Stadt.', nguon, 6), [])
        self.assertIn('der zug nach leipzig fährt heute', k.trung('Achtung: Der Zug nach Leipzig fährt heute nicht.', nguon, 6))

    def test_cau_lenh_chung_khong_tinh(self):
        self.assertEqual(k.trung('Schreiben Sie eine E-Mail an Herrn Stein.', 'Schreiben Sie eine E-Mail an Ihre Freundin.', 6), [])

    def test_ma_thoat(self):
        with tempfile.TemporaryDirectory() as t:
            de = self.tao(t, 'de-1.json', json.dumps({'phan': [{'doan': ['Im Park spielen heute viele Kinder mit einem roten Ball.']}]}))
            sach = self.tao(t, 'nguon.txt', 'wort ' * 1200 + 'Im Park spielen heute viele Kinder mit einem roten Ball.')
            khac = self.tao(t, 'khac.txt', 'anders ' * 1200)
            ngan = self.tao(t, 'ngan.txt', 'kurz')
            self.assertEqual(k.main([de, sach]), 1)
            self.assertEqual(k.main([de, khac]), 0)
            self.assertEqual(k.main([de, ngan]), 2)
            self.assertEqual(k.main([os.path.join(t, 'khong-co-*.json'), khac]), 2)


if __name__ == '__main__':
    unittest.main()
