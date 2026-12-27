"""Tải đúng địa chỉ sẽ ghi vào anh-tu.json (960px), cắt khung thẻ 4:3, vẽ tờ kiểm có số và từ. Dùng: kiem.py <ra> <danh sách.json>"""
import json, sys, time
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps
sys.path.insert(0, str(Path(__file__).parent))
from tim_dot2 import tai  # noqa: E402
ra, ds = Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text())
ra.mkdir(parents=True, exist_ok=True)
f = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 12)
W, H, C, R, hong = 176, 132, 9, 10, []
for i in range(0, len(ds), C * R):
    to = Image.new("RGB", (W * C, (H + 16) * R), "white")
    b = ImageDraw.Draw(to)
    for j, t in enumerate(ds[i:i + C * R]):
        a = tai(t["url"])
        x, y = j % C * W, j // C * (H + 16)
        if a is None or a.width < 640:
            hong.append([i + j, t["de"], t["url"], a and a.size])
        if a:
            to.paste(ImageOps.fit(a, (W - 3, H)), (x, y))
        b.text((x + 2, y + H), f"{i + j} {t['de']}"[:25], fill="black", font=f)
        time.sleep(0.15)
    to.save(ra / f"kiem-{i // (C * R) + 1:02}.jpg", quality=80)
    print("tờ", i // (C * R) + 1, flush=True)
(ra / "hong.json").write_text(json.dumps(hong, ensure_ascii=False))
print("KẾT QUẢ", len(ds), "hỏng", len(hong))
