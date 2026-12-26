#!/usr/bin/env python3
"""Tìm từ giọng máy hay đọc sai, từ lời máy nghe chép của mọi file (docs/viec-giong-lernbuch.md mục 5).

  python3 tools/giong/soat.py manifest.jsonl [--ti-le 0.5] [--it-nhat 1]
In mỗi từ một dòng: số lần nghe ra từ khác / số lần từ đó được đọc, từ hay bị nghe thành gì, một câu làm ví dụ. Máy nghe so chung cả file thì bỏ qua
chỗ khác nhỏ ("Verben" nghe thành "Färben" cùng mã âm); ở đây so từng từ nên chỗ đó hiện ra. Nhiều dòng là máy nghe viết khác chính tả hay không quen
tên riêng: chỉ những từ nghe thành một từ đọc khác hẳn mới đáng sửa (thử bằng thu_doc.py rồi ghi vào cach-doc.json).
"""
import argparse
import difflib
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from doc_chu import doc_chu  # noqa: E402
from kiem import gon  # noqa: E402

# Các cách viết đọc như nhau trong tiếng Đức
CUNG_AM = [(r"ph", "f"), (r"th", "t"), (r"sch", "S"), (r"ck", "k"), (r"tz", "z"), (r"dt\b", "t"), (r"qu", "kw"), (r"aeu", "eu"), (r"oi|oy", "eu"), (r"ai|ay|ey", "ei"),
           (r"ie", "i"), (r"c(?=[aoulrkt])", "k"), (r"([aeiou])h(?![aeiou])", r"\1"), (r"(.)\1", r"\1"), (r"d\b", "t"), (r"b\b", "p"), (r"g\b", "k"), (r"y", "i"), (r"j", "i"), (r"x", "ks")]


def am(tu: str) -> str:
    s = gon(tu)
    for a, b in CUNG_AM:
        s = re.sub(a, b, s)
    return s


def cac_tu(s: str) -> list[str]:
    return re.findall(r"[^\W\d_]+(?:[-'][^\W\d_]+)*", s)


def nghe_khac(dinh_doc: str, nghe: str) -> list[tuple[str, str]]:
    """Các từ định đọc mà máy nghe chép thành từ khác: (từ, chữ nghe được ở chỗ đó)."""
    a, b = cac_tu(dinh_doc), cac_tu(doc_chu(nghe, {}))
    ra = []
    for viec, i1, i2, j1, j2 in difflib.SequenceMatcher(a=[am(x) for x in a], b=[am(x) for x in b], autojunk=False).get_opcodes():
        if viec == "equal" or i1 == i2 or am("".join(a[i1:i2])) == am("".join(b[j1:j2])):
            continue
        ra += [(x, " ".join(b[j1:j2]) or "(không nghe thấy)") for x in a[i1:i2]]
    return ra


def main() -> int:
    p = argparse.ArgumentParser(description="Tìm từ giọng máy hay đọc sai")
    p.add_argument("manifest", type=Path, nargs="+")
    p.add_argument("--ti-le", type=float, default=0.5)
    p.add_argument("--it-nhat", type=int, default=1)
    a = p.parse_args()
    tong, sai, thanh, vi_du = Counter(), Counter(), defaultdict(Counter), {}
    for f in a.manifest:
        for d in f.read_text(encoding="utf-8").splitlines():
            x = json.loads(d)
            if "chep" not in x:
                continue
            dinh_doc = x.get("doc", x["text"])
            tong.update(cac_tu(dinh_doc))
            for tu, nghe in nghe_khac(dinh_doc, x["chep"]):
                sai[tu] += 1
                thanh[tu][nghe] += 1
                vi_du.setdefault(tu, x["text"])
    ds = [t for t in sai if sai[t] >= a.it_nhat and sai[t] / tong[t] >= a.ti_le]
    for t in sorted(ds, key=lambda t: (-sai[t], t)):
        print(f"{sai[t]}/{tong[t]}\t{t}\t{', '.join(k for k, _ in thanh[t].most_common(3))}\t{vi_du[t][:70]}")
    print(f"{len(ds)} từ trên {len(tong)}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
