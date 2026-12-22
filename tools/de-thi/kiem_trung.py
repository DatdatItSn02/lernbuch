"""So file đề thi thử tự soạn với văn bản đề gốc, để chắc không chép: tìm mọi cụm N từ liên tiếp có ở cả hai bên.

    python3 tools/de-thi/kiem_trung.py 'database/data/de-thi/goethe-b1-*.json' '/mnt/user-data/uploads/Luyện thi/B1/*/*.pdf'

File .pdf đọc bằng pdftotext (bản quét không có chữ thì báo và bỏ qua); file khác đọc như văn bản. Cụm nằm trong CHO_PHEP
(câu lệnh chung của mọi đề, câu tự giới thiệu) không tính. Mã thoát 1 khi còn cụm trùng, 2 khi không đọc được gì.
"""

import argparse
import glob
import json
import re
import subprocess
import sys

# Câu lệnh và câu chào mà đề nào cũng có: trùng thì không phải chép nội dung
CHO_PHEP = [
    'schreiben sie eine e mail an',
    'schreiben sie etwas zu allen drei punkten',
    'ich bin jahre alt ich komme aus',
    'ich bin jahre alt und komme aus',
    'lesen sie die aufgaben und den text',
    'wählen sie die richtige lösung a b oder c',
]


def tu(chu: str) -> list[str]:
    return re.findall(r'[a-zäöüß]+', chu.lower())


def cum(chu: str, n: int) -> set[tuple[str, ...]]:
    k = tu(chu)
    return {tuple(k[i:i + n]) for i in range(len(k) - n + 1)}


def doc(tep: str) -> str:
    if tep.lower().endswith('.pdf'):
        return subprocess.run(['pdftotext', '-layout', tep, '-'], capture_output=True, text=True).stdout
    with open(tep, encoding='utf-8', errors='replace') as f:
        return f.read()


def chu_cua_de(de: dict) -> str:
    """Mọi chữ người học thấy: các phần của đề (lời thoại, bài đọc, câu hỏi, đề viết, bài mẫu)."""
    return json.dumps(de.get('phan', []), ensure_ascii=False)


def trung(chu_de: str, chu_nguon: str, n: int) -> list[str]:
    cho_phep = set().union(*(cum(c, n) for c in CHO_PHEP)) if CHO_PHEP else set()
    return sorted(' '.join(c) for c in (cum(chu_de, n) & cum(chu_nguon, n)) - cho_phep)


def main(argv: list[str]) -> int:
    p = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    p.add_argument('de', help='mẫu tên file đề, vd database/data/de-thi/goethe-b1-*.json')
    p.add_argument('nguon', nargs='+', help='file đề gốc (.pdf, .txt) hoặc mẫu tên')
    p.add_argument('--n', type=int, default=6, help='số từ của một cụm (mặc định 6)')
    a = p.parse_args(argv)
    cac_de = sorted(glob.glob(a.de))
    nguon = sorted({t for m in a.nguon for t in (glob.glob(m) or [m])})
    if not cac_de or not nguon:
        print('✘ Không có file đề hoặc file nguồn nào.')
        return 2
    chu = {}
    for t in nguon:
        c = doc(t)
        if len(tu(c)) < 1000:
            print(f'! {t}: chỉ đọc được {len(tu(c))} chữ (bản quét?), bỏ qua')
            continue
        chu[t] = c
    if not chu:
        print('✘ Không đọc được chữ từ file nguồn nào.')
        return 2
    loi = 0
    for d in cac_de:
        with open(d, encoding='utf-8') as f:
            cd = chu_cua_de(json.load(f))
        for t, c in chu.items():
            for x in trung(cd, c, a.n):
                loi += 1
                print(f'✘ {d.split("/")[-1]} ~ {t.split("/")[-1]}: {x}')
    print(f'{len(cac_de)} đề, {len(chu)} file nguồn, cụm {a.n} từ: {"không trùng" if loi == 0 else f"{loi} cụm trùng"}')
    return 1 if loi else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
