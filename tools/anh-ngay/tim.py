"""Tìm ảnh cho bộ 100 ảnh mỗi ngày (giao diện L, việc 3b) trên Wikimedia Commons, chạy trên GitHub (workflow tim-anh).

Chỉ lấy ảnh CC0 hoặc phạm vi công cộng (không buộc ghi tên tác giả), ảnh ngang, rộng từ 2000px. Ghi vào thư mục ra:
  ung-vien.json   danh sách ảnh (số thứ tự, tiêu đề, url ảnh 1920px, trang mô tả, giấy phép, cỡ)
  to-NN.png       tờ ảnh nhỏ 4 x 5, mỗi ô có số thứ tự và lưới 10% để đặt nhãn từ theo phần trăm
Dùng: python3 tools/anh-ngay/tim.py <thư mục ra> [file chủ đề]
"""

import io
import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

API = "https://commons.wikimedia.org/w/api.php"
UA = "LernbuchBot/1.0 (https://lernbuch.alwaysdata.net; tim anh mau)"
GIAY_PHEP_DUOC = ("cc0", "public domain", "pd")
O_RONG, O_CAO, COT, HANG = 420, 280, 4, 5


def goi(params: dict) -> dict:
    url = API + "?" + urllib.parse.urlencode({**params, "format": "json", "formatversion": 2})
    yc = urllib.request.Request(url, headers={"User-Agent": UA})
    for lan in range(4):
        try:
            with urllib.request.urlopen(yc, timeout=40) as r:
                return json.load(r)
        except Exception:  # noqa: BLE001 - mạng chập chờn: thử lại
            time.sleep(2 * (lan + 1))
    return {}


def giay_phep_duoc(meta: dict) -> str | None:
    ten = (meta.get("LicenseShortName", {}).get("value") or "").strip()
    can_ghi = (meta.get("AttributionRequired", {}).get("value") or "").strip().lower()
    if can_ghi == "true":
        return None
    return ten if ten.lower().startswith(GIAY_PHEP_DUOC) else None


# Bỏ ảnh đồ vật chụp trong bảo tàng, bản đồ, ảnh tư liệu cũ
TU_BO = ("museum", "metropolitan", "rijksmuseum", "cleveland", "brooklyn", "smithsonian", "map", "postcard", "stereo", "lantern slide",
         "negative", "drawing", "painting", "engraving", "poster", "plate ", "bowl ")
CACH_TIM = (
    'insource:"unsplash.com" filetype:bitmap filew:>1999',  # ảnh gốc Unsplash trên Commons (CC0 thời đó)
    'insource:"pexels.com" filetype:bitmap filew:>1999',
    "filetype:bitmap filew:>1999 haswbstatement:P275=Q6938433",
)


def nam_chup(meta: dict) -> int | None:
    import re

    m = re.search(r"(1[89]\d\d|20\d\d)", meta.get("DateTimeOriginal", {}).get("value") or "")
    return int(m.group(1)) if m else None


def tim(chu_de: str, toi_da: int) -> list[dict]:
    trang = []
    for cach in CACH_TIM:
        kq = goi({
            "action": "query", "generator": "search", "gsrnamespace": 6, "gsrlimit": 50, "gsrsearch": f"{chu_de} {cach}",
            "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": 1920,
        })
        trang += sorted(kq.get("query", {}).get("pages", []), key=lambda p: p.get("index", 0))
        time.sleep(0.3)
    ra = []
    for tr in trang:
        if any(t in tr["title"].lower() for t in TU_BO):
            continue
        ii = (tr.get("imageinfo") or [{}])[0]
        w, h = ii.get("width", 0), ii.get("height", 0)
        gp = giay_phep_duoc(ii.get("extmetadata", {}))
        nam = nam_chup(ii.get("extmetadata", {}))
        if ii.get("mime") != "image/jpeg" or w < 2000 or w < h * 1.3 or w > h * 2.2 or not gp or (nam is not None and nam < 2005):
            continue
        ra.append({
            "chu_de": chu_de, "tieu_de": tr["title"], "url": ii.get("thumburl") or ii["url"],
            "trang": ii.get("descriptionurl"), "giay_phep": gp, "rong": w, "cao": h,
            "nho": ii.get("thumburl", "").replace("/1920px-", "/500px-"),  # cỡ chuẩn của Wikimedia, cỡ khác bị từ chối
        })
        if len(ra) >= toi_da:
            break
    return ra


def tai_nho(url: str) -> Image.Image | None:
    for lan in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40) as r:
                return Image.open(io.BytesIO(r.read())).convert("RGB")
        except Exception:  # noqa: BLE001 - 429 khi tải dồn: chờ rồi thử lại
            time.sleep(3 * (lan + 1))
    return None


def trang_den(anh: Image.Image) -> bool:
    """Ảnh gần như không màu (trắng đen, nâu đỏ cũ)."""
    hsv = anh.resize((64, 40)).convert("HSV")
    bao_hoa = [p[1] for p in hsv.getdata()]
    return sum(bao_hoa) / len(bao_hoa) < 35


def o_anh(anh: Image.Image, so: int, font: ImageFont.ImageFont) -> Image.Image:
    o = anh.resize((O_RONG, O_CAO), Image.LANCZOS)  # ép tỉ lệ: toạ độ phần trăm vẫn đúng
    d = ImageDraw.Draw(o)
    for i in range(1, 10):
        x, y = O_RONG * i // 10, O_CAO * i // 10
        mau = (255, 255, 0) if i == 5 else (255, 255, 255)
        d.line([(x, 0), (x, O_CAO)], fill=mau, width=1)
        d.line([(0, y), (O_RONG, y)], fill=mau, width=1)
    d.rectangle([0, 0, 46, 24], fill=(0, 0, 0))
    d.text((4, 3), str(so), fill=(255, 255, 255), font=font)
    return o


def main(ra: Path, file_chu_de: Path) -> None:
    cfg = json.loads(file_chu_de.read_text(encoding="utf-8"))
    ra.mkdir(parents=True, exist_ok=True)
    da_co, ung_vien = set(), []
    for cd in cfg["chu_de"]:
        for a in tim(cd, cfg.get("moi_chu_de", 5)):
            if a["tieu_de"] in da_co:
                continue
            da_co.add(a["tieu_de"])
            a["so"] = len(ung_vien) + 1
            ung_vien.append(a)
        print(f"{cd}: tổng {len(ung_vien)}", flush=True)
        time.sleep(0.5)
    font = ImageFont.load_default(size=18)
    from concurrent.futures import ThreadPoolExecutor

    with ThreadPoolExecutor(4) as pool:
        cac_anh = list(pool.map(lambda a: tai_nho(a["nho"]), ung_vien))
    giu = []
    for a, anh in zip(ung_vien, cac_anh):
        if anh is None or trang_den(anh):
            continue
        a["so"] = len(giu) + 1
        a["_anh"] = anh
        giu.append(a)
    ung_vien = giu
    to, so_o = None, COT * HANG
    for i, a in enumerate(ung_vien):
        if i % so_o == 0:
            if to is not None:
                to.save(ra / f"to-{i // so_o:02d}.png")
            to = Image.new("RGB", (COT * (O_RONG + 6), HANG * (O_CAO + 6)), (40, 40, 40))
        anh = a.pop("_anh")
        k = i % so_o
        to.paste(o_anh(anh, a["so"], font), ((k % COT) * (O_RONG + 6), (k // COT) * (O_CAO + 6)))
    if to is not None:
        to.save(ra / f"to-{(len(ung_vien) - 1) // so_o + 1:02d}.png")
    (ra / "ung-vien.json").write_text(json.dumps(ung_vien, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"KẾT QUẢ: {len(ung_vien)} ảnh ứng viên (đã bỏ ảnh trắng đen và ảnh không tải được)")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]) if len(sys.argv) > 2 else Path(__file__).with_name("chu-de.json"))
