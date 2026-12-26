#!/usr/bin/env python3
"""Mã các file không phải tạo lại: có trong manifest của lượt trước và cách đọc chưa đổi (luật ở doc_chu.py, cach-doc.json).

  python3 tools/giong/da_co.py manifest-1.jsonl manifest-2.jsonl … > da-co.txt
  … --bo-sai      chữ mà máy nghe còn chép ra từ khác thì cũng tạo lại (vừa đổi cách soát hay cách tách từ ghép)
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from doc_chu import cach_doc, doc_chu  # noqa: E402
from kiem import cho_khac  # noqa: E402


def con_dung(dong: dict, tay: dict[str, str], bo_sai: bool = False) -> bool:
    cu = dong.get("doc", dong["text"])
    if doc_chu(dong["text"], tay).rstrip(".") != cu.rstrip("."):
        return False
    return not (bo_sai and "chep" in dong and cho_khac(cu, dong["chep"]))


if __name__ == "__main__":
    tay = cach_doc()
    bo_sai = "--bo-sai" in sys.argv
    ma: dict[str, bool] = {}
    for f in (x for x in sys.argv[1:] if not x.startswith("--")):
        for d in Path(f).read_text(encoding="utf-8").splitlines():
            if d.strip():
                x = json.loads(d)
                ma[x["hash"]] = con_dung(x, tay, bo_sai)
    print("\n".join(h for h, dung in ma.items() if dung))
    print(f"Lượt trước có {len(ma)} file, {sum(not d for d in ma.values())} file phải tạo lại vì cách đọc đã đổi{' hay còn từ nghe sai' if bo_sai else ''}", file=sys.stderr)
