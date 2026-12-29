"""Ghép dãy núi A1-C2 của bậc thang (resources/css/bac-thang.css) từ sáu ảnh khác nhau.

Dùng: python3 tools/anh-chang/ghep_day_nui.py <thư mục ảnh gốc> <ra>   (ra: đường dẫn không đuôi, vd public/img/chang/day-nui6)
Đọc design/anh-day-nui.json: mỗi ảnh có ma (tên file ảnh gốc, rộng 2560px), x và rong (cột cắt, tính theo ảnh rộng 960px),
y (tuỳ chọn): độ sâu của sườn núi ở hai mép cột, đo bằng mắt.
Sườn núi của ảnh trước phải ra khỏi mép phải ở đúng độ cao mà ảnh sau bắt đầu (MOC), nên script dò đường núi ở hai mép cột cắt rồi
đặt ảnh theo đó; phần lệch còn lại thì trượt cột ảnh theo chiều dọc. Cần pillow, numpy.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

W, H = 2304, 1711
BUOC, LUI = 0.16762, 0.003  # chỗ nối nằm giữa khe của hai bậc ở mọi cỡ màn hình
MOC = [0.235, 0.300, 0.368, 0.434, 0.502, 0.575]  # độ cao sườn núi ở mép trái từng ảnh, tính từ chân, theo bề rộng dãy núi


def duong_nui(a):
    """Hàng đầu tiên không còn là trời, theo từng cột của ảnh rộng 960px."""
    x = np.asarray(a.filter(ImageFilter.GaussianBlur(1.5)).convert("LAB"), dtype=float)
    y = np.full(x.shape[1], -1.0)
    nen, troi = x[2:10].mean(0), np.ones(x.shape[1], bool)
    for r in range(8, x.shape[0] - 4):
        d = np.abs(x[r] - nen)
        cham = troi & (d[:, 0] * 0.9 + d[:, 1] + d[:, 2] > 20)
        y[cham] = r
        troi &= ~cham
        nen = np.where(troi[:, None], nen * 0.93 + x[r] * 0.07, nen)
    return np.array([np.median(y[max(0, i - 4):i + 5]) for i in range(len(y))])


def cot(a, y, x, rong, mep_trai, mep_phai, b0, b1, tay=None):
    """Một cột W*(b1-b0) x H; sườn núi ở mép trái cao mep_trai, mép phải cao mep_phai (None: để tự nhiên)."""
    k = a.width / 960
    w = b1 - b0
    ti = w / (rong * k)  # điểm ảnh ra trên điểm ảnh gốc
    y0, y1 = np.median(y[x:x + 4]) * k, np.median(y[x + rong - 4:x + rong]) * k
    if tay:  # đo bằng mắt: núi trắng trên trời sáng, script dò sai
        y0, y1 = tay[0] * k, tay[1] * k
    lech0 = H - mep_trai * W - y0 * ti
    lech1 = lech0 if mep_phai is None else H - mep_phai * W - y1 * ti
    c = a.crop((round(x * k), 0, round((x + rong) * k), a.height)).resize((w, round(a.height * ti)), Image.LANCZOS)
    g = np.asarray(c, dtype=np.float32)
    ra = np.empty((H, w, 3), np.float32)
    hang = np.arange(H, dtype=np.float32)
    for i in range(w):
        s = np.maximum(hang - (lech0 + (lech1 - lech0) * i / max(1, w - 1)), 0)
        s = np.where(s > g.shape[0] - 1, 2 * (g.shape[0] - 1) - s, s)  # thiếu chân thì soi gương vài phần trăm cuối
        lo = np.floor(s).astype(int)
        hi = np.minimum(lo + 1, g.shape[0] - 1)
        ra[:, i] = g[lo, i] + (g[hi, i] - g[lo, i]) * (s - lo)[:, None]
    thieu = H - (lech0 + g.shape[0])
    print(f"  trượt {lech1 - lech0:+.0f}px, thiếu chân {max(0, thieu) / W:.3f}, thiếu trời {max(0, lech0) / W:.3f}, phóng {ti:.2f}")
    return ra


def main():
    goc, ra = Path(sys.argv[1]), sys.argv[2]
    anh = json.loads(Path(sys.argv[3] if len(sys.argv) > 3 else "design/anh-day-nui.json").read_text())["anh"]
    bien = [0] + [round((i * BUOC - LUI) * W) for i in range(1, 6)] + [W]
    to = np.empty((H, W, 3), np.float32)
    for i, m in enumerate(anh):
        a = Image.open(goc / f"{m['ma']}.jpg").convert("RGB")
        print(m["ma"])
        c = cot(a, duong_nui(a.resize((960, round(a.height * 960 / a.width)), Image.LANCZOS)), m["x"], m["rong"], MOC[i], MOC[i + 1] if i < 5 else None, bien[i], bien[i + 1], m.get("y"))
        to[:, bien[i]:bien[i + 1]] = c * m.get("sang", 1)
    im = Image.fromarray(np.clip(to, 0, 255).astype(np.uint8))
    for r in (800, 1600, 2304):
        (im if r == W else im.resize((r, round(H * r / W)), Image.LANCZOS)).save(f"{ra}-{r}.jpg", quality=80, progressive=True, optimize=True)


if __name__ == "__main__":
    main()
