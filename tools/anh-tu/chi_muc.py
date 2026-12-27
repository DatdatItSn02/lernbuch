"""Lập chỉ mục ảnh gốc Unsplash, Pexels, Pixabay có trên Wikimedia Commons, không dùng kho tìm kiếm (hay báo quá tải).

  do    <ra>            in bản mẫu (template) và thể loại của vài file mẫu, để biết bản mẫu nào gom được các ảnh này
  lap   <ra> <bản mẫu>  đi hết các file có bản mẫu đó, 50 file một lượt, tuần tự; ghi chi-muc-<tên>.jsonl.gz
"""

import gzip
import json
import re
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from tim_tu import COMMONS, lay  # noqa: E402

MAU = ["File:My Old Man (Unsplash).jpg", "File:Parents and their baby.jpg"]


def do() -> None:
    co = set(MAU)
    for q in ("unsplash.com", "pexels.com", "pixabay.com"):
        kq = lay(COMMONS, {"action": "query", "list": "exturlusage", "euquery": q, "eunamespace": 6, "eulimit": 5, "format": "json", "formatversion": 2})
        print(q, json.dumps(kq)[:600])
        co |= {x["title"] for x in kq.get("query", {}).get("exturlusage", [])[:3]}
    kq = lay(COMMONS, {"action": "query", "titles": "|".join(sorted(co)), "prop": "templates|categories", "tllimit": 500, "cllimit": 500, "format": "json", "formatversion": 2})
    for t in kq.get("query", {}).get("pages", []):
        print(t["title"], "\n  BẢN MẪU", [x["title"][9:] for x in t.get("templates", [])], "\n  THỂ LOẠI", [x["title"][9:] for x in t.get("categories", [])])
    for ten in ("Unsplash", "Pexels", "Pixabay", "Cc-zero-unsplash", "PexelsReview", "PixabayReview", "UnsplashReview"):
        kq = lay(COMMONS, {"action": "query", "list": "embeddedin", "eititle": f"Template:{ten}", "einamespace": 6, "eilimit": 500, "format": "json", "formatversion": 2})
        ds = kq.get("query", {}).get("embeddedin", [])
        print("ĐẾM", ten, len(ds), "còn nữa" if "continue" in kq else "hết", [x["title"] for x in ds[:3]])


def lap(ra: Path, mau: str) -> None:
    tiep, so, trang = {}, 0, {}
    with gzip.open(ra / f"chi-muc-{re.sub(r'[^a-z0-9]+', '-', mau.lower())}.jsonl.gz", "wt") as f:
        for luot in range(4000):
            kq = lay(COMMONS, {"action": "query", "generator": "embeddedin", "geititle": f"Template:{mau}", "geinamespace": 6, "geilimit": 50,
                               "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": 330,
                               "iiextmetadatafilter": "LicenseShortName|AttributionRequired|Artist|Credit|ImageDescription|Categories",
                               "format": "json", "formatversion": 2, "maxlag": 5, **tiep})
            if "error" in kq or not kq:
                print("  lỗi", str(kq.get("error", "trống"))[:200], flush=True)
                time.sleep(10)
                continue
            for t in kq.get("query", {}).get("pages", []):
                if t.get("imageinfo"):
                    f.write(json.dumps({"t": t["title"], **t["imageinfo"][0]}, ensure_ascii=False) + "\n")
                    so += 1
            tiep = kq.get("continue") or {}
            if luot % 50 == 0:
                print(f"{mau}: {so} file", flush=True)
            if not tiep:
                break
            time.sleep(0.2)
    print("KẾT QUẢ", mau, so)


if __name__ == "__main__":
    thu_muc = Path(sys.argv[2])
    thu_muc.mkdir(parents=True, exist_ok=True)
    do() if sys.argv[1] == "do" else [lap(thu_muc, m) for m in sys.argv[3:]]
