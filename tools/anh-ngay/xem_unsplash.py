"""Tải bản nhỏ của các ảnh Unsplash trong một danh sách rồi vẽ tờ xem trong khung dẹt của trang Hôm nay. Chạy trên GitHub (workflow
thu-anh-unsplash). Tải thẳng từ link ảnh công khai (images.unsplash.com, link lấy từ trang tìm công khai), lần lượt từng ảnh, mỗi ảnh cách
nhau hơn một giây. Link tải của trang ảnh (/photos/<mã>/download) trả 401 cho máy, nên không dùng; bị từ chối thì ghi lại và bỏ ảnh đó.

Ghi vào thư mục ra: ung-vien.json (kèm link ảnh gốc images.unsplash.com, cỡ thật), to-NN.jpg.
Dùng: python3 tools/anh-ngay/xem_unsplash.py <thư mục ra> [file danh sách]
"""

import io
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).parent))
from tim_dep import UA, cua_so  # noqa: E402


def tai(anh: str, rong: int) -> tuple[bytes, str] | str:
    """Nội dung ảnh và link cuối cùng, hoặc lý do không tải được."""
    yc = urllib.request.Request(f"https://images.unsplash.com/photo-{anh}?fm=jpg&q=80&w={rong}", headers={"User-Agent": UA})
    for lan in range(3):
        try:
            with urllib.request.urlopen(yc, timeout=60) as r:
                loai = r.headers.get("Content-Type", "")
                return (r.read(), r.geturl()) if loai.startswith("image/") else f"trả về {loai or 'không rõ'}"
        except urllib.error.HTTPError as e:
            if e.code != 429:
                return f"HTTP {e.code}"
            time.sleep(min(int(e.headers.get("Retry-After") or 0) or 20 * (lan + 1), 90))
        except Exception as e:  # noqa: BLE001 - mạng chập chờn: thử lại
            time.sleep(4 * (lan + 1))
            loi = type(e).__name__
    return locals().get("loi", "HTTP 429")


def to_xem(ds: list[dict], ra: Path, cot: int = 4, hang: int = 8, o_rong: int = 336, o_cao: int = 224) -> None:
    """Mỗi ô một ảnh: phần sáng là dải máy tính hiện ra (1536 x 420), phần tối bị khung cắt."""
    font = ImageFont.load_default(size=17)
    for t in range(0, len(ds), cot * hang):
        to = Image.new("RGB", (cot * (o_rong + 5) - 5, hang * (o_cao + 5) - 5), (20, 20, 20))
        for k, a in enumerate(ds[t:t + cot * hang]):
            anh = a["_anh"]
            nh = anh.resize((o_rong, round(o_rong * anh.height / anh.width)), Image.LANCZOS)
            h = min(o_cao, nh.height)
            tren, duoi = round(a["cua_so"][0] / 100 * nh.height), round(a["cua_so"][1] / 100 * nh.height)
            toi = nh.point(lambda v: v * 88 // 100)
            toi.paste(nh.crop((0, tren, o_rong, duoi)), (0, tren))
            bo = max(0, min(nh.height - h, (tren + duoi) // 2 - h // 2))
            toi = toi.crop((0, bo, o_rong, bo + h))
            d = ImageDraw.Draw(toi)
            d.rectangle([0, 0, 42, 21], fill=(0, 0, 0))
            d.text((4, 1), str(a["so"]), fill=(255, 255, 255), font=font)
            to.paste(toi, ((k % cot) * (o_rong + 5), (k // cot) * (o_cao + 5)))
        to.save(ra / f"to-{t // (cot * hang) + 1:02d}.jpg", quality=80)


def main(ra: Path, tep: Path) -> None:
    ra.mkdir(parents=True, exist_ok=True)
    ds, loi = [], 0
    for so, muc in enumerate(json.loads(tep.read_text(encoding="utf-8"))["anh"], 1):
        ma = muc["ma"]
        kq = tai(muc["anh"], 1080)
        if isinstance(kq, str):
            loi += 1
            print(f"✘ {so} {ma}: {kq}", flush=True)
            if loi >= 6 and not ds:
                print("✘ Unsplash từ chối: dừng, không thử cách khác")
                break
        else:
            anh = Image.open(io.BytesIO(kq[0])).convert("RGB")
            tren, duoi, giu = cua_so(anh)
            anh.resize((1000, round(1000 * anh.height / anh.width)), Image.LANCZOS).save(ra / f"{muc['ma']}.jpg", quality=82)
            ds.append({"so": so, **muc, "url": kq[1].split("?")[0], "ti_le": round(anh.width / anh.height, 3),
                       "giu": round(giu, 2), "cua_so": [round(100 * tren), round(100 * duoi)], "_anh": anh})
        time.sleep(1.2)
    ngang = [a for a in ds if a["ti_le"] >= 1.3]
    to_xem(ngang, ra)
    (ra / "ung-vien.json").write_text(json.dumps([{k: v for k, v in a.items() if k != "_anh"} for a in ds], ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"KẾT QUẢ: {len(ds)} ảnh tải được, {loi} ảnh lỗi, {len(ngang)} ảnh ngang")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).with_name("unsplash-ung-vien.json"))
