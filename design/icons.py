"""Sinh icon app (public/icons) và favicon (public/favicon.ico) theo giao diện L: nền xanh mực, chữ L màu ngà, chấm màu mơ.

Bản tạm cho tới khi có logo của người dùng (design/logo/). File tĩnh nên không theo công tắc giao diện: lùi về giao diện cũ thì
icon vẫn là bản này.

Chạy: python3 design/icons.py   (cần Pillow, fontTools, brotli; font lấy từ node_modules/@fontsource/wix-madefor-display)
"""

import io
import sys
from pathlib import Path

from fontTools.ttLib import TTFont
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT = ROOT / "node_modules/@fontsource/wix-madefor-display/files/wix-madefor-display-latin-800-normal.woff2"
INK = "#161a25"  # --color-ink của giao diện L (sáng), cũng là theme_color của manifest
NGA = "#faf6f1"  # --color-paper
MO = "#f5ac69"  # --color-nhan
CO_FAVICON = [(16, 16), (32, 32), (48, 48)]


def font(px: int) -> ImageFont.FreeTypeFont:
    tt = TTFont(str(FONT))
    tt.flavor = None
    buf = io.BytesIO()
    tt.save(buf)
    buf.seek(0)
    return ImageFont.truetype(buf, px)


def icon(size: int, maskable: bool = False) -> Image.Image:
    # Vẽ ở 4 lần cỡ rồi thu nhỏ để nét mịn
    s = size * 4
    img = Image.new("RGB", (s, s), INK) if maskable else Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if not maskable:
        d.rounded_rectangle([0, 0, s - 1, s - 1], radius=round(s * 0.22), fill=INK)
    safe = 0.8 if maskable else 1.0  # icon maskable: nội dung nằm trong vùng an toàn 80%
    f = font(round(s * 0.66 * safe))
    box = d.textbbox((0, 0), "L", font=f)
    w, h = box[2] - box[0], box[3] - box[1]
    r = round(s * 0.062 * safe)  # bán kính chấm
    gap = round(s * 0.035 * safe)
    x0 = (s - (w + gap + 2 * r)) / 2  # chữ và chấm cùng căn giữa
    y0 = (s - h) / 2
    d.text((x0 - box[0], y0 - box[1]), "L", font=f, fill=NGA)
    cx, cy = x0 + w + gap + r, y0 + h - r  # chấm ngồi trên đường chân chữ
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=MO)
    return img.resize((size, size), Image.LANCZOS)


def main(out: Path = ROOT / "public/icons", favicon: Path | None = None) -> None:
    out.mkdir(parents=True, exist_ok=True)
    icon(192).save(out / "icon-192.png")
    icon(512).save(out / "icon-512.png")
    icon(512, maskable=True).save(out / "icon-maskable-512.png")
    # Favicon: một file .ico chứa ba cỡ, trình duyệt tự lấy /favicon.ico
    icon(256).save(favicon or out.parent / "favicon.ico", format="ICO", sizes=CO_FAVICON)


if __name__ == "__main__":
    main(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "public/icons")
