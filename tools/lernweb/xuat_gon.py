#!/usr/bin/env python3
"""Xuất chương khoá học Lernweb ra chữ gọn để đọc soát (docs/viec-hoan-thien-a1-a2.md, chặng 2).

Dùng: python3 -I tools/lernweb/xuat_gon.py <thư mục raw_v7> <thư mục ra> [K01 K02 …]
Mỗi chương một file <ra>/K01.txt. Không ghi vào kho: thư mục ra nên nằm ngoài repo.
Dạng: "## S01.B04 tựa" (khối), "Ü2 gap | lời dặn" (bộ), "  .03 đề → đáp án | đáp án khác" (câu).
"""
import json
import pathlib
import re
import sys


def dong(chu: str) -> str:
    chu = re.sub(r'\s*\|\s*', '|', chu.strip())
    return '' if re.fullmatch(r'[|:\- ]*', chu) else chu.strip('|')


def cau(it: dict) -> str:
    sp = it.get('answer_spec') or {}
    khac = [x for x in sp.get('candidates') or sp.get('model_variants') or [] if x != it.get('a')]
    khac += [' '.join(x) if isinstance(x, list) else str(x) for x in sp.get('accepted_tuples') or []]
    giai = f" // {sp['explanation_de']}" if sp.get('explanation_de') else ''
    q = ' '.join((it.get('q') or '').split())
    return f"  .{it['item_id'].rsplit('.', 1)[1]} {q} → {' '.join(str(it.get('a')).split())}" + ''.join(f' | {x}' for x in khac) + giai


def xuat(ch: dict) -> str:
    m = ch['meta']
    ra = [f"# {m['id']} {m['title_de']} / {m['title_en']} ({m['level']})", f"Ngữ pháp: {m.get('grammar')}"]
    for si, s in enumerate(ch['sections']):
        ra.append(f"\n# S{si:02d} {s['title']}")
        ra += [x for x in map(dong, s.get('intro') or []) if x]
        for b in s['blocks']:
            ra.append(f"## {b['block_id'][4:]} {b['title']}")
            ra += [x for x in map(dong, b['lines']) if x]
            for e in b['exercises']:
                ra.append(f"{e['id']} {e['type']} | {' '.join(e['prompt'].split())}")
                ctx = [x for x in map(dong, (e.get('context_markdown') or '').split('\n')) if x]
                ra += ['  > ' + x for x in ctx]
                ra += [cau(i) for i in e['items']]
    return '\n'.join(ra) + '\n'


def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    raw, ra = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    ra.mkdir(parents=True, exist_ok=True)
    for k in sys.argv[3:] or [f'K{i:02d}' for i in range(1, 25)]:
        chu = xuat(json.loads((raw / f'chapters/{k}.json').read_text(encoding='utf-8')))
        (ra / f'{k}.txt').write_text(chu, encoding='utf-8')
        print(k, len(chu))
    return 0


if __name__ == '__main__':
    sys.exit(main())
