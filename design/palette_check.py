"""Kiểm bảng màu trong design/tokens.css: đổi OKLCH sang sRGB, kiểm gamut, tính tương phản WCAG 2.

Đọc thẳng tokens.css (khối @theme cho bản sáng, [data-theme="dark"] cho bản tối, [data-season=…] cho màu mùa,
hai khối [data-contrast="high"] cho bảng tương phản cao: kiểm ở mức 7:1 cho chữ và 4,5:1 cho viền, biểu tượng;
bốn khối [data-skin="l"…] của giao diện L, mỗi khối kiểm riêng với đúng các màu khai trong khối),
nên bảng màu và phép kiểm không lệch nhau. Ghi kết quả ra design/palette-check.json; có cặp không đạt thì thoát mã 1.

Chạy: python design/palette_check.py [--tokens đường/dẫn/tokens.css] [--out đường/dẫn/kết-quả.json]
"""
import argparse
import json
import math
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent

# (chữ hoặc hình, nền, mức tối thiểu): 4.5 cho chữ thường, 3.0 cho chữ lớn, viền, biểu tượng, vòng focus
PAIRS = [
    ("ink", "paper", 4.5), ("ink", "sheet", 4.5), ("ink-2", "sheet", 4.5), ("ink-2", "sunken", 4.5),
    ("ink-2", "paper", 4.5), ("ink-3", "sheet", 3.0),
    ("on-tim", "tim", 4.5), ("on-tim", "tim-strong", 4.5), ("tim", "sheet", 4.5), ("ink", "tim-tint", 4.5),
    ("danger", "sheet", 4.5), ("ink", "danger-tint", 4.5), ("warning-ink", "sheet", 4.5), ("info", "sheet", 4.5),
    ("focus", "sheet", 3.0), ("focus", "paper", 3.0), ("line-strong", "sheet", 3.0),
    ("der", "sheet", 4.5), ("die", "sheet", 4.5), ("das", "sheet", 4.5), ("plural", "sheet", 4.5),
    ("level-5", "sheet", 3.0), ("level-4", "sheet", 3.0),
    # Bút đỏ: số đến hạn, tích ngày; tai thẻ có chữ (mức 0–3 chữ mực, 4–5 chữ trắng ở bản sáng)
    ("pen", "sheet", 4.5), ("pen", "paper", 4.5), ("pen", "pen-tint", 4.5), ("pen", "tim-tint", 3.0),
    ("on-box", "box", 4.5), ("box-pen", "on-box", 4.5),
    *[(f"on-level-{i}", f"level-{i}", 4.5) for i in range(6)],
    # Màn hình học (nền giấy) và trạng thái di chuột của nút chấm, nút sao
    ("tim", "paper", 4.5), ("danger", "paper", 4.5), ("warning-ink", "paper", 4.5),
    ("der", "paper", 4.5), ("die", "paper", 4.5), ("das", "paper", 4.5), ("plural", "paper", 4.5),
    ("danger", "danger-tint", 4.5), ("tim", "tim-tint", 4.5), ("warning-ink", "sunken", 4.5),
    ("tim", "sunken", 3.0), ("ink-3", "paper", 3.0),
    # Nút chính màu nhấn (giao diện L: màu mơ)
    ("on-nhan", "nhan", 4.5), ("on-nhan", "nhan-strong", 4.5),
]

OKLCH = re.compile(r"--color-([\w-]+)\s*:\s*oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)")
SEASON = re.compile(r'\[data-season="(\w+)"\]\s*\{\s*--season\s*:\s*oklch\(\s*([\d.]+)%\s+([\d.]+)\s+([\d.]+)\s*\)')


def block(css: str, header: str) -> str:
    """Nội dung khối CSS bắt đầu bằng `header {` (không có khối lồng)."""
    start = css.find(header)
    if start < 0:
        raise ValueError(f"không thấy khối {header}")
    open_at = css.index("{", start)
    return css[open_at + 1: css.index("}", open_at)]


def parse_tokens(css: str):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    def colors(text):
        return {m[0]: (float(m[1]) / 100, float(m[2]), float(m[3])) for m in OKLCH.findall(text)}
    light = colors(block(css, "@theme"))
    dark = {**light, **colors(block(css, '[data-theme="dark"]'))}
    seasons = {m[0]: (float(m[1]) / 100, float(m[2]), float(m[3])) for m in SEASON.findall(css)}
    return light, dark, seasons


HC_LIGHT, HC_DARK = '[data-contrast="high"]', '[data-theme="dark"][data-contrast="high"]'


def parse_high_contrast(css: str):
    """Bảng màu tương phản cao (sáng, tối): bảng thường đè bằng hai khối [data-contrast="high"]; chưa có khối thì None."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    if HC_LIGHT not in css or HC_DARK not in css:
        return None
    light, dark, seasons = parse_tokens(css)
    def colors(header):
        return {m[0]: (float(m[1]) / 100, float(m[2]), float(m[3])) for m in OKLCH.findall(block(css, header))}
    return {**light, **seasons, **colors(HC_LIGHT)}, {**dark, **colors(HC_DARK)}


# Giao diện L (<html data-skin="l">): bảng → (đầu khối, có phải tương phản cao). Mỗi khối phải khai đủ mọi màu của @theme,
# vì khối L đứng sau và cùng độ ưu tiên với [data-theme="dark"], [data-contrast="high"]: màu thiếu sẽ rơi về khối L sáng.
SKIN_L = [
    ("l-light", '[data-skin="l"]', False),
    ("l-dark", '[data-skin="l"][data-theme="dark"]', False),
    ("l-light-hc", '[data-skin="l"][data-contrast="high"]', True),
    ("l-dark-hc", '[data-skin="l"][data-theme="dark"][data-contrast="high"]', True),
]


def parse_skin_l(css: str):
    """Bốn bảng của giao diện L: (tên, màu khai trong khối, có phải tương phản cao); chưa có khối L thì []."""
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    if SKIN_L[0][1] not in css:
        return []
    out = []
    for ten, dau, cao in SKIN_L:
        pal = {m[0]: (float(m[1]) / 100, float(m[2]), float(m[3])) for m in OKLCH.findall(block(css, dau))}
        out.append((ten, pal, cao))
    return out


def need_high(need: float) -> float:
    """Mức của bảng tương phản cao: chữ 4.5 → 7 (WCAG AAA), chữ lớn, viền, biểu tượng 3 → 4.5."""
    return 7.0 if need >= 4.5 else 4.5


def oklch_to_linear_srgb(L, C, h):
    a, b = C * math.cos(math.radians(h)), C * math.sin(math.radians(h))
    l_ = L + 0.3963377774 * a + 0.2158037573 * b
    m_ = L - 0.1055613458 * a - 0.0638541728 * b
    s_ = L - 0.0894841775 * a - 1.2914855480 * b
    l, m, s = l_ ** 3, m_ ** 3, s_ ** 3
    return (4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
            -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
            -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)


def to_hex(lin):
    def enc(x):
        x = min(1.0, max(0.0, x))
        return 12.92 * x if x <= 0.0031308 else 1.055 * x ** (1 / 2.4) - 0.055
    return "#" + "".join(f"{round(enc(x) * 255):02x}" for x in lin)


def lum(lin):
    r, g, b = (min(1.0, max(0.0, x)) for x in lin)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(a, b):
    la, lb = sorted((lum(a), lum(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def check(css: str):
    light, dark, seasons = parse_tokens(css)
    report, bad = {}, []
    themes = [("light", {**light, **seasons}, False), ("dark", dark, False)]
    hc = parse_high_contrast(css)
    if hc:
        themes += [("light-hc", hc[0], True), ("dark-hc", hc[1], True)]
    goc = set(parse_tokens(css)[0])
    for ten, pal, cao in parse_skin_l(css):
        thieu = sorted(goc - set(pal))
        if thieu:
            bad.append(f"{ten}: khối thiếu màu {thieu}")
        themes.append((ten, pal, cao))
    for theme, pal, cao in themes:
        lin = {k: oklch_to_linear_srgb(*v) for k, v in pal.items()}
        out_gamut = sorted(k for k, v in lin.items() if any(x < -0.001 or x > 1.001 for x in v))
        pairs = []
        for fg, bg, need in PAIRS:
            if fg not in lin or bg not in lin:
                if theme.startswith("l-"):
                    continue  # đã báo "khối thiếu màu" ở trên
                bad.append(f"{theme}: thiếu màu {fg if fg not in lin else bg} trong tokens.css")
                continue
            need = need_high(need) if cao else need
            r = contrast(lin[fg], lin[bg])
            pairs.append({"fg": fg, "bg": bg, "ratio": round(r, 2), "need": need, "ok": r >= need})
            if r < need:
                bad.append(f"{theme}: {fg} trên {bg} = {r:.2f} < {need}")
        if out_gamut:
            bad.append(f"{theme}: ngoài gamut sRGB {out_gamut}")
        report[theme] = {
            "hex": {k: to_hex(v) for k, v in lin.items()},
            "oklch": {k: f"oklch({v[0] * 100:g}% {v[1]:g} {v[2]:g})" for k, v in pal.items()},
            "out_of_gamut": out_gamut,
            "pairs": pairs,
        }
    report["failures"] = bad
    return report


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--tokens", default=str(HERE / "tokens.css"))
    ap.add_argument("--out", default=str(HERE / "palette-check.json"))
    args = ap.parse_args(argv)
    report = check(Path(args.tokens).read_text(encoding="utf-8"))
    Path(args.out).write_text(json.dumps(report, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    total = sum(len(report[t]["pairs"]) for t in ("light", "dark"))
    passed = sum(p["ok"] for t in ("light", "dark") for p in report[t]["pairs"])
    print(f"Tương phản: {passed}/{total} cặp đạt WCAG 2 AA (sáng và tối)")
    if "light-hc" in report:
        total = sum(len(report[t]["pairs"]) for t in ("light-hc", "dark-hc"))
        passed = sum(p["ok"] for t in ("light-hc", "dark-hc") for p in report[t]["pairs"])
        print(f"Tương phản cao: {passed}/{total} cặp đạt (chữ 7:1, viền và biểu tượng 4,5:1)")
    bang_l = [t for t, _, _ in SKIN_L if t in report]
    if bang_l:
        total = sum(len(report[t]["pairs"]) for t in bang_l)
        passed = sum(p["ok"] for t in bang_l for p in report[t]["pairs"])
        print(f"Giao diện L: {passed}/{total} cặp đạt ({len(bang_l)} bảng)")
    for f in report["failures"]:
        print("  ✘", f)
    return 1 if report["failures"] else 0


if __name__ == "__main__":
    sys.exit(main())
