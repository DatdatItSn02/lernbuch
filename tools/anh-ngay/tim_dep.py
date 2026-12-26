"""Tìm ảnh nghệ thuật khổ ngang cho dải ảnh đầu trang Hôm nay (người dùng 26/12/2026: ảnh phải hợp tỉ lệ khung, có tính nghệ thuật
thay vì chụp một vật cụ thể). Chạy trên GitHub (workflow thu-anh-dep), không chạy trên máy chủ web.

Bước 1: hỏi Wikimedia Commons theo tools/anh-ngay/chu-de-dep.json, bốn kho: ảnh gốc Unsplash, ảnh gốc Pexels (đều CC0 lúc đăng), ảnh
        CC0 khác, ảnh phạm vi công cộng. Chỉ lấy JPEG ngang, rộng từ 2400px, giấy phép không buộc ghi tên.
Bước 2: tải bản 500px, chấm bằng CLIP: điểm thẩm mỹ (LAION aesthetic predictor), mức giống "ảnh phong cảnh nghệ thuật" so với "ảnh chụp
        một vật, đồ ăn, chân dung, tư liệu".
Bước 3: khung trên máy tính dẹt (1536 x 420, tỉ lệ 3,66): tìm dải ngang giữ được nhiều phần nổi bật nhất của ảnh, tính phần giữ được.
Bước 4: bỏ ảnh gần giống nhau, lấy các ảnh điểm cao nhất, vẽ tờ xem: phần bị khung cắt được làm tối, phần sáng là cái người học thấy.

Ghi vào thư mục ra: ung-vien.json, to-NN.jpg.
Dùng: python3 tools/anh-ngay/tim_dep.py <thư mục ra> [số ảnh lấy]
"""

import io
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter

API = "https://commons.wikimedia.org/w/api.php"
UA = "LernbuchBot/1.1 (https://github.com/DatdatItSn02/lernbuch; tim anh phong canh CC0)"
GOC = Path(__file__).resolve().parents[2]
KHUNG = 1880 / 608  # tỉ lệ dải ảnh ở máy tính 1920px phóng 125%
KHO = {
    "unsplash": 'insource:"unsplash.com" filetype:bitmap filew:>2399',
    "pexels": 'insource:"pexels.com" filetype:bitmap filew:>2399',
    "cc0": "filetype:bitmap filew:>2399 haswbstatement:P275=Q6938433",
    "pd": "filetype:bitmap filew:>2999 haswbstatement:P6216=Q19652",
}
GIAY_PHEP_DUOC = ("cc0", "public domain", "pd")
TU_BO = ("museum", "metropolitan", "rijksmuseum", "cleveland", "brooklyn", "smithsonian", "map of", "postcard", "stereo", "lantern slide",
         "negative", "drawing", "painting", "engraving", "poster", "plate ", "bowl ", "diagram", "logo", "portrait of", "ceremony",
         "conference", "president", "minister", "soldier", "army", "navy", "marine corps", "air force", "specimen", "herbarium")
HAY = ("a breathtaking landscape photograph with dramatic light", "a moody atmospheric photograph of nature in fog",
       "a minimalist fine art photograph with a wide horizon", "a serene lake reflection at dawn", "a city skyline glowing at dusk",
       "a starry night sky over mountains", "a cinematic wide photograph with beautiful colors")
DO = ("a close-up photo of a single object", "a photo of food on a table", "a portrait of a person", "a snapshot of an ordinary street",
      "a photo of a document, sign or text", "a product photo", "a crowd of people at an event", "a photo of a vehicle",
      "a photo of an animal close-up", "an indoor photo of a room", "a photo of a plain building facade")


def goi(params: dict) -> dict:
    yc = urllib.request.Request(API + "?" + urllib.parse.urlencode({**params, "format": "json", "formatversion": 2}), headers={"User-Agent": UA})
    for lan in range(6):
        try:
            with urllib.request.urlopen(yc, timeout=45) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            time.sleep(min(int(e.headers.get("Retry-After") or 0) or 4 * (lan + 1), 90))
        except Exception:  # noqa: BLE001 - mạng chập chờn: thử lại
            time.sleep(3 * (lan + 1))
    return {}


def nam_chup(meta: dict) -> int | None:
    m = re.search(r"(1[89]\d\d|20\d\d)", meta.get("DateTimeOriginal", {}).get("value") or "")
    return int(m.group(1)) if m else None


def tim(chu_de: str, kho: str) -> list[dict]:
    kq = goi({
        "action": "query", "generator": "search", "gsrnamespace": 6, "gsrlimit": 50, "gsrsearch": f"{chu_de} {KHO[kho]}",
        "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": 1920,
        "iiextmetadatafilter": "LicenseShortName|AttributionRequired|DateTimeOriginal|ImageDescription|Artist",
    })
    ra = []
    for tr in kq.get("query", {}).get("pages", []):
        ii = (tr.get("imageinfo") or [{}])[0]
        meta = ii.get("extmetadata") or {}
        w, h = ii.get("width", 0), ii.get("height", 0) or 1
        ten = (meta.get("LicenseShortName", {}).get("value") or "").strip()
        nam = nam_chup(meta)
        if (ii.get("mime") != "image/jpeg" or w < 2400 or not 1.4 <= w / h <= 2.8 or not ten.lower().startswith(GIAY_PHEP_DUOC)
                or (meta.get("AttributionRequired", {}).get("value") or "").strip().lower() == "true"
                or any(t in tr["title"].lower() for t in TU_BO) or (nam is not None and nam < 2005) or (nam is None and kho == "pd")
                or "/1920px-" not in (ii.get("thumburl") or "")):
            continue
        ta = re.sub(r"<[^>]+>|\s+", " ", meta.get("ImageDescription", {}).get("value") or "").strip()
        ra.append({"tieu_de": tr["title"], "kho": kho, "chu_de": chu_de, "url": ii["thumburl"], "trang": ii.get("descriptionurl"),
                   "giay_phep": ten, "rong": w, "cao": h, "ta": ta[:240],
                   "tac_gia": re.sub(r"<[^>]+>|\s+", " ", meta.get("Artist", {}).get("value") or "").strip()[:80]})
    return ra


def tai_nho(a: dict) -> Image.Image | None:
    url = a["url"].replace("/1920px-", "/500px-")
    for lan in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=45) as r:
                return Image.open(io.BytesIO(r.read())).convert("RGB")
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            time.sleep(min(int(e.headers.get("Retry-After") or 0) or 5 * (lan + 1), 90))
        except Exception:  # noqa: BLE001
            time.sleep(3 * (lan + 1))
    return None


def cua_so(anh: Image.Image) -> tuple[float, float, float]:
    """Dải ngang vừa khung dẹt giữ được nhiều phần nổi bật nhất: (mép trên, mép dưới, phần giữ được), 0 tới 1."""
    w, h = 250, round(250 * anh.height / anh.width)
    a = np.asarray(anh.resize((w, h), Image.LANCZOS), dtype=np.float32)
    # Vật thể (khác nền quanh nó trong vòng chừng 12px) nặng hơn mảng trời sáng, đất tối trải hết ảnh
    noi = sum(np.abs(gaussian_filter(a[..., c], 1.2) - gaussian_filter(a[..., c], 11)) for c in range(3))
    noi = np.maximum(noi - np.percentile(noi, 55), 0)
    hang = noi.sum(1)
    cao = min(h, max(1, round(w / KHUNG)))
    luy = np.concatenate([[0], np.cumsum(hang)])
    giu = (luy[cao:] - luy[:-cao]) / max(luy[-1], 1e-6)
    lech = np.abs(np.arange(len(giu)) + cao / 2 - h / 2) / h
    i = int(np.argmax(giu - 0.12 * lech))
    return i / h, (i + cao) / h, float(giu[i])


def cham_clip(cac_anh: list[Image.Image]) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Trả (điểm thẩm mỹ, xác suất ảnh nghệ thuật, vectơ ảnh) của từng ảnh."""
    import open_clip
    import torch

    torch.set_num_threads(4)
    may, _, xu_ly = open_clip.create_model_and_transforms("ViT-L-14-quickgelu", pretrained="openai")
    may.eval()
    tep = Path("/tmp/tham-my-l14.pth")
    if not tep.exists():
        urllib.request.urlretrieve("https://github.com/LAION-AI/aesthetic-predictor/raw/main/sa_0_4_vit_l_14_linear.pth", tep)
    tuyen_tinh = torch.nn.Linear(768, 1)
    tuyen_tinh.load_state_dict(torch.load(tep, map_location="cpu", weights_only=True))
    chu = open_clip.get_tokenizer("ViT-L-14")([*HAY, *DO])
    with torch.inference_mode():
        vt = may.encode_text(chu)
        vt = vt / vt.norm(dim=-1, keepdim=True)
        va = []
        for i in range(0, len(cac_anh), 24):
            # Ép về vuông thay vì cắt giữa: ảnh ngang mà cắt giữa thì mất hai bên
            lo = torch.stack([xu_ly(a.resize((336, 336), Image.LANCZOS)) for a in cac_anh[i:i + 24]])
            v = may.encode_image(lo)
            va.append(v / v.norm(dim=-1, keepdim=True))
            if i % 240 == 0:
                print(f"  CLIP {i}/{len(cac_anh)}", flush=True)
        va = torch.cat(va)
        dep = tuyen_tinh(va).squeeze(1).numpy()
        xs = (100 * va @ vt.T).softmax(-1)[:, :len(HAY)].sum(-1).numpy()
    return dep, xs, va.numpy()


def chuan(x: np.ndarray) -> np.ndarray:
    return (x - x.mean()) / (x.std() + 1e-6)


def main(ra: Path, lay: int) -> None:
    ra.mkdir(parents=True, exist_ok=True)
    chu_de = json.loads((GOC / "tools/anh-ngay/chu-de-dep.json").read_text(encoding="utf-8"))["chu_de"]
    da_co = (GOC / "database/data/anh-ngay.json").read_text(encoding="utf-8")
    thay: dict[str, dict] = {}
    for n, cd in enumerate(chu_de, 1):
        for kho in KHO:
            for a in tim(cd, kho):
                ten = urllib.parse.quote(a["tieu_de"].removeprefix("File:").replace(" ", "_"))
                if a["tieu_de"].removeprefix("File:") not in da_co and ten not in da_co:
                    thay.setdefault(a["tieu_de"], a)
            time.sleep(0.2)
        print(f"{n}/{len(chu_de)} {cd}: {len(thay)} ảnh", flush=True)
    ds = list(thay.values())
    t0 = time.time()
    with ThreadPoolExecutor(3) as pool:
        nho = list(pool.map(tai_nho, ds))
    ds, nho = zip(*[(a, i) for a, i in zip(ds, nho) if i is not None]) if any(i is not None for i in nho) else ((), ())
    print(f"đã tải {len(ds)} ảnh nhỏ, {time.time() - t0:.0f} giây", flush=True)
    dep, xs, vec = cham_clip(list(nho))
    cs = [cua_so(i) for i in nho]
    mau = np.array([np.asarray(i.resize((32, 21)).convert("HSV"))[..., 1].mean() / 255 for i in nho])
    giu = np.array([c[2] - min(1.0, (a["rong"] / a["cao"]) / KHUNG) for a, c in zip(ds, cs)])
    diem = 1.0 * chuan(dep) + 0.7 * chuan(np.clip(xs, 0, 1)) + 0.5 * chuan(giu) - 1.5 * (mau < 0.06)
    chon: list[int] = []
    for i in np.argsort(-diem):
        if xs[i] < 0.5 or (chon and float((vec[chon] @ vec[i]).max()) > 0.93):
            continue
        chon.append(int(i))
        if len(chon) >= lay:
            break
    font = ImageFont.load_default(size=17)
    o_rong, cot, hang = 336, 4, 8
    ket_qua, to, ve_y = [], None, 0
    for so, i in enumerate(chon, 1):
        a, anh, (tren, duoi, phan) = ds[i], nho[i], cs[i]
        ket_qua.append({"so": so, **a, "dep": round(float(dep[i]), 2), "nghe_thuat": round(float(xs[i]), 2), "giu": round(phan, 2),
                        "cua_so": [round(100 * tren), round(100 * duoi)]})
    o_cao = 224
    for t in range(0, len(chon), cot * hang):
        to = Image.new("RGB", (cot * (o_rong + 5) - 5, hang * (o_cao + 5) - 5), (20, 20, 20))
        for k, i in enumerate(chon[t:t + cot * hang]):
            anh = nho[i]
            h = min(o_cao, round(o_rong * anh.height / anh.width))
            nh = anh.resize((o_rong, round(o_rong * anh.height / anh.width)), Image.LANCZOS)
            tren, duoi = round(cs[i][0] * nh.height), round(cs[i][1] * nh.height)
            toi = nh.point(lambda v: v * 88 // 100)
            toi.paste(nh.crop((0, tren, o_rong, duoi)), (0, tren))
            # Ảnh cao hơn ô: giữ phần quanh dải nhìn thấy
            bo = max(0, min(nh.height - h, (tren + duoi) // 2 - h // 2))
            toi = toi.crop((0, bo, o_rong, bo + h))
            d = ImageDraw.Draw(toi)
            d.rectangle([0, 0, 42, 21], fill=(0, 0, 0))
            d.text((4, 1), str(t + k + 1), fill=(255, 255, 255), font=font)
            to.paste(toi, ((k % cot) * (o_rong + 5), (k // cot) * (o_cao + 5)))
        to.save(ra / f"to-{t // (cot * hang) + 1:02d}.jpg", quality=80)
    (ra / "ung-vien.json").write_text(json.dumps(ket_qua, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"KẾT QUẢ: {len(thay)} ảnh tìm được, {len(ds)} ảnh tải được, chọn {len(chon)} ảnh điểm cao nhất, {(len(chon) + cot * hang - 1) // (cot * hang)} tờ")


if __name__ == "__main__":
    main(Path(sys.argv[1]), int(sys.argv[2]) if len(sys.argv) > 2 else 384)
