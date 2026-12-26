"""Tải ảnh bìa đã chọn (tools/anh-ngay/bia-chon.json), thu nhỏ còn 1200 và 600px chiều rộng, chạy trên GitHub (workflow tai-bia).
Ảnh cần cỡ khác (ảnh phủ hết bề ngang màn hình) thì ghi cac_rong ở mục của nó, ví dụ [1920, 1200, 600]; luôn phải có 1200 và 600.

Ghi vào thư mục ra: <ten>-<cỡ>.jpg và bia.json (tên, cỡ, điểm nhìn, mô tả, nguồn, giấy phép) để chép vào
public/anh/bia/. Dùng: python3 tools/anh-ngay/tai_bia.py <thư mục ra> [file chọn]
"""

import io
import json
import sys
import time
import urllib.request
from pathlib import Path

from PIL import Image

UA = "LernbuchBot/1.0 (https://lernbuch.alwaysdata.net; tai anh bia)"


def tai(url: str) -> Image.Image | None:
    for lan in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
                return Image.open(io.BytesIO(r.read())).convert("RGB")
        except Exception as e:  # noqa: BLE001 - 429 khi tải dồn: chờ rồi thử lại
            print(f"  thử lại {lan + 1}: {e}", flush=True)
            time.sleep(4 * (lan + 1))
    return None


def main(ra: Path, file_chon: Path) -> None:
    cfg = json.loads(file_chon.read_text(encoding="utf-8"))
    ra.mkdir(parents=True, exist_ok=True)
    ke, loi = [], 0
    for a in cfg["anh"]:
        anh = tai(a["url"])
        if anh is None:
            print(f"✘ {a['ten']}: không tải được")
            loi += 1
            continue
        for rong in a.get("cac_rong", (1200, 600)):
            cao = round(anh.height * rong / anh.width)
            anh.resize((rong, cao), Image.LANCZOS).save(ra / f"{a['ten']}-{rong}.jpg", "JPEG", quality=78, optimize=True, progressive=True)
        ke.append({"ten": a["ten"], "rong": 1200, "cao": round(anh.height * 1200 / anh.width), "focus": a.get("focus", [50, 50]),
                   "alt_vi": a["alt_vi"], "alt_en": a["alt_en"], "nguon": a["trang"], "giay_phep": a["giay_phep"]})
        print(f"✔ {a['ten']}", flush=True)
        time.sleep(1)
    (ra / "bia.json").write_text(json.dumps(ke, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"KẾT QUẢ: {len(ke)} ảnh bìa, {loi} lỗi")
    if loi:
        sys.exit(1)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).with_name("bia-chon.json"))
