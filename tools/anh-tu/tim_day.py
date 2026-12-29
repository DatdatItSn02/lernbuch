"""Đợt 4 (người dùng 30/12: A1, A2 phải đủ ảnh): tìm Pixabay, tờ duyệt dày: 3 cột x 14 từ, 4 ứng viên. tim_day.py <ra> <ds.json>"""
import io, json, os, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
sys.path.insert(0, str(Path(__file__).parent))
from tim_pixabay import UA, goi
from tim_pixabay_dot2 import BO
ra = Path(sys.argv[1]); ra.mkdir(parents=True, exist_ok=True); ds = json.loads(Path(sys.argv[2]).read_text()); khoa = os.environ["PIXABAY_KEY"]
F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 11)
def anh(u):
    for _ in range(2):
        try:
            return ImageOps.fit(Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=30).read())).convert("RGB"), (128, 96))
        except Exception:
            time.sleep(2)
def mot(q, het=False):
    p = {"q": q[:100], "image_type": "photo", "safesearch": "true", "per_page": 30, "order": "popular"}
    if not het: p["orientation"] = "horizontal"
    try: kq = goi(khoa, p)
    except Exception as e: print("lỗi", q, type(e).__name__); kq = {}
    time.sleep(0.62)
    return [{"id": h["id"], "anh": h["webformatURL"], "the": h.get("tags"), "trang": h.get("pageURL"), "tac_gia": h.get("user")} for h in kq.get("hits", []) if not h.get("isAiGenerated") and not any(t in (h.get("tags") or "").lower() for t in BO)]
dung = {}
W, H = 3 * (4 * 130 + 6), 14 * 112
for s in range(0, len(ds), 42):
    to = Image.new("RGB", (W, H), "white"); b = ImageDraw.Draw(to)
    with ThreadPoolExecutor(8) as pool:
        for j, t in enumerate(ds[s:s + 42]):
            u = mot(t["q"])
            if len(u) < 4 and len(t["q"].split()) > 2: u += [x for x in mot(" ".join(t["q"].split()[:2])) if x["id"] not in {y["id"] for y in u}]
            u.sort(key=lambda x: dung.get(x["id"], 0)); t["uv"] = u[:4]
            for x in t["uv"]: dung[x["id"]] = dung.get(x["id"], 0) + 1
            x0, y0 = j % 3 * 526, j // 3 * 112
            b.text((x0 + 2, y0 + 1), f"{t['n']} {t['de'][:34]}  ({t['q'][:34]})", fill="black", font=F)
            for k, a in enumerate(pool.map(lambda x: anh(x["anh"].replace("_640.", "_340.")), t["uv"])):
                if a: to.paste(a, (x0 + k * 130, y0 + 15))
    to.save(ra / f"to-{s // 42 + 1:02}.jpg", quality=80); print(s, flush=True)
    (ra / "kq.json").write_text(json.dumps(ds[:s + 42], ensure_ascii=False))
