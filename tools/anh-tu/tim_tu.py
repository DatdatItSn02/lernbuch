"""Thử tìm ảnh chụp thật, miễn phí cho thẻ từ (đợt 14 của giao diện L, bước thử). Chạy trên GitHub (workflow thu-anh-tu).

Ba nguồn, đều không cần khoá API:
  W  Wikidata: ảnh chính (P18) của mục khớp từ tiếng Đức, kiểm nghĩa bằng nhãn tiếng Anh; ghi giấy phép thật của ảnh
  C  Wikimedia Commons: tìm theo nghĩa tiếng Anh, chỉ JPEG (ảnh chụp), chỉ CC0 hoặc phạm vi công cộng
  O  Openverse: tìm theo nghĩa tiếng Anh, loại "photograph", chỉ CC0 hoặc PDM
Ghi vào thư mục ra: ket-qua.json (mỗi từ các ứng viên, giấy phép, trang nguồn) và to-NN.png (mỗi hàng một từ).
Dùng: python3 tools/anh-tu/tim_tu.py <thư mục ra> [file mẫu]
"""

import io
import json
import re
import sys
import time
import urllib.parse
import urllib.error
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

UA = "LernbuchBot/1.0 (https://lernbuch.alwaysdata.net; thu anh tu vung)"
COMMONS = "https://commons.wikimedia.org/w/api.php"
WIKIDATA = "https://www.wikidata.org/w/api.php"
OPENVERSE = "https://api.openverse.org/v1/images/"
NHAY_CAM = ("nude", "naked", "nsfw", "erotic", "topless", "sex", "porn", "corpse", "blood", "carcinoma", "autopsy", "wound")
TU_BO = NHAY_CAM + ("drawing", "illustration", "clipart", "clip art", "icon", "logo", "diagram", "map", "painting", "engraving", "poster",
         "cartoon", "vector", "symbol", "sketch", "lithograph", "postcard", "stamp", "coat of arms", "flag of", "chart")


BI_CHAN: set[str] = set()  # nguồn đã trả 429: không gọi nữa trong lượt chạy này


def lay(url: str, params: dict) -> dict:
    may = url.split("/")[2]
    if may in BI_CHAN:
        return {}
    yc = urllib.request.Request(url + "?" + urllib.parse.urlencode(params), headers={"User-Agent": UA})
    for lan in range(5):
        try:
            with urllib.request.urlopen(yc, timeout=40) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            print(f"  lỗi {may}: {e}", flush=True)
            if e.code == 429 and "openverse" in may:
                BI_CHAN.add(may)
                print(f"  {may} giới hạn yêu cầu ẩn danh: bỏ nguồn này", flush=True)
                return {}
            if e.code == 429:  # Wikimedia: chờ theo Retry-After rồi thử lại, gọi tuần tự
                cho = int(e.headers.get("Retry-After") or 30)
                print(f"  {may} bảo chờ {cho} giây", flush=True)
                time.sleep(min(cho, 120))
                continue
        except Exception as e:  # noqa: BLE001 - mạng chập chờn: chờ rồi thử lại
            print(f"  lỗi {may}: {e}", flush=True)
        time.sleep(3 * (lan + 1))
    return {}


def nghia(en: str) -> list[str]:
    """'football, soccer' -> ['football', 'soccer']; bỏ phần trong ngoặc."""
    s = re.sub(r"\([^)]*\)", "", en)
    return [x.strip().lower() for x in re.split(r"[,;/]", s) if x.strip()]


def giay_phep(meta: dict) -> tuple[str, bool]:
    """(tên giấy phép, có buộc ghi tên tác giả không)."""
    ten = (meta.get("LicenseShortName", {}).get("value") or "").strip()
    ghi = (meta.get("AttributionRequired", {}).get("value") or "").strip().lower() == "true"
    if ten.lower().startswith(("cc0", "public domain", "pd")):
        ghi = False
    return ten, ghi


def info_commons(titles: list[str]) -> dict:
    if not titles:
        return {}
    kq = lay(COMMONS, {"action": "query", "titles": "|".join(titles), "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata",
                       "iiurlwidth": 480, "format": "json", "formatversion": 2})
    ra = {}
    for tr in kq.get("query", {}).get("pages", []):
        ii = (tr.get("imageinfo") or [None])[0]
        if ii:
            ra[tr["title"]] = ii
    return ra


def ung_vien_commons(title: str, ii: dict, nguon: str) -> dict:
    ten, ghi = giay_phep(ii.get("extmetadata", {}))
    tac_gia = re.sub(r"<[^>]+>", "", ii.get("extmetadata", {}).get("Artist", {}).get("value") or "").strip()[:80]
    return {"nguon": nguon, "tieu_de": title, "anh": ii.get("thumburl") or ii.get("url"), "goc": ii.get("url"),
            "trang": ii.get("descriptionurl"), "giay_phep": ten, "ghi_ten": ghi, "tac_gia": tac_gia,
            "rong": ii.get("width"), "cao": ii.get("height"), "mime": ii.get("mime")}


def la_anh_chup(title: str, mime: str | None) -> bool:
    return mime == "image/jpeg" and not any(t in title.lower() for t in TU_BO)


def tim_wikidata(tu: dict) -> list[dict]:
    lemma = re.sub(r"^(der|die|das)\s+", "", tu["lemma"] or tu["de"]).strip()
    nghia_en = nghia(tu["en"])
    kq = lay(WIKIDATA, {"action": "wbsearchentities", "search": lemma, "language": "de", "uselang": "en", "type": "item",
                        "limit": 7, "format": "json"})
    ids = [x["id"] for x in kq.get("search", [])]
    if not ids:
        return []
    mt = lay(WIKIDATA, {"action": "wbgetentities", "ids": "|".join(ids), "props": "labels|claims|aliases", "languages": "en",
                        "format": "json"}).get("entities", {})
    tieu_de = []
    for i in ids:
        e = mt.get(i, {})
        nhan = [e.get("labels", {}).get("en", {}).get("value", "").lower()] + [a["value"].lower() for a in e.get("aliases", {}).get("en", [])]
        if not any(n in nghia_en for n in nhan if n):
            continue
        for c in e.get("claims", {}).get("P18", [])[:1]:
            ten = c.get("mainsnak", {}).get("datavalue", {}).get("value")
            if ten:
                tieu_de.append(("File:" + ten, i))
        if tieu_de:
            break
    ii = info_commons([t for t, _ in tieu_de])
    ra = []
    for t, qid in tieu_de:
        if t in ii:
            u = ung_vien_commons(t, ii[t], "W")
            u["qid"] = qid
            u["la_anh_chup"] = la_anh_chup(t, u["mime"])
            ra.append(u)
    return ra


# Lượt 3 (người dùng 21/12: ảnh có tính nghệ thuật, nghĩa rõ): chỉ Wikimedia, chỉ CC0 / phạm vi công cộng; ưu tiên ảnh gốc
# Unsplash, Pexels trên Commons (ảnh stock có bố cục, ánh sáng đẹp), mỗi cách lấy tới 2 ảnh; tìm thường chỉ khi còn thiếu.
CACH_TIM = ('{q} insource:"unsplash.com" filetype:bitmap', '{q} insource:"pexels.com" filetype:bitmap',
            '{q} filetype:bitmap haswbstatement:P275=Q6938433', '"{q}" filetype:bitmap')
MOI_CACH, TOI_DA = 2, 6


def tim_commons(tu: dict) -> list[dict]:
    ra, da_co = [], set()
    q = nghia(tu["en"])[0] if nghia(tu["en"]) else tu["en"]
    for j, cach in enumerate(CACH_TIM):
        if j == len(CACH_TIM) - 1 and len(ra) >= 2:
            break
        kq = lay(COMMONS, {"action": "query", "generator": "search", "gsrnamespace": 6, "gsrlimit": 20,
                           "gsrsearch": cach.format(q=q), "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata",
                           "iiurlwidth": 480, "format": "json", "formatversion": 2})
        trang = sorted(kq.get("query", {}).get("pages", []), key=lambda p: p.get("index", 0))
        so = 0
        for tr in trang:
            ii = (tr.get("imageinfo") or [None])[0]
            if not ii or tr["title"] in da_co or not la_anh_chup(tr["title"], ii.get("mime")) or ii.get("width", 0) < 800:
                continue
            u = ung_vien_commons(tr["title"], ii, "C")
            if u["ghi_ten"] or not u["giay_phep"].lower().startswith(("cc0", "public domain", "pd")):
                continue
            ra.append(u)
            da_co.add(tr["title"])
            so += 1
            if so >= MOI_CACH or len(ra) >= TOI_DA:
                break
        if len(ra) >= TOI_DA:
            break
        time.sleep(0.2)
    return ra


def tim_openverse(tu: dict) -> list[dict]:
    q = nghia(tu["en"])[0] if nghia(tu["en"]) else tu["en"]
    kq = lay(OPENVERSE, {"q": q, "license": "cc0,pdm", "category": "photograph", "page_size": 10, "mature": "false"})
    time.sleep(1.2)
    ra = []
    for r in kq.get("results", []):
        if any(t in (r.get("title") or "").lower() for t in TU_BO):
            continue
        ra.append({"nguon": "O", "tieu_de": r.get("title"), "anh": r.get("thumbnail") or r.get("url"), "goc": r.get("url"),
                   "trang": r.get("foreign_landing_url"), "giay_phep": f"{r.get('license', '')} {r.get('license_version') or ''}".strip(),
                   "ghi_ten": False, "tac_gia": (r.get("creator") or "")[:80], "kho": r.get("source"),
                   "rong": r.get("width"), "cao": r.get("height")})
        if len(ra) >= 2:
            break
    return ra


def tai_anh(url: str) -> Image.Image | None:
    if not url:
        return None
    try:
        yc = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(yc, timeout=40) as r:
            return Image.open(io.BytesIO(r.read())).convert("RGB")
    except Exception:  # noqa: BLE001
        return None


def ve_to(ds: list[dict], duong: Path, font: ImageFont.ImageFont, font_nho: ImageFont.ImageFont) -> None:
    O, H, NHAN, SO_O = 260, 200, 300, 7
    to = Image.new("RGB", (NHAN + O * SO_O, H * len(ds)), "white")
    ve = ImageDraw.Draw(to)
    for h, tu in enumerate(ds):
        y = h * H
        ve.line([(0, y), (to.width, y)], fill="#999")
        ve.text((8, y + 8), f"{tu['stt']}. {tu['de']}", fill="black", font=font)
        ve.text((8, y + 40), tu["en"][:40], fill="#333", font=font_nho)
        ve.text((8, y + 64), tu["level"], fill="#666", font=font_nho)
        for k, u in enumerate(tu["ung_vien"][:SO_O]):
            x = NHAN + k * O
            anh = tai_anh(u["anh"])
            if anh:
                anh.thumbnail((O - 8, H - 40))
                to.paste(anh, (x + 4, y + 4))
            nhan = f"{u['ma']} {u['giay_phep'][:16]}" + (" ghi tên" if u["ghi_ten"] else "")
            ve.text((x + 4, y + H - 32), nhan, fill="#b00" if u["ghi_ten"] else "#060", font=font_nho)
    to.save(duong)


def main() -> None:
    ra = Path(sys.argv[1])
    ra.mkdir(parents=True, exist_ok=True)
    mau = json.loads(Path(sys.argv[2] if len(sys.argv) > 2 else "tools/anh-tu/mau.json").read_text())
    if len(sys.argv) > 3:  # phần k trên n: "2/3"
        k, n = (int(x) for x in sys.argv[3].split("/"))
        co = -(-len(mau) // n)
        mau = mau[(k - 1) * co:k * co]
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 22)
        font_nho = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 16)
    except OSError:
        font = font_nho = ImageFont.load_default()
    dem = {"W": 0, "W_tu_do": 0, "C": 0, "O": 0, "it_nhat_mot_tu_do": 0}
    for stt, tu in enumerate(mau, 1):
        tu["stt"] = stt
        w = [u for u in tim_wikidata(tu) if not u["ghi_ten"] and u["giay_phep"].lower().startswith(("cc0", "public domain", "pd"))]
        c = tim_commons(tu)
        o = []
        tu["ung_vien"] = []
        for nhom in (w, c, o):
            for j, u in enumerate(nhom, 1):
                u["ma"] = f"{u['nguon']}{j}"
                tu["ung_vien"].append(u)
        dem["W"] += bool(w)
        dem["W_tu_do"] += any(not u["ghi_ten"] for u in w)
        dem["C"] += bool(c)
        dem["O"] += bool(o)
        dem["it_nhat_mot_tu_do"] += any(not u["ghi_ten"] for u in tu["ung_vien"])
        print(f"{stt:3}. {tu['de']}: W{len(w)} C{len(c)} O{len(o)}", flush=True)
        (ra / "ket-qua.json").write_text(json.dumps(mau[:stt], ensure_ascii=False, indent=1))
        time.sleep(0.3)
    dem["openverse_bi_chan"] = "api.openverse.org" in BI_CHAN
    for i in range(0, len(mau), 10):
        ve_to(mau[i:i + 10], ra / f"to-{i // 10 + 1:02}.png", font, font_nho)
    print("KẾT QUẢ", json.dumps({"so_tu": len(mau), **dem}, ensure_ascii=False))


if __name__ == "__main__":
    main()
