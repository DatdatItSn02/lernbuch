"""Cập nhật danh sách "đã có" trong docs/prompt-tim-anh-hom-nay.md từ database/data/anh-ngay.json.

    python3 tools/anh-ngay/da_co.py

Thay các dòng nằm giữa dòng "ĐÃ CÓ TRONG HỆ THỐNG…" và dòng đóng khung ``` bằng mã ảnh và từ chính đang có,
để AI đi tìm ảnh không lấy trùng (nạp trùng mã sẽ ghi đè từ của ảnh cũ).
"""

import json
import sys
import textwrap
from pathlib import Path

GOC = Path(__file__).resolve().parents[2]
DU_LIEU = GOC / 'database/data/anh-ngay.json'
PROMPT = GOC / 'docs/prompt-tim-anh-hom-nay.md'
DAU = 'ĐÃ CÓ TRONG HỆ THỐNG'


def khoi(tieu_de: str, muc: list[str]) -> list[str]:
    return [tieu_de, *textwrap.wrap(', '.join(muc), width=132, break_long_words=False, break_on_hyphens=False)]


def cap_nhat(du_lieu: Path, prompt: Path) -> tuple[int, int]:
    """Ghi lại danh sách vào file prompt; trả (số mã ảnh, số từ chính). Thiếu dòng mốc thì ném LookupError và không ghi gì."""
    anh = json.loads(du_lieu.read_text(encoding='utf-8'))
    ma = sorted(a['code'] for a in anh)
    chinh = sorted({w['front'] for a in anh for w in a.get('words', []) if w.get('main')}, key=lambda s: s.split(' ', 1)[-1].lower())
    moi = [*khoi(f'Mã ảnh ({len(ma)}):', ma), *khoi(f'Từ chính ({len(chinh)}):', chinh)]

    dong = prompt.read_text(encoding='utf-8').split('\n')
    dau = next((i for i, d in enumerate(dong) if d.startswith(DAU)), None)
    het = None if dau is None else next((i for i in range(dau + 1, len(dong)) if dong[i].strip() == '```'), None)
    if dau is None or het is None:
        raise LookupError(f'Không thấy dòng "{DAU}…" hoặc dòng đóng khung trong {prompt}')

    dong[dau + 1:het] = moi
    prompt.write_text('\n'.join(dong), encoding='utf-8')
    return len(ma), len(chinh)


def main() -> int:
    try:
        so_ma, so_tu = cap_nhat(DU_LIEU, PROMPT)
    except LookupError as e:
        print(e, file=sys.stderr)
        return 1
    print(f'{PROMPT.relative_to(GOC)}: {so_ma} mã ảnh, {so_tu} từ chính')
    return 0


if __name__ == '__main__':
    sys.exit(main())
