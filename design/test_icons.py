"""Test design/icons.py: cỡ, nền trong suốt ở góc, icon maskable kín nền, màu giao diện L, favicon ba cỡ, lỗi khi thiếu font."""

import sys
import tempfile
import unittest
from pathlib import Path

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parent))
import icons  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
INK = (0x16, 0x1A, 0x25)


class IconsTest(unittest.TestCase):
    def test_sinh_du_ba_icon_va_favicon_dung_co(self):
        with tempfile.TemporaryDirectory() as d:
            icons.main(Path(d) / "icons")
            sizes = {p.name: Image.open(p).size for p in (Path(d) / "icons").iterdir()}
            ico = Image.open(Path(d) / "favicon.ico")
            co = sorted(ico.info["sizes"])
        self.assertEqual(sizes, {"icon-192.png": (192, 192), "icon-512.png": (512, 512), "icon-maskable-512.png": (512, 512)})
        self.assertEqual(ico.format, "ICO")
        self.assertEqual(co, [(16, 16), (32, 32), (48, 48)])

    def test_icon_thuong_bo_goc_trong_suot_maskable_kin_nen(self):
        thuong = icons.icon(192).convert("RGBA")
        mask = icons.icon(512, maskable=True).convert("RGBA")
        self.assertEqual(thuong.getpixel((0, 0))[3], 0)
        self.assertEqual(mask.getpixel((0, 0)), (*INK, 255))

    def test_nen_xanh_muc_chu_nga_cham_mo(self):
        img = icons.icon(512).convert("RGB")
        diem = list(img.getdata())
        self.assertEqual(img.getpixel((256, 40)), INK)
        self.assertTrue(any(min(p) > 235 for p in diem), "không thấy chữ màu ngà")
        self.assertTrue(any(r > 230 and 150 < g < 190 and 80 < b < 125 for r, g, b in diem), "không thấy chấm màu mơ")
        self.assertFalse(any(r > 180 and g < 110 and b < 110 for r, g, b in diem), "còn lề đỏ của giao diện cũ")

    def test_icon_maskable_noi_dung_nam_trong_vung_an_toan(self):
        img = icons.icon(512, maskable=True).convert("RGB")
        le = round(512 * 0.1)  # vùng an toàn 80%: 10% mỗi cạnh chỉ có nền
        for x in range(512):
            for y in range(512):
                if x < le or y < le or x >= 512 - le or y >= 512 - le:
                    self.assertEqual(img.getpixel((x, y)), INK, f"có nét ngoài vùng an toàn ở ({x}, {y})")

    def test_file_trong_public_la_ban_giao_dien_l(self):
        # Không so từng điểm ảnh với bản vừa sinh: Pillow khác bản thì nét mịn khác vài đơn vị
        for ten, co in (("icon-192.png", 192), ("icon-512.png", 512), ("icon-maskable-512.png", 512)):
            img = Image.open(ROOT / "public/icons" / ten).convert("RGB")
            diem = list(img.getdata())
            self.assertEqual(img.size, (co, co), ten)
            self.assertEqual(img.getpixel((co // 2, co // 12)), INK, f"{ten}: nền không phải xanh mực, chạy python3 design/icons.py")
            self.assertTrue(any(r > 230 and 150 < g < 190 and 80 < b < 125 for r, g, b in diem), f"{ten}: không thấy chấm màu mơ")
        ico = Image.open(ROOT / "public/favicon.ico")
        self.assertEqual(sorted(ico.info["sizes"]), [(16, 16), (32, 32), (48, 48)])

    def test_thieu_file_font_thi_bao_loi(self):
        cu = icons.FONT
        icons.FONT = Path("/khong/co/font.woff2")
        try:
            with self.assertRaises(FileNotFoundError):
                icons.icon(64)
        finally:
            icons.FONT = cu


if __name__ == "__main__":
    unittest.main()
