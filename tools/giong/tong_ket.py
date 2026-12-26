#!/usr/bin/env python3
"""Gộp manifest của các phần (nhiều lượt thì thư mục con xếp theo tên, lượt sau đè lượt trước), đếm, và liệt kê chữ mà máy nghe vẫn chép lệch để soát lại (docs/viec-giong-lernbuch.md mục 5).

  python3 tools/giong/tong_ket.py <thư mục có manifest-*.jsonl, loi-*.jsonl> --ra <thư mục báo cáo> [--can can.jsonl]
Ghi <ra>/manifest.jsonl (đủ các dòng, mỗi file một dòng) và <ra>/nghi.jsonl (chữ còn lệch, lệch nhiều trước). Thiếu file so với danh sách hay có lỗi thì
mã thoát 1.
"""
import argparse
import json
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from kiem import DAT  # noqa: E402


def doc_jsonl(cac: list[Path]) -> list[dict]:
    return [json.loads(d) for f in cac for d in f.read_text(encoding="utf-8").splitlines() if d.strip()]


def tong_ket(vao: Path, ra: Path, can: Path | None = None) -> int:
    dong = {x["hash"]: x for x in doc_jsonl(sorted(vao.rglob("manifest-*.jsonl")))}
    # Chữ lỗi ở lượt trước mà lượt sau đã tạo được thì thôi
    loi = [x for x in doc_jsonl(sorted(vao.rglob("loi-*.jsonl"))) if x.get("ma") not in dong]
    ra.mkdir(parents=True, exist_ok=True)
    (ra / "manifest.jsonl").write_text("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in dong.values()), encoding="utf-8")
    nghi = sorted((x for x in dong.values() if x.get("lech", 0) > DAT), key=lambda x: (-x["lech"], x["text"]))
    (ra / "nghi.jsonl").write_text("".join(json.dumps({k: x[k] for k in ("lech", "voice", "text", "doc", "nghe", "hash") if k in x}, ensure_ascii=False) + "\n" for x in nghi), encoding="utf-8")

    giong = Counter(x["voice"] for x in dong.values())
    gio = sum(x["duration_ms"] for x in dong.values()) / 3.6e6
    mb = sum(x["bytes"] for x in dong.values()) / 1e6
    n = len(dong) or 1
    print(f"✔ {len(dong)} file, {gio:.1f} giờ tiếng, {mb:.0f} MB; đọc lại {sum(x.get('lan', 1) > 1 for x in dong.values())}; máy nghe còn chép lệch {len(nghi)} ({len(nghi) / n:.1%})")
    for g, k in giong.most_common():
        print(f"   {g}: {k}")
    for lon, nho in ((9, 0.5), (0.5, 0.25), (0.25, 0.1), (0.1, DAT)):
        print(f"   lệch từ {nho} tới {lon}: {sum(nho < x['lech'] <= lon for x in nghi)}")
    thieu = 0
    if can is not None:
        thieu = len({x["ma"] for x in doc_jsonl([can])} - dong.keys())
    if loi or thieu:
        print(f"✘ {len(loi)} chữ lỗi, thiếu {thieu} file so với danh sách")
        for x in loi[:20]:
            print("   lỗi:", x.get("giong"), str(x.get("chu"))[:80], "|", x.get("loi"))
    return 1 if loi or thieu else 0


if __name__ == "__main__":
    p = argparse.ArgumentParser(description="Gộp kết quả tạo giọng")
    p.add_argument("vao", type=Path)
    p.add_argument("--ra", required=True, type=Path)
    p.add_argument("--can", type=Path)
    a = p.parse_args()
    sys.exit(tong_ket(a.vao, a.ra, a.can))
