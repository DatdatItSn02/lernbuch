"""Test cho palette_check.py: đọc đúng tokens.css, bắt được cặp màu thiếu tương phản. Chạy: python -m unittest design/test_palette_check.py"""
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import palette_check  # noqa: E402

TOKENS = (HERE / "tokens.css").read_text(encoding="utf-8")


class PaletteCheckTest(unittest.TestCase):
    def test_doc_du_mau_sang_toi_va_mua(self):
        light, dark, seasons = palette_check.parse_tokens(TOKENS)
        self.assertEqual(len(light), 42)
        self.assertEqual(set(light), set(dark), "bản tối phải ghi đè đủ mọi màu của bản sáng")
        self.assertEqual(sorted(seasons), ["autumn", "spring", "summer", "winter"])
        self.assertEqual(light["paper"], (98.4 / 100, 0.006, 275.0))
        self.assertEqual(dark["paper"], (0.18, 0.02, 280.0))

    def test_bang_mau_hien_tai_dat_AA(self):
        report = palette_check.check(TOKENS)
        self.assertEqual(report["failures"], [])
        self.assertEqual(report["light"]["hex"]["tim"], "#442e9d")
        self.assertEqual(len(report["light"]["pairs"]), len(palette_check.PAIRS))

    def test_bang_tuong_phan_cao_dat_muc_7_va_4_5(self):
        report = palette_check.check(TOKENS)
        for theme in ("light-hc", "dark-hc"):
            pairs = report[theme]["pairs"]
            self.assertEqual(len(pairs), len(palette_check.PAIRS))
            self.assertTrue(all(p["need"] in (7.0, 4.5) and p["ok"] for p in pairs), theme)
            self.assertEqual(report[theme]["out_of_gamut"], [])
        # Màu không ghi đè thì lấy của bảng thường; màu ghi đè thì khác bảng thường
        self.assertEqual(report["light-hc"]["hex"]["sheet"], report["light"]["hex"]["sheet"])
        self.assertNotEqual(report["light-hc"]["hex"]["ink-2"], report["light"]["hex"]["ink-2"])
        self.assertNotEqual(report["dark-hc"]["hex"]["ink-2"], report["dark"]["hex"]["ink-2"])

    def test_tuong_phan_cao_lam_nhat_chu_phu_thi_bao_loi_o_bang_do(self):
        bad = TOKENS.replace("--color-ink-2: oklch(30% 0.04 282);", "--color-ink-2: oklch(45% 0.04 282);", 1)
        self.assertNotEqual(bad, TOKENS)
        failures = palette_check.check(bad)["failures"]
        self.assertTrue(failures)
        self.assertTrue(all(f.startswith("light-hc: ink-2 trên") for f in failures), failures)

    def test_chua_co_khoi_tuong_phan_cao_thi_chi_kiem_hai_bang_thuong(self):
        cu = TOKENS[:TOKENS.index("/* Tương phản cao")] + TOKENS[TOKENS.index('[data-season="spring"]'):]
        report = palette_check.check(cu)
        self.assertNotIn("light-hc", report)
        self.assertEqual(report["failures"], [])

    def test_co_y_lam_nhat_chu_phu_thi_bao_loi_dung_cap(self):
        bad = TOKENS.replace("--color-ink-2: oklch(45% 0.04 282);", "--color-ink-2: oklch(75% 0.04 282);", 1)
        self.assertNotEqual(bad, TOKENS)
        failures = palette_check.check(bad)["failures"]
        self.assertTrue(failures)
        self.assertTrue(all(f.startswith("light: ink-2 trên") for f in failures), failures)

    def test_thieu_mau_thi_bao_loi(self):
        bad = TOKENS.replace("--color-focus: oklch(52% 0.16 255);", "", 1)
        self.assertIn("light: thiếu màu focus trong tokens.css", palette_check.check(bad)["failures"])

    def test_mau_ngoai_gamut_thi_bao_loi(self):
        bad = TOKENS.replace("--color-tim: oklch(40% 0.17 285);", "--color-tim: oklch(40% 0.35 285);", 1)
        self.assertTrue(any("ngoài gamut" in f for f in palette_check.check(bad)["failures"]))

    def test_chay_dong_lenh_ghi_json_va_ma_thoat(self):
        with tempfile.TemporaryDirectory() as d:
            out = Path(d) / "kq.json"
            ok = subprocess.run([sys.executable, str(HERE / "palette_check.py"), "--out", str(out)], capture_output=True, text=True)
            self.assertEqual(ok.returncode, 0, ok.stdout + ok.stderr)
            self.assertEqual(json.loads(out.read_text(encoding="utf-8"))["failures"], [])
            bad_tokens = Path(d) / "tokens.css"
            bad_tokens.write_text(TOKENS.replace("--color-ink-2: oklch(45% 0.04 282);", "--color-ink-2: oklch(75% 0.04 282);", 1), encoding="utf-8")
            fail = subprocess.run([sys.executable, str(HERE / "palette_check.py"), "--tokens", str(bad_tokens), "--out", str(out)], capture_output=True, text=True)
            self.assertEqual(fail.returncode, 1)
            self.assertIn("ink-2", fail.stdout)


    # Giao diện L (data-skin="l")
    def test_giao_dien_l_du_bon_bang_va_dat(self):
        report = palette_check.check(TOKENS)
        self.assertEqual(report["failures"], [])
        for ten in ("l-light", "l-dark", "l-light-hc", "l-dark-hc"):
            self.assertIn(ten, report)
            self.assertEqual(len(report[ten]["pairs"]), len(palette_check.PAIRS))
            self.assertEqual(report[ten]["out_of_gamut"], [])
        self.assertNotEqual(report["l-light"]["hex"]["paper"], report["light"]["hex"]["paper"])

    def test_giao_dien_l_lam_nhat_chu_phu_thi_bao_loi_o_bang_l_sang(self):
        bad = TOKENS.replace("--color-ink-2: oklch(42% 0.02 265);", "--color-ink-2: oklch(80% 0.02 265);", 1)
        self.assertNotEqual(bad, TOKENS)
        failures = palette_check.check(bad)["failures"]
        self.assertTrue(failures)
        self.assertTrue(any(f.startswith("l-light: ink-2 trên") for f in failures), failures)
        self.assertFalse(any(f.startswith(("light:", "dark:")) for f in failures), failures)

    def test_giao_dien_l_khoi_thieu_mau_thi_bao_loi(self):
        bad = TOKENS.replace("    --color-pen: oklch(76% 0.13 50);\n", "", 1)
        self.assertNotEqual(bad, TOKENS)
        failures = palette_check.check(bad)["failures"]
        self.assertIn("l-dark: khối thiếu màu ['pen']", failures)

    def test_chua_co_giao_dien_l_thi_khong_kiem_bang_l(self):
        cu = TOKENS[:TOKENS.index("/* ===== Giao diện L")] + TOKENS[TOKENS.index('[data-season="spring"]'):]
        report = palette_check.check(cu)
        self.assertNotIn("l-light", report)
        self.assertEqual(report["failures"], [])


if __name__ == "__main__":
    unittest.main()
