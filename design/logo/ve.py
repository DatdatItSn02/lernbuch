"""Vẽ logo Lernbuch (giao diện L): dấu "L." (nền xanh mực, chữ L ngà, chấm mơ) và chữ "Lernbuch" bằng Wix Madefor Display 800,
chữ đổi thành đường nét nên SVG không cần phông. Ghi design/logo/{dau,logo,logo-toi}.svg và public/logo/dau.svg
(dấu đứng trước chữ lb-logo ở đầu trang, resources/css/app.css).
Chạy: python3 design/logo/ve.py
"""

from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
FONT = ROOT / "node_modules/@fontsource/wix-madefor-display/files/wix-madefor-display-latin-800-normal.woff2"
INK, NGA, MO = "#161a25", "#faf6f1", "#f5ac69"
RA = Path(__file__).resolve().parent


def duong_chu(chu: str, co: float, x0: float, chan: float, gian: float = 0.0) -> tuple[str, float]:
    """Đường nét của chuỗi, chân chữ ở y=chan, cỡ co (px theo em). Trả (path d, bề rộng)."""
    tt = TTFont(str(FONT))
    gs, cmap, hm = tt.getGlyphSet(), tt.getBestCmap(), tt["hmtx"]
    k = co / tt["head"].unitsPerEm
    pen = SVGPathPen(gs)
    x = x0
    for c in chu:
        g = cmap[ord(c)]
        gs[g].draw(TransformPen(pen, (k, 0, 0, -k, x, chan)))
        x += hm[g][0] * k + gian
    return pen.getCommands(), x - x0 - gian


def khung_chu(chu: str) -> tuple[float, float, float, float]:
    tt = TTFont(str(FONT))
    gs = tt.getGlyphSet()
    b = BoundsPen(gs)
    gs[tt.getBestCmap()[ord(chu)]].draw(b)
    return b.bounds


def dau(x: float, y: float, s: float, nen: str = INK, chu: str = NGA) -> str:
    """Dấu vuông bo góc cỡ s ở (x, y): chữ L ngà và chấm mơ, cùng tỉ lệ với icon app (design/icons.py)."""
    tt = TTFont(str(FONT))
    upm = tt["head"].unitsPerEm
    co = s * 0.66
    x1, y1, x2, y2 = khung_chu("L")
    k = co / upm
    w, h = (x2 - x1) * k, (y2 - y1) * k
    r, gap = s * 0.062, s * 0.035
    lx = x + (s - (w + gap + 2 * r)) / 2
    chan = y + (s + h) / 2
    d, _ = duong_chu("L", co, lx - x1 * k, chan)
    cx, cy = lx + w + gap + r, chan - r
    return (f'<rect x="{x:.2f}" y="{y:.2f}" width="{s:.2f}" height="{s:.2f}" rx="{s * 0.22:.2f}" fill="{nen}"/>'
            f'<path d="{d}" fill="{chu}"/><circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r:.2f}" fill="{MO}"/>')


def svg(w: float, h: float, noi: str, ten: str) -> str:
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.2f} {h:.2f}" role="img" aria-label="{ten}">'
            f'<title>{ten}</title>{noi}</svg>\n')


def main() -> None:
    for noi in (RA, ROOT / "public/logo"):
        noi.mkdir(parents=True, exist_ok=True)
        (noi / "dau.svg").write_text(svg(64, 64, dau(0, 0, 64), "Lernbuch"), encoding="utf-8")
    s, co = 64, 44
    for ten, mau in (("logo.svg", INK), ("logo-toi.svg", NGA)):
        d, rong = duong_chu("Lernbuch", co, s + 16, 47, -0.6)
        nen, chu = (INK, NGA) if mau == INK else (NGA, INK)
        noi = dau(0, 0, s, nen, chu) + f'<path d="{d}" fill="{mau}"/>'
        (RA / ten).write_text(svg(s + 16 + rong + 2, s, noi, "Lernbuch"), encoding="utf-8")


if __name__ == "__main__":
    main()
