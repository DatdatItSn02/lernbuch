"""python3 tools/lernweb/test_soat_a1_a2.py : kiểm các luật của soat_a1_a2.py trên bài tự viết (có ca hỏng)."""
import unittest

import soat_a1_a2 as s


def bo(loai, items, **them):
    return {'group_id': 'K01.S01.B04.Ü1', 'type': loai, 'prompt': 'Ergänzen Sie. — Complete.', 'items': items, **them}


def cau(q, a, mode, **sp):
    return {'item_id': 'K01.S01.B04.Ü1.01', 'q': q, 'a': a, 'options': sp.pop('options', None), 'answer_spec': {'mode': mode, **sp}}


def loai(e):
    ra = []
    s.soat_bo(e, lambda l, ma, muc, ghi='': ra.append(l))
    return ra


GAP = 'exact_candidates_with_manual_fallback'


class Soat(unittest.TestCase):
    def test_bo_lanh(self):
        g = cau('Ich ___ Tom.', 'bin', GAP)
        self.assertEqual(loai(bo('gap', [g, g])), [])
        o = [{'id': 'a', 'text': 'ja'}, {'id': 'b', 'text': 'nein'}]
        m = cau('Gut?', 'a', 'option_id', options=o, correct_option_id='a')
        self.assertEqual(loai(bo('mc', [m, m])), [])

    def test_trac_nghiem_hong(self):
        o = [{'id': 'a', 'text': 'ja'}, {'id': 'b', 'text': 'ja'}]
        m = cau('Gut?', 'c', 'option_id', options=o, correct_option_id='c')
        self.assertEqual(loai(bo('mc', [m, m])), ['mc_dap_an_ngoai_lua_chon', 'lua_chon_trung'] * 2)
        m = cau('Gut?', 'a', 'option_id', options=o[:1], correct_option_id='a')
        self.assertIn('mc_duoi_hai_lua_chon', loai(bo('mc', [m, m])))

    def test_dien_va_sap_xep(self):
        g = cau('Ich bin Tom.', 'bin', GAP)
        self.assertIn('gap_khong_cho_trong', loai(bo('gap', [g, g])))
        g = cau('___ und ___', 'a', GAP)
        self.assertIn('gap_nhieu_cho_mot_dap_an', loai(bo('gap', [g, g])))
        d = cau('Tom / heiße / ich', 'Ich heiße Tom.', 'manual_review', model_variants=['Ich heiße Tom.'])
        self.assertEqual(loai(bo('order', [d, d])), [])
        d = cau('Tom / bin / ich', 'Ich heiße Tom.', 'manual_review', model_variants=['Ich heiße Tom.'])
        self.assertIn('order_manh_khong_khop', loai(bo('order', [d, d])))

    def test_thieu(self):
        self.assertEqual(loai(bo('gap', [])), ['bo_rong'])
        c = cau('', None, GAP)
        self.assertEqual(loai(bo('gap', [c, c])), ['cau_khong_de', 'cau_khong_dap_an'] * 2)
        self.assertIn('loi_dan_khong_co_tieng_anh', loai(bo('write', [cau('A?', 'B', 'open_response')], prompt='Schreiben Sie.')))
        t = cau('A.', 'x', 'boolean_label', correct_label='wahr')
        self.assertEqual(loai(bo('tf', [t, t])), ['tf_nhan_la'] * 2)

    def test_ngu_lieu(self):
        w = [cau('A?', 'B', 'open_response')]
        self.assertIn('can_ngu_lieu_khong_co', loai(bo('write', w, prompt='Sehen Sie das Bild an. — Look.')))
        self.assertEqual(loai(bo('write', w, prompt='Sehen Sie das Bild an. — Look.', source_block_ids=['K01.S06.B02'])), [])
        self.assertEqual(loai(bo('say', w, prompt='Bitten. — Requests with picture cards.')), ['the_tranh_chi_co_chu'])

    def test_tieng_anh(self):
        duc, anh = {'immer', 'sein', 'in', 'er'}, {'sometimes', 'never', 'always', 'me', 'in'}
        o = [{'id': 'a', 'text': 'sometimes'}, {'id': 'b', 'text': 'never'}]
        self.assertTrue(s.co_tieng_anh({'q': 'manchmal:', 'options': o}, duc, anh))
        self.assertTrue(s.co_tieng_anh({'q': 'Er gefällt ___. (me)'}, duc, anh))
        self.assertFalse(s.co_tieng_anh({'q': 'Er ___ da. (sein)'}, duc, anh))


if __name__ == '__main__':
    unittest.main()
