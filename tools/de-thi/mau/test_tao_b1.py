"""Kiểm bộ dựng B1 bằng nội dung giả (chữ vô nghĩa, đủ số lượng): python3 tools/de-thi/mau/test_tao_b1.py"""
import copy
import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(__file__))
import tao_b1 as b  # noqa: E402


def chu(ma, n):
    """n từ khác nhau theo mã, để câu chứng minh chỉ nằm trong đúng một đoạn."""
    return ' '.join(f'{ma}w{i}' for i in range(n)) + '.'


def bo(so=1):
    m = f'b{so}'
    rf = lambda ma, bai, k, n: [(f'{m} {ma} Aussage {i}', i < k, bai) for i in range(n)]  # noqa: E731
    mc = lambda ma, bai, n: [(f'{m} {ma} Frage {i}', 'ja', ['nein', 'vielleicht'], bai) for i in range(n)]  # noqa: E731
    l1 = chu(f'{m}l1', 100)
    t = [chu(f'{m}l2{k}', 90) for k in range(2)]
    qc = [(f'Kurs {k}', chu(f'{m}qc{k}', 35)) for k in b.CHU]
    yk = [(f'Name{m}{i}', '30, Köln', chu(f'{m}yk{i}', 50), i < 3, chu(f'{m}yk{i}', 50)[:40]) for i in range(7)]
    l5 = chu(f'{m}l5', 190)
    # Một lượt lời tối đa 400 ký tự: mỗi lượt giả 30 từ
    h1 = [{'loi': [('Frau', chu(f'{m}h1{k}a', 30)), ('Frau', chu(f'{m}h1{k}b', 30))], 'rf': (f'{m} h1 Aussage {k}', k < 2, chu(f'{m}h1{k}a', 30)[:30]),
           'mc': (f'{m} h1 Frage {k}', 'ja', ['nein', 'vielleicht'], chu(f'{m}h1{k}b', 30)[:30])} for k in range(5)]
    h2 = [('Führerin', chu(f'{m}h2{k}', 30)) for k in range(9)]
    h3 = [(('Ali', 'Bea')[k % 2], chu(f'{m}h3{k}', 30)) for k in range(10)]
    ng = ['Moderatorin', 'Herr A', 'Frau B']
    h4 = [(ng[k % 3], chu(f'{m}h4{k}', 30)) for k in range(14)]
    return {
        'so': so,
        'l1': {'tieu_de': 'Blog', 'doan': [l1, chu(f'{m}l1b', 100), chu(f'{m}l1c', 90)], 'cau': rf('l1', l1[:40], 3, 6)},
        'l2': {'bai': [('Eins', [t[0], chu(f'{m}l2x', 90)], mc('l2a', t[0][:40], 3)), ('Zwei', [t[1], chu(f'{m}l2y', 90)], mc('l2b', t[1][:40], 3))]},
        'l3': {'anzeigen': qc, 'cau': [(f'{m} Situation {i}', b.CHU[i], qc[i][1][:40]) for i in range(6)] + [(f'{m} Situation 6', None, None)]},
        'l4': {'mo': 'Frage der Woche.', 'hoi': 'Ist {} dafür?', 'meinungen': yk},
        'l5': {'tieu_de': 'Hausordnung', 'doan': ['## Ruhe', l5], 'cau': mc('l5', l5[:40], 4)},
        'h1': h1,
        'h2': {'loi': h2, 'cau': mc('h2', h2[0][1][:40], 5)},
        'h3': {'loi': h3, 'cau': rf('h3', h3[0][1][:40], 3, 7)},
        'h4': {'nguoi': ng, 'loi': h4, 'cau': [(f'{m} h4 Meinung {i}', ng[i % 3], h4[i % 3][1][:40]) for i in range(8)]},
        's1': {'de': 'Situation.', 'y': ['a', 'b', 'c'], 'mau': chu('s1', 85)},
        's2': {'de': 'Forum.', 'y': ['Ihre Meinung'], 'mau': chu('s2', 85)},
        's3': {'de': 'Termin.', 'y': ['a', 'b'], 'mau': chu('s3', 45)},
        'p1': {'de': 'Planen.', 'y': ['a', 'b', 'c', 'd'], 'mau': chu('p1', 120)},
        'p2': {'thema': 'Thema?', 'mau': chu('p2', 200)},
        'p3': {'de': chu('p3', 70), 'mau': chu('p3m', 40)},
    }


def chay(cac_de):
    b.loi.clear(); b.canh_bao.clear(); b.da_hoi.clear()
    return b.dung(cac_de), list(b.loi)


class TaoB1(unittest.TestCase):
    def test_bo_hop_le_ra_bon_file_dung_khung(self):
        ra, loi = chay([bo(1), bo(2)])
        self.assertEqual(loi, [])
        self.assertEqual(b.canh_bao, [])
        self.assertEqual(sorted(ra), [f'goethe-b1-0{n}-{m}.json' for n in (1, 2) for m in 'hlps'])
        lesen, hoeren, viet, noi = (ra[f'goethe-b1-01-{m}.json'] for m in 'lhsp')
        self.assertEqual([len(p['cau']) for p in lesen['phan']], [6, 6, 7, 7, 4])
        self.assertEqual([len(p['cau']) for p in hoeren['phan']], [10, 5, 7, 8])
        self.assertEqual([p['diem'] for p in viet['phan']], [40, 40, 20])
        self.assertEqual([p['diem'] for p in noi['phan']], [33, 48, 19])
        self.assertEqual((lesen['thang']['raw_max'], viet['thang']['raw_max'], lesen['phut'], noi['phut']), (30, 100, 65, 30))
        self.assertEqual([c['q'][:3] for c in hoeren['phan'][3]['cau']][:2], ['23.', '24.'])
        self.assertEqual(len(lesen['phan'][2]['cau'][0]['sai']), 10)
        self.assertEqual(lesen['phan'][2]['cau'][6], {'q': '19. b1 Situation 6', 'a': b.KHONG, 'sai': [f'Anzeige {k}' for k in b.CHU], 'ev': None})
        self.assertEqual(noi['phan'][0]['kieu'], 'long')
        self.assertNotIn('kieu', noi['phan'][2])
        self.assertIn('keine offizielle Prüfung', lesen['gioi_thieu'])
        self.assertTrue(all(len(x['ma']) <= 18 for x in ra.values()))

    def test_loi_duoc_bao(self):
        def hong(sua):
            d = bo(1); sua(d)
            return ' | '.join(chay([d])[1])

        self.assertIn('l1 cần 6 câu', hong(lambda d: d['l1']['cau'].pop()))
        self.assertIn('câu chứng minh', hong(lambda d: d['l5']['cau'].__setitem__(0, ('Frage neu', 'ja', ['nein', 'vielleicht'], 'steht nicht im Text'))))
        self.assertIn('câu đúng', hong(lambda d: d['h3'].__setitem__('cau', [(q, True, e) for q, _, e in d['h3']['cau']])))
        self.assertIn('đúng một tình huống', hong(lambda d: d['l3']['cau'].__setitem__(0, ('Noch eine', None, None))))
        self.assertIn('nhiều nhất một lần', hong(lambda d: d['l3']['cau'].__setitem__(1, ('Noch eine', 'A', d['l3']['anzeigen'][0][1][:30]))))
        self.assertIn('trùng chữ', hong(lambda d: d['l2']['bai'][1][2].__setitem__(0, d['l2']['bai'][0][2][0][:3] + (d['l2']['bai'][1][1][0][:30],))))
        self.assertIn('mỗi người 1 đến 4 câu', hong(lambda d: d['h4'].__setitem__('cau', [(q, 'Herr A', d['h4']['loi'][1][1][:30]) for q, _, _ in d['h4']['cau']])))
        self.assertIn('câu chứng minh', hong(lambda d: d['h4']['cau'].__setitem__(0, (d['h4']['cau'][0][0], 'Frau B', d['h4']['loi'][0][1][:30]))))
        self.assertIn('dài quá 400', hong(lambda d: d['h2']['loi'].__setitem__(0, ('Führerin', 'x' * 401))))
        self.assertIn('thiếu hoặc sai khuôn', hong(lambda d: d.pop('p2')))
        self.assertIn('cần 3 đến 3 ý', hong(lambda d: d['s1']['y'].pop()))

    def test_hai_bo_trung_cau_hoi(self):
        a, c = bo(1), copy.deepcopy(bo(1)); c['so'] = 2
        self.assertIn('trùng chữ', ' | '.join(chay([a, c])[1]))


if __name__ == '__main__':
    unittest.main()
