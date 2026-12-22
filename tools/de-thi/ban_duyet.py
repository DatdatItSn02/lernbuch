"""Bản in để duyệt nội dung đề thi thử: lời thoại, bài đọc, câu hỏi (đáp án đúng in đậm, có dấu ✓), đề viết, đề nói, bài mẫu.

    python3 tools/de-thi/ban_duyet.py 'database/data/de-thi/goethe-b1-*.json' '/tmp/De thi thu B1 ban duyet.pdf'

Ra file .html cùng tên; có Chromium của Playwright (/opt/pw-browsers) thì in luôn ra PDF. Không commit file kết quả.
"""

import glob
import html
import json
import subprocess
import sys

KY_NANG = {'listen': 'Nghe', 'read': 'Đọc', 'write': 'Viết', 'speak': 'Nói'}
CSS = ("@page{size:A4;margin:18mm}body{font:11pt/1.5 'DejaVu Sans',sans-serif;color:#1b1e2b}h1{font-size:20pt;margin:0;break-before:page}"
       "h2{font-size:13pt;border-bottom:2px solid #1b1e2b;padding-bottom:4px;margin:22px 0 8px;break-after:avoid;display:flex;justify-content:space-between}"
       "h2 span{font-size:10pt;font-weight:400}p{margin:4px 0}.m{color:#555}.t{background:#f5f1ea;padding:8px 12px;border-radius:6px}"
       ".n{font-weight:700;margin-top:8px;break-after:avoid}.ng{color:#a34a12}.c{break-inside:avoid;margin:8px 0}.l{margin-left:12px}"
       "td{border:1px solid #ccc;padding:5px 10px}table{border-collapse:collapse}")
e = html.escape


def doan(ds):
    return '<div class=t>' + ''.join(f'<p class=n>{e(x[3:])}</p>' if x.startswith('## ') else f'<p>{e(x)}</p>'.replace('\n', '<br>') for x in ds) + '</div>'


def mot_de(d: dict) -> str:
    o = [f"<h1>{e(d['ten'])}</h1><p class=m>Bản để duyệt · {d['phut']} phút · {d['thang']['raw_max']} điểm thô · đáp án đúng in đậm, có dấu ✓</p>"]
    for p in d['phan']:
        o.append(f"<h2>{e(p['ten'])}<span>{KY_NANG[p['ky_nang']]} · {p['diem']} điểm</span></h2>")
        if 'loi_thoai' in p:
            o.append('<div class=t>' + ''.join(f'<p class=n>{e(b)}</p>' if a == 'Ansage' else f'<p><b class=ng>{e(a)}</b> {e(b)}</p>' for a, b in p['loi_thoai']) + '</div>')
        if 'doan' in p:
            o.append(doan(p['doan']))
        for c in p.get('cau', []):
            sai = '' if len(c['sai']) > 4 else ''.join(f' &nbsp;·&nbsp; {e(x)}' for x in c['sai'])
            o.append(f"<div class=c><p>{e(c['q'])}</p><p class=l><b>✓ {e(c['a'])}</b>{sai}</p></div>")
        if 'de' in p:
            o.append(doan(p['de'].split('\n\n')))
        if 'o' in p:
            o.append('<table>' + ''.join(f"<tr><td>{e(x['label'])}<td><b>{e(x['key'])}</b>" for x in p['o']) + '</table>')
        if 'y' in p:
            o.append('<ul>' + ''.join(f'<li>{e(x)}' for x in p['y']) + '</ul>')
        if p.get('mau'):
            o.append('<p><b>Bài mẫu</b></p>' + doan(p['mau'].split('\n\n')))
    return ''.join(o)


def main(argv: list[str]) -> int:
    if len(argv) != 2:
        print(__doc__)
        return 2
    cac_de = sorted(glob.glob(argv[0]))
    if not cac_de:
        print('✘ Không có file đề nào.')
        return 2
    than = ''.join(mot_de(json.load(open(f, encoding='utf-8'))) for f in cac_de)
    ra = argv[1][:-4] if argv[1].lower().endswith('.pdf') else argv[1]
    with open(ra + '.html', 'w', encoding='utf-8') as f:
        f.write(f'<!doctype html><html lang=vi><meta charset=utf-8><style>{CSS}</style>{than}')
    chrome = sorted(glob.glob('/opt/pw-browsers/chromium-*/chrome-linux64/chrome'))
    if chrome:
        subprocess.run([chrome[-1], '--headless', '--no-sandbox', '--disable-gpu', '--disable-background-networking', '--no-pdf-header-footer', f'--print-to-pdf={ra}.pdf', f'file://{ra}.html'],
                       capture_output=True, timeout=180)
    print(f'{len(cac_de)} đề → {ra}.html' + (f', {ra}.pdf' if chrome else ' (không có Chromium: mở file HTML rồi in ra PDF)'))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
