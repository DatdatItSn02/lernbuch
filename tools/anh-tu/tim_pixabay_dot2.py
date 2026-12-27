"""Đợt 2 của ảnh thẻ từ: Pixabay cho các từ mà Wikimedia không có ảnh đạt (docs/ke-hoach-anh-tu-vung.md mục 6). Cần PIXABAY_KEY.

  tim  <ra> <danh sách.json> <k/n>  danh sách như của tim_dot2.py; ghi ket-qua-<k>.json và to-NNN.jpg (24 từ một tờ, 4 ứng viên)
  tai  <ra> <đã chọn.json> 1/1      [{"id", "tam"?}]: tải ảnh đã chọn, cắt đúng khung 640 × 480 vào <ra>/anh/pixabay-<id>.jpg,
                                    ghi <ra>/tac-gia.json (tác giả, trang gốc của từng ảnh)
Dưới 100 yêu cầu mỗi phút như điều khoản của Pixabay; không in địa chỉ có khoá.
"""

import io
import json
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image, ImageOps

sys.path.insert(0, str(Path(__file__).parent))
import tim_dot2  # noqa: E402
from tim_pixabay import UA, goi  # noqa: E402
from tim_tu import NHAY_CAM  # noqa: E402

BO = NHAY_CAM + ("ai generated", "ai-generated", "illustration", "render", "3d", "cartoon", "bikini")


def tim(khoa: str, q: str) -> list[dict]:
    kq = goi(khoa, {"q": q[:100], "image_type": "photo", "safesearch": "true", "orientation": "horizontal", "per_page": 20, "order": "popular"})
    time.sleep(0.8)
    ra = []
    for h in kq.get("hits", []):
        if any(t in (h.get("tags") or "").lower() for t in BO) or h.get("isAiGenerated"):
            continue
        ra.append({"id": h["id"], "anh": h.get("webformatURL"), "the": h.get("tags"), "trang": h.get("pageURL"), "tac_gia": h.get("user")})
        if len(ra) >= tim_dot2.TOI_DA:
            break
    return ra


def main() -> None:
    viec, ra = sys.argv[1], Path(sys.argv[2])
    khoa = os.environ.get("PIXABAY_KEY") or sys.exit("Thiếu PIXABAY_KEY")
    ra.mkdir(parents=True, exist_ok=True)
    ds = json.loads(Path(sys.argv[3]).read_text())
    if viec == "tim":
        k, n = (int(x) for x in sys.argv[4].split("/"))
        co = -(-len(ds) // n // 24) * 24
        ds = ds[(k - 1) * co:k * co]
        for i in range(0, len(ds), 24):
            for t in ds[i:i + 24]:
                t["ung_vien"] = tim(khoa, t["q"])
                print(f"{t['n']}. {t['de']} ({t['q']}): {len(t['ung_vien'])}", flush=True)
            tim_dot2.ve(ds[i:i + 24], ra / f"to-{(k - 1) * co // 24 + i // 24 + 1:03}.jpg")
            (ra / f"ket-qua-{k}.json").write_text(json.dumps(ds[:i + 24], ensure_ascii=False))
        return
    (ra / "anh").mkdir(exist_ok=True)
    so = {}
    for c in ds:
        h = (goi(khoa, {"id": c["id"]}).get("hits") or [None])[0]
        time.sleep(0.8)
        try:
            for u in (h["largeImageURL"], h["webformatURL"].replace("_640.", "_960."), h["webformatURL"]):  # có ảnh không còn bản 1280px
                try:
                    with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": UA}), timeout=60) as r:
                        a = ImageOps.exif_transpose(Image.open(io.BytesIO(r.read()))).convert("RGB")
                    break
                except urllib.error.HTTPError as e:
                    print(f"  {c['id']}: {e.code}", flush=True)
                    if u == h["webformatURL"]:
                        raise
        except Exception as e:  # noqa: BLE001 - ảnh đã gỡ hay mạng hỏng: bỏ ảnh đó
            print(f"  không tải được {c['id']}: {type(e).__name__}", flush=True)
            continue
        x, y = c.get("tam") or [50, 50]
        ImageOps.fit(a, (640, 480), Image.LANCZOS, centering=(x / 100, y / 100)).save(ra / "anh" / f"pixabay-{c['id']}.jpg", quality=82, optimize=True)
        so[str(c["id"])] = {"tac_gia": h.get("user"), "trang": h.get("pageURL")}
        (ra / "tac-gia.json").write_text(json.dumps(so, ensure_ascii=False, indent=0))
    print("KẾT QUẢ", json.dumps({"da_chon": len(ds), "tai_duoc": len(so)}))


if __name__ == "__main__":
    main()
