"""Tìm đoạn sườn núi đi lên để ghép sáu ảnh thành một dãy núi (bậc thang A1–C2). suon.py <ra> <nui3.json>
Mỗi ảnh: dò đường chân trời theo cột, tìm ô rộng tw có sườn lên đúng độ dốc; vẽ tờ duyệt cho bậc 1-5 (suon) và bậc 6 (dinh)."""
import io, json, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, "tools/anh-tu")
from tim_tu import UA
ra = Path(sys.argv[1]); ra.mkdir(parents=True, exist_ok=True)
L = json.loads(Path(sys.argv[2]).read_text())
R = .1646

def tai(t):
    for lan in range(3):
        try:
            a = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(t["url"], headers={"User-Agent": UA}), timeout=60).read())).convert("RGB")
            return a.resize((960, round(a.height * 960 / a.width)), Image.LANCZOS)
        except Exception:  # noqa: BLE001
            time.sleep(4 * (lan + 1))

def chan(a):
    x = np.asarray(a.filter(ImageFilter.GaussianBlur(1.5)).convert("LAB"), dtype=float)
    H, W, _ = x.shape; y = np.full(W, -1)
    ref = x[2:10].mean(0)
    song = np.ones(W, bool)
    for r in range(8, H - 4, 1):
        d = np.abs(x[r] - ref); dd = d[:, 0] * .9 + d[:, 1] + d[:, 2]
        het = song & (dd > 20)
        y[het] = r; song &= ~het
        if not song.any(): break
        ref = np.where(song[:, None], ref * .93 + x[r] * .07, ref)
    return y

def do(k):
    t = L[k]; a = tai(t)
    if a is None: return []
    y = chan(a); H = a.height; kq = {}
    med = np.array([np.median(y[max(0, i - 4):i + 5]) for i in range(960)])
    ok = np.abs(y - med) < 12
    g = np.asarray(a.convert("L"), dtype=float)
    for tw in (120, 150, 190, 240, 310):
        U = tw / R
        for x0 in range(6, 954 - tw, 6):
            s = med[x0:x0 + tw + 1]
            if s.min() < 25 or ok[x0:x0 + tw].mean() < .93: continue
            y0, y1 = np.median(s[:5]), np.median(s[-5:]); len_ = (y0 - y1) / tw; dinh = s.min()
            if np.abs(np.diff(s)).max() > tw * .25: continue
            # đáy phải đủ sâu
            for loai, e in (("suon", .30), ("dinh", .57)):
                if (e - .085) * U > H - y0 - 2: continue
                if loai == "suon":
                    if not .3 < len_ < .5 or y1 - dinh > .1 * tw or s.max() - y0 > .08 * tw: continue
                    sai = abs(len_ - .4) * 6
                else:
                    if not .05 < len_ < .5 or not .3 < (y0 - dinh) / tw < .6 or y1 - dinh < .06 * tw: continue
                    sai = 0
                p = g[int(dinh):min(H, int(y0 + tw)), x0:x0 + tw]
                net = np.abs(np.diff(p, axis=1)).mean()
                diem = min(net, 12) / 6 - sai + (tw >= 150) * .5
                if loai not in kq or diem > kq[loai][0]: kq[loai] = (float(diem), loai, k, x0, tw, float(y0), float(y1), float(dinh))
    out = []
    for v in kq.values():
        _, loai, _, x0, tw, y0, y1, dinh = v; U = tw / R; e = .30 if loai == "suon" else .57
        day = y0 + e * U; tren = dinh - .35 * tw
        o = a.crop((x0, round(max(0, tren)), x0 + tw, round(min(H, day)))); o = o.resize((118, round(o.height * 118 / tw)), Image.LANCZOS)
        out.append((v, o))
    return out

with ThreadPoolExecutor(6) as p: kq = [x for r in p.map(do, range(len(L))) for x in r]
for loai, cao, n in (("suon", 300, 130), ("dinh", 480, 78)):
    ds = sorted([x for x in kq if x[0][1] == loai], key=lambda x: -x[0][0]); print(loai, len(ds))
    json.dump([x[0] for x in ds], open(ra / f"{loai}.json", "w"))
    moi = 26 if loai == "suon" else 13
    for s in range(0, min(n, len(ds)), moi * 2 if loai == "suon" else moi * 2):
        lo = ds[s:s + moi * 2]; c = 13; hang = (len(lo) - 1) // c + 1
        to = Image.new("RGB", (c * 122, hang * (cao + 16)), "white"); b = ImageDraw.Draw(to)
        for j, (v, o) in enumerate(lo):
            x, y = j % c * 122, j // c * (cao + 16); to.paste(o.crop((0, 0, 118, min(o.height, cao))), (x, y)); b.text((x + 2, y + cao + 2), str(v[2]), fill="black")
        to.save(ra / f"{loai}-{s // (moi * 2) + 1}.jpg", quality=85)
