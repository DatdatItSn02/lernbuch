"""Tải bản rộng 1600px của các ảnh đã chọn cho dải ảnh Hôm nay, để đặt vào khung thật ở bản xem thử (môi trường của Claude không ra
mạng được). Chạy trên GitHub (workflow thu-anh-chon), đọc tools/anh-ngay/chon-dep.json: [{"code", "url"}, …].

Ghi vào thư mục ra: <code>.jpg, kich-co.json ({code: [rộng, cao]} của bản tải về).
Dùng: python3 tools/anh-ngay/tai_chon.py <thư mục ra>
"""

import io
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image

UA = "LernbuchBot/1.1 (https://github.com/DatdatItSn02/lernbuch; anh phong canh cho trang Hom nay)"


def tai(url: str) -> Image.Image | str:
    loi = "không rõ"
    for lan in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=90) as r:
                return Image.open(io.BytesIO(r.read())).convert("RGB")
        except urllib.error.HTTPError as e:
            loi = f"HTTP {e.code}"
            if e.code in (401, 403, 404, 410):
                return loi
            time.sleep(min(int(e.headers.get("Retry-After") or 0) or 8 * (lan + 1), 90))
        except Exception as e:  # noqa: BLE001 - mạng chập chờn: thử lại
            loi = type(e).__name__
            time.sleep(4 * (lan + 1))
    return loi


def main(ra: Path) -> None:
    ra.mkdir(parents=True, exist_ok=True)
    ds = json.loads(Path(__file__).with_name("chon-dep.json").read_text(encoding="utf-8"))
    kich_co, loi = {}, 0
    for a in ds:
        anh = tai(a["url"])
        if isinstance(anh, str):
            loi += 1
            print(f"✘ {a['code']}: {anh}", flush=True)
            continue
        kich_co[a["code"]] = [anh.width, anh.height]
        rong = min(2600, anh.width)
        anh.resize((rong, round(rong * anh.height / anh.width)), Image.LANCZOS).save(ra / f"{a['code']}.jpg", quality=90)
        time.sleep(1)
    (ra / "kich-co.json").write_text(json.dumps(kich_co, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"KẾT QUẢ: {len(kich_co)} ảnh, {loi} lỗi")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
