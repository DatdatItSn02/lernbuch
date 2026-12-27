"""Đợt 2 của ảnh thẻ từ (người dùng 27/12: tìm thêm hình cho các từ chưa có): tìm trên Wikimedia Commons, chỉ CC0 / phạm vi công cộng.

Mỗi mục của danh sách: {n, i: [số thứ tự thẻ], q: cụm tìm tiếng Anh, de, en}. Ưu tiên ảnh gốc Unsplash, Pexels, Pixabay có trên Commons
(ảnh chụp có bố cục, ánh sáng), rồi ảnh CC0, rồi mọi ảnh phạm vi công cộng. Tối đa 4 ứng viên một từ.
Ghi: ket-qua.json và to-NNN.jpg (24 từ một tờ, ô vẽ đúng khung 4:3 cắt giữa như trên thẻ).
Dùng: python3 tools/anh-tu/tim_dot2.py <thư mục ra> <danh sách.json> <k/n>
"""

import io
import json
import sys
import time
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont, ImageOps

sys.path.insert(0, str(Path(__file__).parent))
from tim_tu import COMMONS, UA, la_anh_chup, lay, ung_vien_commons  # noqa: E402

# Ít lượt tìm nhất có thể: kho tìm kiếm của Commons hay báo quá tải. Ảnh gốc Unsplash trước, rồi ảnh CC0 không phải hiện vật bảo tàng
CACH = (('{q} insource:"unsplash.com" filetype:bitmap', 3, 30),
        ('{q} -museum -engraving -drawing -print filetype:bitmap haswbstatement:P275=Q6938433', 3, 50), ('{q} -museum filetype:bitmap', 1, 50))
KHO_DEP = ("unsplash", "pexels", "pixabay")
TOI_DA = 4
O_W, O_H, NHAN, COT, HANG = 176, 132, 92, 2, 12
VE_W, VE_H, VE_COT, VE_HANG, VE_O = 140, 105, 2, 15, 5  # tờ của bước ve: 30 từ, 5 ứng viên


def hoi(gsr: str, gioi_han: int) -> list[dict]:
    """Một lượt tìm: gộp đủ các phần trả tiếp (imageinfo trả từng đợt), chờ khi API báo lỗi trong thân trả lời (trả 200 kèm error)."""
    goc = {"action": "query", "generator": "search", "gsrnamespace": 6, "gsrlimit": gioi_han, "gsrsearch": gsr, "prop": "imageinfo",
           "iiprop": "url|size|mime|extmetadata", "iiextmetadatafilter": "LicenseShortName|AttributionRequired|Artist|Credit", "iiurlwidth": 330,
           "format": "json", "formatversion": 2}
    trang: dict[str, dict] = {}
    tiep: dict = {}
    for lan in range(8):
        kq = lay(COMMONS, {**goc, **tiep})
        if "error" in kq:
            print(f"  API báo lỗi: {kq['error'].get('code')} {str(kq['error'].get('info'))[:120]}", flush=True)
            time.sleep(4 * (lan + 1))
            continue
        for tr in kq.get("query", {}).get("pages", []):
            cu = trang.setdefault(tr["title"], tr)
            if tr.get("imageinfo"):
                cu["imageinfo"] = tr["imageinfo"]
        tiep = {k: v for k, v in kq.get("continue", {}).items() if not k.startswith("gsr")}
        if not any(k.startswith("ii") for k in tiep):
            break
    return sorted(trang.values(), key=lambda p: p.get("index", 0))


def tim(q: str) -> tuple[list[dict], str]:
    ra, co, nhat_ky = [], set(), []
    for cach, moi, gioi_han in CACH:
        so, ds = 0, hoi(cach.format(q=q), gioi_han)
        dep = [t for t in ds if any(k in (t["title"] + json.dumps(t.get("imageinfo") or "")).lower() for k in KHO_DEP)][:3]
        ds = dep + [t for t in ds if t not in dep]
        for tr in ds:
            ii = (tr.get("imageinfo") or [None])[0]
            if not ii or tr["title"] in co or not la_anh_chup(tr["title"], ii.get("mime")) or ii.get("width", 0) < 1000 or ii.get("height", 0) < 600:
                continue
            u = ung_vien_commons(tr["title"], ii, "C")
            if u["ghi_ten"] or not u["giay_phep"].lower().startswith(("cc0", "public domain", "pd")):
                continue
            co.add(tr["title"])
            ra.append(u)
            so += 1
            if so >= moi or len(ra) >= TOI_DA:
                break
        nhat_ky.append(f"{len(ds)}/{sum(bool(t.get('imageinfo')) for t in ds)}→{so}")
        if len(ra) >= TOI_DA - 1:
            break
        time.sleep(0.2)
    return ra, " ".join(nhat_ky)


def tai(url: str) -> Image.Image | None:
    for lan in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=40) as r:
                return Image.open(io.BytesIO(r.read())).convert("RGB")
        except Exception as e:  # noqa: BLE001 - mạng chập chờn hoặc 429: chờ rồi thử lại
            print(f"  ảnh lỗi: {e}", flush=True)
            time.sleep(8 * (lan + 1))
    return None


def ve(ds: list[dict], duong: Path) -> None:
    rong = NHAN + O_W * TOI_DA
    to = Image.new("RGB", (rong * COT, O_H * HANG), "white")
    b = ImageDraw.Draw(to)
    f = "/usr/share/fonts/truetype/dejavu/DejaVuSans"
    dam, nho = ImageFont.truetype(f + "-Bold.ttf", 20), ImageFont.truetype(f + ".ttf", 12)
    for j, t in enumerate(ds):
        x, y = (j // HANG) * rong, (j % HANG) * O_H
        b.text((x + 3, y + 4), str(t["n"]), fill="black", font=dam)
        for k, dong in enumerate([t["de"][m:m + 13] for m in range(0, min(len(t["de"]), 39), 13)] + [t["q"][m:m + 13] for m in range(0, min(len(t["q"]), 26), 13)]):
            b.text((x + 3, y + 30 + k * 15), dong, fill="#333", font=nho)
        for k, u in enumerate(t["ung_vien"]):
            a = tai(u["anh"])
            if a:
                to.paste(ImageOps.fit(a, (O_W - 3, O_H - 3)), (x + NHAN + k * O_W, y))
            time.sleep(0.1)
    to.save(duong, quality=80)


def ve_san(ds: list[dict], duong: Path) -> None:
    """Vẽ tờ duyệt từ danh sách đã có địa chỉ ảnh (khớp từ chỉ mục), không tìm nữa."""
    rong = NHAN + VE_W * VE_O
    to = Image.new("RGB", (rong * VE_COT, VE_H * VE_HANG), "white")
    b = ImageDraw.Draw(to)
    f = "/usr/share/fonts/truetype/dejavu/DejaVuSans"
    dam, nho = ImageFont.truetype(f + "-Bold.ttf", 20), ImageFont.truetype(f + ".ttf", 12)
    for j, t in enumerate(ds):
        x, y = (j // VE_HANG) * rong, (j % VE_HANG) * VE_H
        b.text((x + 3, y + 2), str(t["n"]), fill="black", font=dam)
        for k, dong in enumerate([t["de"][m:m + 13] for m in range(0, min(len(t["de"]), 39), 13)] + [t["q"][m:m + 13] for m in range(0, min(len(t["q"]), 26), 13)]):
            b.text((x + 3, y + 26 + k * 14), dong, fill="#333", font=nho)
        for k, u in enumerate(t["ung_vien"][:VE_O]):
            a = tai(u["anh"])
            if a:
                to.paste(ImageOps.fit(a, (VE_W - 2, VE_H - 2)), (x + NHAN + k * VE_W, y))
            time.sleep(0.1)
    to.save(duong, quality=82)


def main() -> None:
    if sys.argv[1] == "ve":  # ve <thư mục ra> <danh sách.json> <k/n>
        ra, ds, (k, n) = Path(sys.argv[2]), json.loads(Path(sys.argv[3]).read_text()), (int(x) for x in sys.argv[4].split("/"))
        ra.mkdir(parents=True, exist_ok=True)
        moi_to = VE_COT * VE_HANG
        for i in range(0, len(ds), moi_to):
            if i // moi_to % n == k - 1:
                ve_san(ds[i:i + moi_to], ra / f"to-{i // moi_to + 1:03}.jpg")
                print(f"tờ {i // moi_to + 1}", flush=True)
        return
    ra, k, n = Path(sys.argv[1]), *(int(x) for x in sys.argv[3].split("/"))
    ra.mkdir(parents=True, exist_ok=True)
    ds = json.loads(Path(sys.argv[2]).read_text())
    co = -(-len(ds) // n // (COT * HANG)) * COT * HANG  # chẵn tờ
    ds = ds[(k - 1) * co:k * co]
    for i in range(0, len(ds), COT * HANG):
        lo = ds[i:i + COT * HANG]
        for t in lo:
            t["ung_vien"], nk = tim(t["q"])
            print(f"{t['n']}. {t['de']} ({t['q']}): {len(t['ung_vien'])} [{nk}]", flush=True)
        ve(lo, ra / f"to-{(lo[0]['n'] - 1) // (COT * HANG) + 1:03}.jpg")
        (ra / f"ket-qua-{k}.json").write_text(json.dumps(ds[:i + COT * HANG], ensure_ascii=False))


if __name__ == "__main__":
    main()
