"""Tải bản rộng 2560px của vài ảnh núi (Special:FilePath) để chọn ảnh cho bậc thang A1–C2. Dùng: tai.py <ra> <danh sách.json>"""
import io, json, sys, time, urllib.parse, urllib.request
from pathlib import Path
from PIL import Image
sys.path.insert(0, "tools/anh-tu")
from tim_tu import UA
ra = Path(sys.argv[1]); ra.mkdir(parents=True, exist_ok=True)
for t in json.loads(Path(sys.argv[2]).read_text()):
    u = "https://commons.wikimedia.org/wiki/Special:FilePath/" + urllib.parse.quote(t["t"][5:].replace(" ", "_")) + "?width=2560"
    for lan in range(3):
        try:
            a = Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=90).read())).convert("RGB")
            if a.width > 2560: a = a.resize((2560, round(a.height * 2560 / a.width)), Image.LANCZOS)
            a.save(ra / f"{t['ma']}.jpg", quality=90); print(t["ma"], a.size); break
        except Exception as e:  # noqa: BLE001
            print(t["ma"], e); time.sleep(10)
    time.sleep(1)
