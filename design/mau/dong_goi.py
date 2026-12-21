"""Đóng một bản mẫu trong design/mau/ thành một file HTML tự chứa (phông và ảnh nhúng base64) để gửi cho người xem.

    python3 design/mau/dong_goi.py design/mau/trang-gioi-thieu.html /tmp/trang-gioi-thieu-xem-thu.html

File kết quả không commit. Ảnh rộng hơn 1200px được thu lại, nén JPEG 72 để file nhẹ.
"""

import base64
import io
import re
import sys
from pathlib import Path

from PIL import Image

KIEU = {'.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png'}


def nhung(tep: Path) -> str:
    du = tep.read_bytes()
    if tep.suffix == '.jpg':
        with Image.open(tep) as anh:
            anh = anh.convert('RGB')
            anh.thumbnail((1200, 1200))
            ra = io.BytesIO()
            anh.save(ra, 'JPEG', quality=72)
            du = ra.getvalue()
    return f"data:{KIEU[tep.suffix]};base64,{base64.b64encode(du).decode()}"


def main() -> int:
    nguon, dich = Path(sys.argv[1]).resolve(), Path(sys.argv[2])
    html = nguon.read_text(encoding='utf-8')
    nho: dict[str, str] = {}

    def thay(m: re.Match[str]) -> str:
        duong = m.group(2)
        if duong not in nho:
            nho[duong] = nhung((nguon.parent / duong).resolve())
        return m.group(1) + nho[duong] + m.group(3)

    html = re.sub(r'(url\()(\.\./[^)]+)(\))', thay, html)
    html = re.sub(r'(src=")(\.\./[^"]+)(")', thay, html)
    dich.write_text(html, encoding='utf-8')
    print(dich, f'{dich.stat().st_size / 1e6:.2f} MB, {len(nho)} file nhúng')
    return 0


if __name__ == '__main__':
    sys.exit(main())
