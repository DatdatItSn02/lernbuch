"""Tìm ảnh chụp trên Pixabay cho thẻ từ còn thiếu ảnh (docs/ke-hoach-anh-tu-vung.md mục 6). Chạy trên GitHub (workflow thu-anh-pixabay).

Cần khoá API Pixabay miễn phí trong biến môi trường PIXABAY_KEY (secret của repo do người dùng tự lưu). Không có khoá thì dừng, không gọi gì.
Không bao giờ in địa chỉ có khoá. Chỉ ảnh chụp (image_type=photo), bật safesearch, ưu tiên ảnh Editor's Choice rồi ảnh được ưa thích.
Điều khoản Pixabay không cho dùng thẳng link ảnh lâu dài (link hết hạn sau 24 giờ), nên:
  tim  ghi ket-qua.json (ứng viên, tác giả, trang gốc, giấy phép) và to-NN.png (mỗi hàng một từ) để người duyệt chọn;
  tai  với danh sách đã chọn [{card_key, de, id, tam?}], tải lại từng ảnh theo id (bản rộng 1280px) vào <ra>/anh/pixabay-<id>.jpg
       và ghi <ra>/anh-tu-pixabay.json (mục cho lệnh app:nap-anh-tu, "nguon": "pixabay"); file ảnh sau đó được chép vào
       database/data/anh-tu/ trong repo, nên máy chủ không cần khoá.
Dùng: python3 tools/anh-tu/tim_pixabay.py tim <thư mục ra> <file danh sách từ>
      python3 tools/anh-tu/tim_pixabay.py tai <thư mục ra> <file đã chọn>
"""

import io
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).parent))
from tim_tu import NHAY_CAM, nghia  # noqa: E402

API = "https://pixabay.com/api/"
UA = "LernbuchBot/1.0 (https://lernbuch.alwaysdata.net; thu anh tu vung)"
TOI_DA = 6
GIAY_PHEP = "Pixabay Content License"


def goi(khoa: str, params: dict) -> dict:
    yc = urllib.request.Request(API + "?" + urllib.parse.urlencode({"key": khoa, **params}), headers={"User-Agent": UA})
    for lan in range(4):
        try:
            with urllib.request.urlopen(yc, timeout=40) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            print(f"  Pixabay trả lỗi {e.code}", flush=True)  # không in e.url: có khoá
            if e.code in (400, 401, 403):
                print("  Khoá Pixabay không dùng được: kiểm tra secret PIXABAY_KEY", flush=True)
                sys.exit(1)
            if e.code == 429:
                time.sleep(int(e.headers.get("Retry-After") or 60))
                continue
        except Exception as e:  # noqa: BLE001 - mạng chập chờn
            print(f"  lỗi mạng: {type(e).__name__}", flush=True)
        time.sleep(3 * (lan + 1))
    return {}


def tim(khoa: str, tu: dict) -> list[dict]:
    cac_q = nghia(tu["en"])[:2] or [tu["en"]]
    lan_goi = [{"q": q, "editors_choice": "true"} for q in cac_q[:1]] + [{"q": q} for q in cac_q]
    lan_goi.append({"q": tu.get("lemma") or tu["de"], "lang": "de"})
    ra, da_co = [], set()
    for p in lan_goi:
        kq = goi(khoa, {"image_type": "photo", "safesearch": "true", "orientation": "horizontal", "per_page": 20, "order": "popular", **p})
        time.sleep(0.8)  # giới hạn 100 yêu cầu mỗi phút
        for h in kq.get("hits", []):
            the = (h.get("tags") or "").lower()
            if h["id"] in da_co or any(t in the for t in NHAY_CAM):
                continue
            da_co.add(h["id"])
            ra.append({"nguon": "P", "id": h["id"], "tieu_de": f"Pixabay {h['id']}: {h.get('tags', '')}", "anh_tam": h.get("webformatURL"),
                       "trang": h.get("pageURL"), "tac_gia": (h.get("user") or "")[:80], "giay_phep": GIAY_PHEP, "ghi_ten": False,
                       "rong": h.get("imageWidth"), "cao": h.get("imageHeight"), "editors_choice": p.get("editors_choice") == "true",
                       "tim_bang": p["q"]})
            if len(ra) >= TOI_DA:
                return ra
    return ra


def tai(url: str, duong: Path) -> Image.Image | None:
    try:
        yc = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(yc, timeout=40) as r:
            du_lieu = r.read()
        anh = Image.open(io.BytesIO(du_lieu)).convert("RGB")
        duong.write_bytes(du_lieu)
        return anh
    except Exception:  # noqa: BLE001
        return None


def ve_to(ds: list[dict], duong: Path, thu_muc: Path, font: ImageFont.ImageFont, font_nho: ImageFont.ImageFont) -> None:
    O, H, NHAN = 260, 200, 300
    to = Image.new("RGB", (NHAN + O * TOI_DA, H * len(ds)), "white")
    ve = ImageDraw.Draw(to)
    for h, tu in enumerate(ds):
        y = h * H
        ve.line([(0, y), (to.width, y)], fill="#999")
        ve.text((8, y + 8), f"{tu['stt']}. {tu['de']}", fill="black", font=font)
        ve.text((8, y + 40), tu["en"][:40], fill="#333", font=font_nho)
        for k, u in enumerate(tu["ung_vien"]):
            if not u.get("file"):
                continue
            anh = Image.open(thu_muc / u["file"]).convert("RGB")
            anh.thumbnail((O - 8, H - 40))
            x = NHAN + k * O
            to.paste(anh, (x + 4, y + 4))
            ve.text((x + 4, y + H - 32), f"{u['ma']}" + (" EC" if u["editors_choice"] else ""), fill="#060", font=font_nho)
    to.save(duong)


def tai_da_chon(khoa: str, ra: Path, chon: list[dict]) -> None:
    (ra / "anh").mkdir(parents=True, exist_ok=True)
    muc, loi = [], []
    for c in chon:
        kq = goi(khoa, {"id": c["id"]})
        time.sleep(0.8)
        h = (kq.get("hits") or [None])[0]
        ten = f"pixabay-{c['id']}.jpg"
        if not h or not tai(h.get("largeImageURL") or h.get("webformatURL") or "", ra / "anh" / ten):
            loi.append(c["card_key"])
            print(f"  không tải được {c['de']} ({c['id']})", flush=True)
            continue
        m = {"card_key": c["card_key"], "de": c["de"], "nguon": "pixabay", "url": f"database/data/anh-tu/{ten}", "giay_phep": GIAY_PHEP,
             "file_commons": f"Pixabay {c['id']}", "tac_gia": (h.get("user") or "")[:80], "trang": h.get("pageURL")}
        if c.get("tam"):
            m["tam"] = c["tam"]
        muc.append(m)
        print(f"  {c['de']}: {ten}", flush=True)
    (ra / "anh-tu-pixabay.json").write_text(json.dumps(muc, ensure_ascii=False, indent=1))
    print("KẾT QUẢ", json.dumps({"da_chon": len(chon), "tai_duoc": len(muc), "loi": loi}, ensure_ascii=False))


def main() -> None:
    khoa = os.environ.get("PIXABAY_KEY", "").strip()
    if not khoa:
        print("CHƯA CÓ KHOÁ: chưa có secret PIXABAY_KEY, không tìm gì.")
        return
    viec, ra = sys.argv[1], Path(sys.argv[2])
    ra.mkdir(parents=True, exist_ok=True)
    ds = json.loads(Path(sys.argv[3]).read_text())
    if viec == "tai":
        tai_da_chon(khoa, ra, ds)
        return
    tam = Path(os.environ.get("ANH_TAM", "/tmp/pixabay-anh"))  # ảnh ứng viên chỉ để vẽ tờ duyệt, không ghi vào kết quả
    (tam / "anh").mkdir(parents=True, exist_ok=True)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
        font_nho = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 16)
    except OSError:
        font = font_nho = ImageFont.load_default()
    co_anh = 0
    for stt, tu in enumerate(ds, 1):
        tu["stt"] = stt
        tu["ung_vien"] = tim(khoa, tu)
        for j, u in enumerate(tu["ung_vien"], 1):
            u["ma"] = f"P{j}"
            ten = f"anh/pixabay-{u['id']}.jpg"
            if tai(u.pop("anh_tam") or "", tam / ten):
                u["file"] = ten
        co_anh += any(u.get("file") for u in tu["ung_vien"])
        print(f"{stt:3}. {tu['de']}: P{len(tu['ung_vien'])}", flush=True)
        (ra / "ket-qua.json").write_text(json.dumps(ds[:stt], ensure_ascii=False, indent=1))
    for i in range(0, len(ds), 10):
        ve_to(ds[i:i + 10], ra / f"to-{i // 10 + 1:02}.png", tam, font, font_nho)
    print("KẾT QUẢ", json.dumps({"so_tu": len(ds), "co_ung_vien": co_anh}, ensure_ascii=False))


if __name__ == "__main__":
    main()
