"""Tải ảnh sáu chặng leo núi (giao diện L, đợt 5c) theo design/anh-chang.json vào public/img/chang/<muc>-<co>.jpg.

Chạy trên GitHub Actions (workflow tai-anh-chang): môi trường của Claude không tải được từ images.unsplash.com.
"""

import json
import pathlib
import sys
import time
import urllib.request

GOC = pathlib.Path(__file__).resolve().parents[2]
RA = GOC / "public" / "img" / "chang"
CO = (800, 1600)
CHAT = 78


def tai(url: str) -> bytes:
    for lan in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "lernbuch-anh-chang/1"})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            if lan == 2:
                raise
            print(f"  thử lại ({e})")
            time.sleep(2)
    raise RuntimeError("không tới đây")


def main() -> int:
    ds = json.loads((GOC / "design" / "anh-chang.json").read_text(encoding="utf-8"))
    RA.mkdir(parents=True, exist_ok=True)
    loi = 0
    tong = 0
    for m in ds:
        for co in CO:
            ten = RA / f"{m['muc']}-{co}.jpg"
            try:
                b = tai(f"{m['url']}?fm=jpg&q={CHAT}&w={co}")
            except Exception as e:  # noqa: BLE001
                print(f"LỖI mức {m['muc']} cỡ {co}: {e}")
                loi += 1
                continue
            if b[:3] != b"\xff\xd8\xff" or len(b) < 20_000:
                print(f"LỖI mức {m['muc']} cỡ {co}: không phải JPEG hoặc quá nhỏ ({len(b)} byte)")
                loi += 1
                continue
            ten.write_bytes(b)
            tong += len(b)
            print(f"{ten.relative_to(GOC)}  {len(b) // 1024} KB")
    print(f"Tổng {tong // 1024} KB")
    return 1 if loi else 0


if __name__ == "__main__":
    sys.exit(main())
