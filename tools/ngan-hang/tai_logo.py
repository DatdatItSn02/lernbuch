"""Tải logo của các ngân hàng trong VietQr::NGAN_HANG từ danh bạ VietQR (api.vietqr.io), chạy trên GitHub (workflow
tai-logo-ngan-hang). Logo là nhãn hiệu của từng ngân hàng: chỉ cắt lề trống và thu nhỏ, không sửa hình.

Ghi vào thư mục ra: <BIN>.png (logo ngang, cao tối đa 96px), <BIN>-tron.png (biểu tượng vuông 128px, nếu có) và
logo.json để chép vào public/anh/ngan-hang/. Dùng: python3 tools/ngan-hang/tai_logo.py <thư mục ra>
"""

import io
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

from PIL import Image, ImageChops

UA = "LernbuchBot/1.0 (https://lernbuch.alwaysdata.net; tai logo ngan hang)"
DANH_BA = "https://api.vietqr.io/v2/banks"
GOC = Path(__file__).resolve().parents[2]


def tai(url: str) -> bytes | None:
    for lan in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001 - mạng chập chờn: chờ rồi thử lại
            print(f"  thử lại {lan + 1}: {e}", flush=True)
            time.sleep(3 * (lan + 1))
    return None


def cat_le(anh: Image.Image) -> Image.Image:
    """Bỏ lề trong suốt hoặc trắng quanh logo."""
    nen = Image.new("RGBA", anh.size, (255, 255, 255, 255))
    phang = Image.alpha_composite(nen, anh).convert("RGB")
    hop = ImageChops.difference(phang, Image.new("RGB", anh.size, (255, 255, 255))).point(lambda v: 255 if v > 12 else 0).getbbox()
    return anh.crop(hop) if hop else anh


def main(ra: Path) -> None:
    php = (GOC / "app/Support/ThanhToan/VietQr.php").read_text(encoding="utf-8")
    can = dict(re.findall(r"'(\d{6})' => '([^']+)'", php))
    tho = tai(DANH_BA)
    if tho is None:
        print("✘ không tải được danh bạ ngân hàng")
        sys.exit(1)
    theo_bin = {str(b.get("bin")): b for b in json.loads(tho)["data"]}
    ra.mkdir(parents=True, exist_ok=True)
    ke, loi = {}, 0
    for ma, ten in can.items():
        b = theo_bin.get(ma)
        du_lieu = tai(b["logo"]) if b and b.get("logo") else None
        if du_lieu is None:
            print(f"✘ {ma} {ten}: không có logo")
            loi += 1
            continue
        logo = cat_le(Image.open(io.BytesIO(du_lieu)).convert("RGBA"))
        if logo.height > 96:
            logo = logo.resize((round(logo.width * 96 / logo.height), 96), Image.LANCZOS)
        logo.save(ra / f"{ma}.png")
        muc = {"ten": ten, "ma": b.get("code"), "rong": logo.width, "cao": logo.height, "tron": False, "nguon": b["logo"]}
        tron = tai(b["roundLogo"]) if b.get("roundLogo") else None
        if tron is not None:
            try:
                hinh = Image.open(io.BytesIO(tron)).convert("RGBA")
                hinh.thumbnail((128, 128), Image.LANCZOS)
                hinh.save(ra / f"{ma}-tron.png")
                muc["tron"] = True
                muc["nguon_tron"] = b["roundLogo"]
            except Exception as e:  # noqa: BLE001 - biểu tượng tròn là phần thêm, hỏng thì bỏ qua
                print(f"  {ma}: bỏ biểu tượng tròn ({e})")
        ke[ma] = muc
        print(f"✔ {ma} {ten}: {logo.width}x{logo.height}{', có biểu tượng' if muc['tron'] else ''}")
    (ra / "logo.json").write_text(json.dumps(ke, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"KẾT QUẢ: {len(ke)} logo, {loi} thiếu")
    sys.exit(1 if not ke else 0)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
