"""Tìm ảnh nghệ thuật cho bìa từng chủ đề (người dùng 27/12/2026: "tìm lại các hình ảnh cho chủ đề. yêu cầu nghệ thuật").
Chạy trên GitHub (workflow thu-anh-bia).

Danh sách ở tools/anh-ngay/chu-de-bia.txt, mỗi dòng: mã|câu tả cảnh mong muốn|từ khoá;từ khoá;…
Bước 1: hỏi Wikimedia Commons từng từ khoá ở ba kho CC0 (ảnh gốc Unsplash, ảnh gốc Pexels, ảnh CC0 khác), chỉ JPEG ngang.
Bước 2: chấm bằng CLIP cả kho ảnh tìm được: đẹp (LAION aesthetic), giống ảnh nghệ thuật, đúng câu tả cảnh của chủ đề.
Bước 3: mỗi chủ đề lấy các ảnh điểm cao nhất (ảnh của từ khoá chủ đề khác cũng được xét), vẽ tờ xem: mỗi hàng một chủ đề.

Ghi vào thư mục ra: ung-vien.json, to-NN.jpg.
Dùng: python3 tools/anh-ngay/tim_bia_dep.py <thư mục ra> [số ảnh mỗi chủ đề]
"""

import json
import sys
import time
import urllib.parse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).parent))
import tim_dep as td  # noqa: E402

td.KHO = {
    "unsplash": 'insource:"unsplash.com" filetype:bitmap filew:>1999',
    "pexels": 'insource:"pexels.com" filetype:bitmap filew:>1999',
    "cc0": "filetype:bitmap filew:>2399 haswbstatement:P275=Q6938433",
}
HAY = ("a fine art photograph with beautiful light", "a cinematic atmospheric photograph", "an award-winning travel photograph at golden hour",
       "a moody photograph with deep colors", "a minimalist artistic photograph")
DO = ("a plain snapshot in flat daylight", "a stock photo of an object on a white table", "a photo of a document, sign or text",
      "a close-up portrait of a face", "a documentary photo of an event", "a product photo", "a photo of a museum exhibit")
COT, O_RONG, O_CAO, HANG = 8, 240, 160, 8


def main(ra: Path, lay: int) -> None:
    import open_clip
    import torch

    ra.mkdir(parents=True, exist_ok=True)
    ds_cd = [dict(zip(("ma", "canh", "tim"), d.split("|"))) for d in
             (td.GOC / "tools/anh-ngay/chu-de-bia.txt").read_text(encoding="utf-8").splitlines() if d.strip()]
    da_dung = (td.GOC / "database/data/anh-ngay.json").read_text(encoding="utf-8") + (td.GOC / "public/anh/bia/bia.json").read_text(encoding="utf-8")

    def moi_tu(x: tuple[str, str, str]) -> list[dict]:
        ma, tu, kho = x
        return [{**a, "ma": ma} for a in td.tim(tu, kho)[:30]]

    viec = [(c["ma"], tu.strip(), kho) for c in ds_cd for tu in c["tim"].split(";") for kho in td.KHO]
    thay: dict[str, dict] = {}
    t0 = time.time()
    with ThreadPoolExecutor(3) as pool:
        for n, kq in enumerate(pool.map(moi_tu, viec), 1):
            for a in kq:
                ten = a["tieu_de"].removeprefix("File:")
                if ten in da_dung or urllib.parse.quote(ten.replace(" ", "_")) in da_dung or ten.replace(" ", "_") in da_dung:
                    continue
                cu = thay.setdefault(a["tieu_de"], {**a, "cac_ma": []})
                if a["ma"] not in cu["cac_ma"]:
                    cu["cac_ma"].append(a["ma"])
            if n % 60 == 0:
                print(f"{n}/{len(viec)}: {len(thay)} ảnh, {time.time() - t0:.0f} giây", flush=True)
    ds = list(thay.values())
    with ThreadPoolExecutor(4) as pool:
        nho = list(pool.map(td.tai_nho, ds))
    cap = [(a, i) for a, i in zip(ds, nho) if i is not None]
    ds, nho = [c[0] for c in cap], [c[1] for c in cap]
    print(f"đã tải {len(ds)} ảnh nhỏ, {time.time() - t0:.0f} giây", flush=True)

    td.HAY, td.DO = HAY, DO
    dep, xs, vec = td.cham_clip(nho)
    may, _, _ = open_clip.create_model_and_transforms("ViT-L-14-quickgelu", pretrained="openai")
    with torch.inference_mode():
        vt = may.eval().encode_text(open_clip.get_tokenizer("ViT-L-14")([c["canh"] for c in ds_cd]))
        vt = (vt / vt.norm(dim=-1, keepdim=True)).numpy()
    hop = vec @ vt.T  # ảnh × chủ đề
    mau = np.array([np.asarray(i.resize((32, 21)).convert("HSV"))[..., 1].mean() / 255 for i in nho])
    chung = 0.9 * td.chuan(dep) + 0.5 * td.chuan(np.clip(xs, 0, 1)) - 1.5 * (mau < 0.07)

    ket_qua, font = [], ImageFont.load_default(size=16)
    to = None
    for j, c in enumerate(ds_cd):
        rieng = np.array([c["ma"] in a["cac_ma"] for a in ds])
        diem = chung + 1.3 * td.chuan(hop[:, j]) + 0.6 * rieng
        chon: list[int] = []
        for i in np.argsort(-diem):
            if chon and float((vec[chon] @ vec[i]).max()) > 0.92:
                continue
            chon.append(int(i))
            if len(chon) >= lay:
                break
        if j % HANG == 0:
            to = Image.new("RGB", (COT * (O_RONG + 4), HANG * (O_CAO * (-(-lay // COT)) + 26)), (20, 20, 20))
        cao_hang = O_CAO * (-(-lay // COT)) + 26
        y0 = (j % HANG) * cao_hang
        d = ImageDraw.Draw(to)
        d.text((4, y0 + 3), f"{c['ma']}: {c['canh']}", fill=(255, 220, 120), font=font)
        for k, i in enumerate(chon):
            ket_qua.append({"so": f"{c['ma']}-{k + 1}", **{x: ds[i][x] for x in ("tieu_de", "kho", "url", "trang", "giay_phep", "rong", "cao", "ta", "tac_gia")},
                            "dep": round(float(dep[i]), 2), "hop": round(float(hop[i, j]), 3)})
            o = Image.new("RGB", (O_RONG, O_CAO), (40, 40, 40))
            a = nho[i].copy()
            a.thumbnail((O_RONG, O_CAO), Image.LANCZOS)
            o.paste(a, ((O_RONG - a.width) // 2, (O_CAO - a.height) // 2))
            do = ImageDraw.Draw(o)
            do.rectangle([0, 0, 22, 19], fill=(0, 0, 0))
            do.text((3, 1), str(k + 1), fill=(255, 255, 255), font=font)
            to.paste(o, ((k % COT) * (O_RONG + 4), y0 + 24 + (k // COT) * O_CAO))
        if j % HANG == HANG - 1 or j == len(ds_cd) - 1:
            to.save(ra / f"to-{j // HANG + 1:02d}.jpg", quality=82)
    (ra / "ung-vien.json").write_text(json.dumps(ket_qua, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"KẾT QUẢ: {len(ds)} ảnh trong kho, {len(ds_cd)} chủ đề, {len(ket_qua)} ô")


if __name__ == "__main__":
    main(Path(sys.argv[1]), int(sys.argv[2]) if len(sys.argv) > 2 else 8)
