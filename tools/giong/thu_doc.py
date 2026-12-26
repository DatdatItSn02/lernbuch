#!/usr/bin/env python3
"""Thử các cách viết để giọng máy đọc đúng một từ: đọc mỗi cách vài lần, in lời hai máy nghe chép được (docs/viec-giong-lernbuch.md mục 4).

  python3 tools/giong/thu_doc.py --mo-hinh ~/mo-hinh "der Toast" "der Tohst"          mỗi tham số một cách viết, đọc đúng như ghi
  python3 tools/giong/thu_doc.py --mo-hinh ~/mo-hinh --giong st3-m4 --lan 3 "die Verben" "die Werben"
Cách nào máy nghe chép ra đúng từ cần đọc ở hầu hết các lần thì ghi vào mục "tu" của cach-doc.json.
"""
import argparse
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import tao  # noqa: E402


def main() -> int:
    p = argparse.ArgumentParser(description="Thử cách viết cho giọng máy đọc")
    p.add_argument("cach", nargs="+")
    p.add_argument("--mo-hinh", required=True)
    p.add_argument("--giong", default="st3-f4")
    p.add_argument("--lan", type=int, default=2)
    a = p.parse_args()
    import numpy as np

    tao.nap(a.mo_hinh, 2)
    nen = np.concatenate([tao.xu_ly(*tao.doc(tao.NEN, a.giong)), np.zeros(int(tao.TAN_SO * 0.22), np.float32)])
    for c in a.cach:
        c = c if c[-1] in ".!?" else c + "."
        nghe = []
        for _ in range(a.lan):
            y = tao.xu_ly(*tao.doc(c, a.giong))
            z = np.concatenate([nen, y]) if len(c) <= tao.NGAN else y
            nghe.append(" / ".join(tao.bo_nen(tao.chep(may, z)) for may in (0, 1)))
        print(f"{c}\n   " + "\n   ".join(nghe), flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
