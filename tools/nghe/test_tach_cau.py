"""Test tách câu phụ đề (tools/nghe/tach_cau.py), cả trường hợp lỗi. Chạy: python3 -m unittest tools/nghe/test_tach_cau.py

Mẫu ở tach_cau_mau.json là chữ tự soạn (không lấy phụ đề của ai); bản PHP dùng lại đúng file này.
"""
import json
import os
import re
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
import tach_cau as T  # noqa: E402

MAU = json.load(open(os.path.join(os.path.dirname(__file__), 'tach_cau_mau.json'), encoding='utf-8'))


def m(a, b, t):
    return {'start_ms': a, 'end_ms': b, 'text': t}


class TachCauTest(unittest.TestCase):
    def test_mau(self):
        self.assertGreaterEqual(len(MAU), 13)
        for r in MAU:
            with self.subTest(r['ten']):
                self.assertEqual(T.tach_cau(r['manh'], r['ngon_ngu']), r['cau'])

    def test_bat_bien(self):
        """Không mất chữ, mốc không lùi, câu không chồng lên câu sau."""
        for r in MAU:
            with self.subTest(r['ten']):
                ra = T.tach_cau(r['manh'], r['ngon_ngu'])
                goc = ' '.join(T.sach(x['text']) for x in r['manh'])
                goc = re.sub(r'\s+', ' ', re.sub(r'>>|(^|(?<=[.!?…]) )[-–—] ', ' ', goc)).strip()
                self.assertEqual(' '.join(c['text'] for c in ra), goc)
                for i, c in enumerate(ra):
                    self.assertLessEqual(c['start_ms'], c['end_ms'])
                    if i + 1 < len(ra):
                        self.assertLessEqual(c['end_ms'], ra[i + 1]['start_ms'])

    def test_cau_het_giua_manh(self):
        ra = T.tach_cau([m(0, 4000, 'Ich wohne in'), m(4000, 8000, 'Berlin. Wo wohnst du jetzt?')], 'de')
        self.assertEqual([c['text'] for c in ra], ['Ich wohne in Berlin.', 'Wo wohnst du jetzt?'])
        self.assertTrue(4000 < ra[1]['start_ms'] < 8000)

    def test_khong_ngat_o_viet_tat(self):
        ra = T.tach_cau([m(0, 6000, 'Das kostet ca. 3 Euro, z. B. im Supermarkt. Danke.')], 'de')
        self.assertEqual(len(ra), 1)   # "Danke." ngắn nên gộp vào câu trước
        self.assertFalse(T.het_cau('ca.', '3', 'de'))
        self.assertFalse(T.het_cau('3.', 'Mai', 'de'))
        self.assertTrue(T.het_cau('3.', 'Then', 'en'))
        self.assertTrue(T.het_cau('gut!"', 'Dann', 'de'))
        self.assertFalse(T.het_cau('gut,', 'dann', 'de'))

    def test_khong_dau_cau_khong_qua_dai(self):
        manh = [m(i * 3000, i * 3000 + 3000, 'wir gehen heute in die stadt und kaufen ein') for i in range(40)]
        ra = T.tach_cau(manh, 'de')
        self.assertGreater(len(ra), 10)
        self.assertLessEqual(max(len(c['text']) for c in ra), T.DAI_KHONG_DAU)

    def test_dau_vao_hong(self):
        self.assertEqual(T.tach_cau([], 'de'), [])
        self.assertEqual(T.tach_cau([m(0, 1000, ''), m(1000, 2000, '[Musik] >>')], 'de'), [])
        ra = T.tach_cau([m(9000, 1000, 'Ende vor Anfang.'), m(2000, None, 'Zweiter Satz kommt.')], 'de')
        self.assertEqual([c['start_ms'] for c in ra], sorted(c['start_ms'] for c in ra))
        with self.assertRaises((KeyError, TypeError, ValueError)):
            T.tach_cau([{'text': 'thiếu mốc'}], 'de')


if __name__ == '__main__':
    unittest.main()
