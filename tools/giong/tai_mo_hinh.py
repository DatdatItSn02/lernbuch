#!/usr/bin/env python3
"""Tải giọng máy và hai máy nghe về một thư mục (mo-hinh.json: địa chỉ cố định, sha256). Có đủ rồi thì thôi.

  python3 tools/giong/tai_mo_hinh.py ~/mo-hinh
"""
import hashlib
import json
import sys
import tarfile
import urllib.request
from pathlib import Path

CAI_DAT = json.loads(Path(__file__).with_name("mo-hinh.json").read_text(encoding="utf-8"))


def tai(muc: dict, goc: Path) -> None:
    if (goc / muc["thu_muc"]).is_dir():
        print(f"✔ Đã có {muc['ten']}")
        return
    goc.mkdir(parents=True, exist_ok=True)
    tam = goc / "tam.tar.bz2"
    ma = hashlib.sha256()
    for lan in range(1, 4):
        try:
            ma = hashlib.sha256()
            with urllib.request.urlopen(muc["url"], timeout=120) as r, tam.open("wb") as f:
                while khuc := r.read(1 << 20):
                    ma.update(khuc)
                    f.write(khuc)
            break
        except OSError as e:
            print(f"Tải {muc['ten']} hỏng lần {lan}: {e}", file=sys.stderr)
            if lan == 3:
                raise
    if ma.hexdigest() != muc["sha256"]:
        tam.unlink()
        raise SystemExit(f"✘ {muc['ten']}: sha256 {ma.hexdigest()} khác bản đã chốt, không dùng")
    with tarfile.open(tam) as t:
        t.extractall(goc, filter="data")
    tam.unlink()
    print(f"✔ Đã tải {muc['ten']}")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Dùng: python3 tools/giong/tai_mo_hinh.py <thư mục>")
    for khoa in ("giong", "nghe_1", "nghe_2"):
        tai(CAI_DAT[khoa], Path(sys.argv[1]).expanduser())
