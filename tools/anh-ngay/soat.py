"""Soát vị trí từ trên ảnh mỗi ngày, chạy trên GitHub (workflow soat-anh).

Đọc database/data/anh-ngay.json, tải từng ảnh (bỏ ảnh ngừng dùng, "status": "off") bằng đúng link mà lệnh nạp sẽ dùng, kiểm ảnh có
lọt giới hạn của lệnh nạp không (JPEG, dưới 3 MB, rộng từ 1600px) rồi ghi vào thư mục ra:
  to-NN.jpg       tờ 3 x 4 ảnh đúng tỉ lệ, có lưới 10%, chấm đánh số ở tâm của vật mà từ gọi tên (từ chính viền đôi); từ có `label` thì
                  thêm khối nhãn cùng số đứng cạnh vật, đúng cỡ và chỗ như trên màn 1536px, vẽ mờ để thấy nó che gì; hai vạch xanh
                  là dải phần chính không được cắt (`keep`), dấu cộng ở điểm giữ; dưới mỗi ảnh ghi số thứ tự, mã ảnh và từ ứng với
                  từng chấm (toạ độ xem trong file json)
  anh/<mã>.jpg    ảnh sạch rộng 640px (để dựng thử khung cắt ở bản xem thử)
  kich-co.json    cỡ thật của từng ảnh theo mã; thêm ảnh mới thì chép cỡ của nó vào database/data/anh-ngay-kich-co.json
                  (test tests/js/anhNgayDuTu.test.ts cần cỡ thật để kiểm mọi từ đều hiện được)
Chấm phải nằm giữa vật mà từ gọi tên (trang giới thiệu phóng cận ảnh tại đó); khối nhãn không được che vật. Từ không có khối nhãn
thì nhãn đứng ngay trên chấm. Dùng: python3 tools/anh-ngay/soat.py <thư mục ra> [file json]
"""

import io
import json
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

UA = "LernbuchBot/1.0 (https://github.com/DatdatItSn02/lernbuch; soat vi tri tu tren anh)"
O_RONG, COT, HANG, CHU_CAO, HO = 600, 3, 4, 46, 8
# Giới hạn của lệnh app:nap-anh-ngay (config/anh_ngay.php): file_toi_da_kb, rong_toi_thieu
TOI_DA_KB, RONG_TOI_THIEU = 3072, 1600


LOI: dict[str, str] = {}


def khoi_nhan(w: dict, rong: float, cao: float) -> tuple[float, float, float, float]:
    """Khối nhãn (trái, trên, phải, dưới; px) của từ có `label` trên ảnh rộng x cao, như màn 1536px: mép gần vật ở đúng `label`, phần
    còn lại toả ra xa vật (hàm datNhan của resources/js/app/lib/anhNgay.ts; bề rộng ước lượng như tests/js/anhNgayDuTu.test.ts)."""
    ti = rong / 1536
    nr, nc = (46 + 8.2 * len(w["front"]) + 7 * len(w.get("vi") or "")) * ti, 44 * ti
    x, y = rong * w["label"][0] / 100, cao * w["label"][1] / 100
    dx, dy = x - rong * w["x"] / 100, y - cao * w["y"] / 100
    if abs(dx) >= abs(dy):
        return (x, y - nc / 2, x + nr, y + nc / 2) if dx >= 0 else (x - nr, y - nc / 2, x, y + nc / 2)
    return (x - nr / 2, y, x + nr / 2, y + nc) if dy >= 0 else (x - nr / 2, y - nc, x + nr / 2, y)


def kiem_ban_nap(noi_dung: bytes, dang: str | None, rong: int) -> str | None:
    """Vì sao lệnh nạp sẽ bỏ qua hay không bật ảnh này; None khi ổn."""
    if dang != "JPEG":
        return f"không phải JPEG ({dang})"
    if len(noi_dung) > TOI_DA_KB * 1024:
        return f"nặng {len(noi_dung) // 1024} KB, quá {TOI_DA_KB}"
    if rong < RONG_TOI_THIEU:
        return f"rộng {rong}px, chưa tới {RONG_TOI_THIEU}"
    return None


def tai(url: str) -> Image.Image | None:
    for lan in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
                noi_dung = r.read()
            anh = Image.open(io.BytesIO(noi_dung))
            LOI[url] = kiem_ban_nap(noi_dung, anh.format, anh.width) or ""
            return anh.convert("RGB")
        except urllib.error.HTTPError as e:
            LOI[url] = f"HTTP {e.code}"
            if e.code in (400, 403, 404, 410):  # ảnh đã bị gỡ hay bị từ chối: thử lại cũng vậy
                return None
            time.sleep(3 * (lan + 1))  # 429 khi tải dồn: chờ rồi thử lại
        except Exception as e:  # noqa: BLE001 - mạng chập chờn: thử lại
            LOI[url] = type(e).__name__
            time.sleep(3 * (lan + 1))
    return None


def o_anh(anh: Image.Image, so: int, a: dict, font: ImageFont.ImageFont, font_nho: ImageFont.ImageFont) -> Image.Image:
    cao = round(O_RONG * anh.height / anh.width)
    o = Image.new("RGB", (O_RONG, cao + CHU_CAO), (24, 24, 24))
    o.paste(anh.resize((O_RONG, cao), Image.LANCZOS), (0, 0))
    d = ImageDraw.Draw(o, "RGBA")
    for i in range(1, 10):
        x, y = O_RONG * i // 10, cao * i // 10
        mau = (255, 255, 0, 150) if i == 5 else (255, 255, 255, 90)
        d.line([(x, 0), (x, cao)], fill=mau, width=1)
        d.line([(0, y), (O_RONG, y)], fill=mau, width=1)
    for y in a.get("keep") or []:
        d.line([(0, cao * y / 100), (O_RONG, cao * y / 100)], fill=(0, 220, 120, 255), width=2)
    fx, fy = (a.get("focus") or [50, 50])[:2]
    px, py = O_RONG * fx / 100, cao * fy / 100
    d.line([(px - 9, py), (px + 9, py)], fill=(0, 255, 255, 255), width=3)
    d.line([(px, py - 9), (px, py + 9)], fill=(0, 255, 255, 255), width=3)
    chu = [f"{so:02d} {a['code']}"]
    for i, w in enumerate(a.get("words") or [], 1):
        x, y = O_RONG * w["x"] / 100, cao * w["y"] / 100
        if w.get("label"):
            t, tr, p, du = khoi_nhan(w, O_RONG, cao)
            d.rectangle([t, tr, p, du], fill=(20, 24, 40, 165), outline=(255, 255, 255, 255), width=1)
            d.text(((t + p) / 2, (tr + du) / 2), str(i), fill=(255, 255, 255, 255), font=font, anchor="mm")
        if w.get("main"):
            d.ellipse([x - 17, y - 17, x + 17, y + 17], outline=(255, 255, 255, 255), width=2)
        d.ellipse([x - 13, y - 13, x + 13, y + 13], fill=(220, 30, 30, 255), outline=(255, 255, 255, 255), width=2)
        d.text((x, y), str(i), fill=(255, 255, 255, 255), font=font, anchor="mm")
        chu.append(f"{i}{'*' if w.get('main') else ''} {w['front']}")
    d.text((6, cao + CHU_CAO // 2), "  |  ".join(chu), fill=(255, 255, 255, 255), font=font_nho, anchor="lm")
    return o


def phong(co: int) -> ImageFont.ImageFont:
    """Phông có đủ chữ Đức (ä, ö, ü, ß): DejaVu có sẵn trên máy của GitHub; thiếu thì dùng phông mặc định của Pillow."""
    for ten in ("DejaVuSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "LiberationSans-Regular.ttf"):
        try:
            return ImageFont.truetype(ten, co)
        except OSError:
            continue
    return ImageFont.load_default(size=co)


def main(ra: Path, file_json: Path) -> None:
    ds = [a for a in json.loads(file_json.read_text(encoding="utf-8")) if a.get("status") != "off"]
    (ra / "anh").mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(3) as pool:
        cac_anh = list(pool.map(lambda a: tai(a["url"]), ds))
    font, font_nho = phong(16), phong(15)
    kich_co, thieu, o_ds = {}, [], []
    for so, (a, anh) in enumerate(zip(ds, cac_anh), 1):
        if anh is None:
            thieu.append(a["code"])
            continue
        kich_co[a["code"]] = [anh.width, anh.height]
        anh.resize((640, round(640 * anh.height / anh.width)), Image.LANCZOS).save(ra / "anh" / f"{a['code']}.jpg", quality=74)
        o_ds.append(o_anh(anh, so, a, font, font_nho))
    moi_to = COT * HANG
    for t in range(0, len(o_ds), moi_to):
        nhom = o_ds[t : t + moi_to]
        hang = [nhom[i : i + COT] for i in range(0, len(nhom), COT)]
        cao_hang = [max(o.height for o in h) for h in hang]
        to = Image.new("RGB", (COT * (O_RONG + HO) - HO, sum(cao_hang) + HO * (len(hang) - 1)), (60, 60, 60))
        y = 0
        for h, ch in zip(hang, cao_hang):
            for c, o in enumerate(h):
                to.paste(o, (c * (O_RONG + HO), y))
            y += ch + HO
        to.save(ra / f"to-{t // moi_to + 1:02d}.jpg", quality=84)
    (ra / "kich-co.json").write_text(json.dumps(kich_co, ensure_ascii=False, indent=1), encoding="utf-8")
    hong = 0
    for a in ds:
        if a["code"] in thieu:
            print(f"✘ không tải được {a['code']}: {LOI.get(a['url'], '?')}")
        elif LOI.get(a["url"]):
            hong += 1
            print(f"✘ lệnh nạp sẽ không nhận {a['code']}: {LOI[a['url']]}")
    print(f"KẾT QUẢ: {len(o_ds)}/{len(ds)} ảnh tải được, {hong} ảnh ngoài giới hạn của lệnh nạp, {(len(o_ds) + moi_to - 1) // moi_to} tờ")
    if thieu or hong:
        sys.exit(1)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).parents[2] / "database" / "data" / "anh-ngay.json")
