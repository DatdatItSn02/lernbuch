"""Giao diện L, đợt 12: ghi màu trung bình (#rrggbb) của từng ảnh bìa vào public/anh/bia/bia.json (trường "mau").

Màu này làm nền khung ảnh lúc ảnh chưa tải xong. Chạy lại sau khi thêm hay đổi ảnh bìa:
    python3 tools/anh-ngay/mau_bia.py
rồi chép trường mau sang CAC_BIA ở resources/js/app/lib/bia.ts (test so hai bên).
"""

import json
import sys
from pathlib import Path

from PIL import Image

GOC = Path(__file__).resolve().parents[2] / 'public' / 'anh' / 'bia'


def mau(tep: Path) -> str:
    with Image.open(tep) as anh:
        r, g, b = anh.convert('RGB').resize((1, 1), Image.Resampling.BOX).getpixel((0, 0))
    return f'#{r:02x}{g:02x}{b:02x}'


def main() -> int:
    duong = GOC / 'bia.json'
    ds = json.loads(duong.read_text(encoding='utf-8'))
    thieu = []
    for muc in ds:
        tep = GOC / f"{muc['ten']}-600.jpg"
        if not tep.exists():
            thieu.append(tep.name)
            continue
        muc['mau'] = mau(tep)
    if thieu:
        print('Thiếu ảnh:', ', '.join(thieu), file=sys.stderr)
        return 1
    duong.write_text(json.dumps(ds, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    for muc in ds:
        print(muc['ten'], muc['mau'])
    return 0


if __name__ == '__main__':
    sys.exit(main())
