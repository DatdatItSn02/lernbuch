"""Lấy nét vẽ của các icon lucide đang dùng trong bản mẫu đợt 27, ghi vào icon.js (chạy lại khi thêm icon).

    python3 design/mau/dot-27/tao_icon.py
"""
import json
import re
from pathlib import Path

GOC = Path(__file__).resolve().parents[3]
TEN = """flame sunrise route library dumbbell search chevron-left chevron-right chevron-down arrow-right play pause volume-2 mic star
ellipsis check lock flag book-open layers clock settings bell user smartphone life-buoy download sun moon monitor graduation-cap
lightbulb triangle-alert bookmark headphones skip-back skip-forward turtle x sliders-horizontal eye-off pencil-line languages type
accessibility log-out credit-card target calendar-days message-circle-question image map-pin rotate-ccw circle-pause plus
flag-triangle-right table-2 repeat-2 gauge list-checks sparkles folder-plus square-pen arrow-left quote circle-help""".split()


def net(ten: str) -> str:
    js = (GOC / 'node_modules/lucide-react/dist/esm/icons' / f'{ten}.mjs').read_text(encoding='utf-8')
    khac = re.search(r"from '\./([\w-]+)\.mjs'", js)
    if khac and '__iconData = {' not in js and '__iconNode' not in js:
        return net(khac.group(1))
    ra = []
    for the, thuoc in re.findall(r'\[\s*"(\w+)",\s*\{([^}]*)\}\s*\]', js):
        kv = dict(re.findall(r'(\w+):\s*"([^"]*)"', thuoc))
        kv.pop('key', None)
        ra.append(f'<{the} ' + ' '.join(f'{k}="{v}"' for k, v in kv.items()) + '/>')
    return ''.join(ra)


def main() -> None:
    ban, thieu = {}, []
    for t in TEN:
        try:
            ban[t] = net(t)
        except FileNotFoundError:
            thieu.append(t)
    (Path(__file__).parent / 'icon.js').write_text('window.ICON = ' + json.dumps(ban, ensure_ascii=False, indent=0) + ';\n', encoding='utf-8')
    print(len(ban), 'icon; thiếu:', thieu)


main()
