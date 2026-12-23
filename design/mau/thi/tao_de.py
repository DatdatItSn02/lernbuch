"""Tạo de.js và icon.js cho bản mẫu chế độ thi (đợt 26) từ đề tự soạn của Lernbuch.

    python3 design/mau/thi/tao_de.py

Nội dung lấy nguyên từ database/data/de-thi/goethe-a1-01.json (đề do Lernbuch tự viết); không lấy gì từ đề có bản quyền.
Thời gian từng phần thi và số lần nghe là định dạng của kỳ thi (docs/viec-de-thi-dot-26.md mục 3).
"""
import json
import re
import zlib
from pathlib import Path

GOC = Path(__file__).resolve().parents[3]
DAY = Path(__file__).resolve().parent
TEN_MO_DUN = {'listen': 'Hören', 'read': 'Lesen', 'write': 'Schreiben', 'speak': 'Sprechen'}
PHUT = {'listen': 20, 'read': 25, 'write': 20, 'speak': 15}
LAN_NGHE = [2, 1, 2]
ICON = """x clock headphones book-open pencil-line mic volume-2 chevron-left chevron-right chevron-down chevron-up check list-checks play
rotate-ccw triangle-alert arrow-left arrow-right flag lock eye-off skip-forward circle-help square moon sun eye info timer
file-text award refresh-cw""".split()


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


def lua_chon(c: dict) -> list[str]:
    """Đáp án và các lựa chọn sai, xếp cố định (Richtig trước Falsch; còn lại theo mã băm để đáp án không luôn đứng đầu)."""
    tat = [c['a'], *c['sai']]
    if set(tat) == {'Richtig', 'Falsch'}:
        return ['Richtig', 'Falsch']
    ma = [t for t in tat if re.fullmatch(r'\S+ [A-Z]', t)]
    if len(ma) >= len(tat) - 1 and len(tat) > 4:  # "Anzeige A" … "Anzeige J", "Keine Anzeige passt.": giữ thứ tự chữ cái
        return sorted(ma) + [t for t in tat if t not in ma]
    return sorted(tat, key=lambda s: zlib.crc32((c['q'] + s).encode()))


def cau(c: dict) -> dict:
    m = re.match(r'(\d+)\.\s+(.*)', c['q'])
    return {'so': int(m.group(1)), 'q': m.group(2), 'o': lua_chon(c), 'dung': c['a'], 'ev': c.get('ev', '')}


def phan(p: dict, lan: int | None) -> dict:
    ten = p['ten'].split(', ', 1)[1]
    teil, _, phu = ten.partition(': ')
    ra = {'ma': p['ma'], 'kn': p['ky_nang'], 'teil': teil, 'ten': phu, 'diem': p['diem']}
    if p['ky_nang'] == 'listen':
        doan, nay = [], None
        for nguoi, chu in p['loi_thoai']:
            if nguoi == 'Ansage':
                nay = {'so': int(re.search(r'\d+', chu).group()), 'loi': []}
                doan.append(nay)
            else:
                nay['loi'].append([nguoi, chu])
        ra |= {'lan': lan, 'doan': doan, 'cau': [cau(c) for c in p['cau']]}
    elif p['ky_nang'] == 'read':
        khoi, nay = [], None
        for d in p['doan']:
            if d.startswith('## '):
                nay = {'dau': d[3:], 'chu': []}
                khoi.append(nay)
            else:
                nay['chu'].append(d)
        ra |= {'khoi': khoi, 'cau': [cau(c) for c in p['cau']]}
    elif p['ky_nang'] == 'write':
        ra |= {'kieu': p['kieu'], 'de': p['de']}
        ra |= {'o': p['o']} if p['kieu'] == 'form' else {'y': p['y'], 'so_tu': p['so_tu'], 'mau': p['mau']}
    else:
        ra |= {'de': p['de'], 'y': p['y'], 'giay': p['giay'], 'mau': p['mau']}
    return ra


def main() -> None:
    d = json.loads((GOC / 'database/data/de-thi/goethe-a1-01.json').read_text(encoding='utf-8'))
    cac, mo_dun, so_nghe = [], [], 0
    for p in d['phan']:
        lan = None
        if p['ky_nang'] == 'listen':
            lan = LAN_NGHE[so_nghe]
            so_nghe += 1
        cac.append(phan(p, lan))
        if not mo_dun or mo_dun[-1]['kn'] != p['ky_nang']:
            mo_dun.append({'kn': p['ky_nang'], 'ten': TEN_MO_DUN[p['ky_nang']], 'phut': PHUT[p['ky_nang']], 'phan': []})
        mo_dun[-1]['phan'].append(len(cac) - 1)
    # Một Teil có câu nhiều lựa chọn (B1, Lesen Teil 3) để vẽ cảnh "nhieu"
    b1 = json.loads((GOC / 'database/data/de-thi/goethe-b1-01-l.json').read_text(encoding='utf-8'))
    them = phan(next(p for p in b1['phan'] if p['ma'] == 'l3'), None)
    de = {'ten': d['ten'], 'gioi_thieu': d['gioi_thieu'], 'phut': d['phut'], 'thang': d['thang'], 'mo_dun': mo_dun, 'phan': cac, 'them': them}
    (DAY / 'de.js').write_text('window.DE = ' + json.dumps(de, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    icon, thieu = {}, []
    for t in ICON:
        try:
            icon[t] = net(t)
        except FileNotFoundError:
            thieu.append(t)
    (DAY / 'icon.js').write_text('window.ICON = ' + json.dumps(icon, ensure_ascii=False, indent=0) + ';\n', encoding='utf-8')
    print(len(cac), 'phần,', len(mo_dun), 'phần thi;', len(icon), 'icon; thiếu:', thieu)


main()
