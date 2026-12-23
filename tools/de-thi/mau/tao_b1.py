"""Dựng file đề B1 Goethe-Format từ nội dung viết gọn (đợt 22, docs/viec-de-thi-dot-22.md).

    python3 tools/de-thi/mau/tao_b1.py <thư mục nội dung> [thư mục ra, mặc định /tmp/de-thi-thu]

Thư mục nội dung có các file d1.py … d5.py, mỗi file một biến DE (khung ở noi_dung_b1_khung.py).
Mỗi bộ ra bốn file: goethe-b1-0N-l.json (Lesen), -h (Hören), -s (Schreiben), -p (Sprechen).
Bộ dựng tự đánh số câu, ghép lựa chọn, và kiểm trước những gì `DeThi::kiem` cùng test sẽ kiểm:
số câu từng phần, câu chứng minh có trong bài, độ dài, câu hỏi không trùng, tỉ lệ đúng/sai. Có lỗi thì không ghi file nào.
"""
import glob
import json
import math
import os
import runpy
import sys

R, F, JA, NEIN = 'Richtig', 'Falsch', 'Ja', 'Nein'
KHONG = 'Keine Anzeige passt.'
CHU = 'ABCDEFGHIJ'
FOLIEN = ['Thema und Aufbau vorstellen', 'Eigene Erfahrung erzählen', 'Die Situation in meinem Heimatland', 'Vorteile, Nachteile und meine Meinung', 'Schluss und Dank']
THANG = {'raw_max': 30, 'scaled_max': 100, 'factor': 3.33, 'pass_points': 60}
THANG_100 = {'raw_max': 100, 'scaled_max': 100, 'factor': 1, 'pass_points': 60}
MODUL = {'l': ('Lesen', 65, THANG), 'h': ('Hören', 40, THANG), 's': ('Schreiben', 60, THANG_100), 'p': ('Sprechen', 30, THANG_100)}

loi, canh_bao, da_hoi = [], [], {}


def sai(dk, cho, tin):
    if dk:
        loi.append(f'{cho}: {tin}')


def so_tu(x):
    return len((' '.join(x) if isinstance(x, list) else x).split())


def tam(cho, x, thap, cao):
    """Số từ ngoài khoảng thì chỉ cảnh báo."""
    n = so_tu(x)
    if not thap <= n <= cao:
        canh_bao.append(f'{cho}: {n} từ (nên {thap} đến {cao})')


def cau(cho, i, q, a, khac, ev, bai):
    """Một câu hỏi: kiểm độ dài, lựa chọn, câu chứng minh nằm trọn trong một đoạn của `bai`, không trùng câu khác."""
    sai(not q or len(q) > 290, cho, f'câu {i} trống hoặc dài quá 290 ký tự')
    lua = [a, *khac]
    sai(len(set(lua)) != len(lua) or any(not x or len(x) > 200 for x in lua), cho, f'câu {i}: lựa chọn trùng, trống hoặc dài quá 200')
    sai(ev is not None and (not ev or len(ev) > 300 or not any(ev in d for d in bai)), cho, f'câu {i}: câu chứng minh không nằm trong một đoạn, hoặc dài quá 300: {str(ev)[:60]}')
    sai(q in da_hoi, cho, f'câu {i} trùng chữ với {da_hoi.get(q)}')
    da_hoi[q] = f'{cho} câu {i}'
    return {'q': f'{i}. {q}', 'a': a, 'sai': khac, 'ev': ev}


def can_bang(cho, dung):
    """Phần đúng/sai: số câu đúng từ một phần ba tới hai phần ba."""
    n, k = len(dung), sum(1 for x in dung if x)
    sai(not math.ceil(n / 3) <= k <= n * 2 // 3, cho, f'{k}/{n} câu đúng, cần {math.ceil(n / 3)} đến {n * 2 // 3}')


def dung_sai(cho, ds, tu, bai, co=R, khong=F):
    can_bang(cho, [x[1] for x in ds])
    return [cau(cho, i, q, co if d else khong, [khong if d else co], ev, bai) for i, (q, d, ev) in enumerate(ds, tu)]


def abc(cho, ds, tu, bai):
    for q, a, khac, ev in ds:
        sai(len(khac) != 2, cho, f'"{q[:40]}": cần đúng hai lựa chọn sai')
    return [cau(cho, i, q, a, list(khac), ev, bai) for i, (q, a, khac, ev) in enumerate(ds, tu)]


def doan_ok(cho, doan):
    sai(any(not d or len(d) > 2000 for d in doan), cho, 'có đoạn trống hoặc dài quá 2000 ký tự')
    sai(len('\n\n'.join(doan)) < 200, cho, 'bài ngắn hơn 200 ký tự')
    return doan


def loi_ok(cho, lt, nguoi=None):
    sai(any(len(x) != 2 or not x[0] or len(x[0]) > 60 or not x[1] or len(x[1]) > 400 for x in lt), cho, 'có lượt lời thiếu người nói, trống, hoặc dài quá 400 ký tự')
    sai(nguoi is not None and any(x[0] not in nguoi for x in lt), cho, f'người nói phải là một trong {nguoi}')
    return [list(x) for x in lt]


def lesen(n, d):
    c, P = f'bộ {n} Lesen', []
    x = d['l1']; sai(len(x['cau']) != 6, c, 'l1 cần 6 câu'); tam(f'{c} l1', x['doan'], 240, 360)
    bai = doan_ok(f'{c} l1', ['## ' + x['tieu_de'], *x['doan']])
    P.append({'ma': 'l1', 'ky_nang': 'read', 'ten': 'Lesen, Teil 1: ' + x.get('ten', 'Ein Blog'), 'diem': 6, 'doan': bai, 'cau': dung_sai(f'{c} l1', x['cau'], 1, x['doan'])})

    x = d['l2']; sai(len(x['bai']) != 2, c, 'l2 cần hai bài báo'); bai, hoi = [], []
    for k, (tieu_de, doan, ds) in enumerate(x['bai']):
        sai(len(ds) != 3, c, f'l2 bài {k + 1} cần 3 câu'); tam(f'{c} l2 bài {k + 1}', doan, 140, 230)
        bai += [f'## Text {k + 1}: {tieu_de}', *doan]; hoi += abc(f'{c} l2', ds, 7 + 3 * k, doan)
    P.append({'ma': 'l2', 'ky_nang': 'read', 'ten': 'Lesen, Teil 2: Zwei Zeitungstexte', 'diem': 6, 'doan': doan_ok(f'{c} l2', bai), 'cau': hoi})

    x = d['l3']; qc = x['anzeigen']; sai(len(qc) != 10 or len(x['cau']) != 7, c, 'l3 cần 10 quảng cáo và 7 tình huống')
    tat = [f'Anzeige {k}' for k in CHU] + [KHONG]; dung = [k for _, k, _ in x['cau']]
    sai(dung.count(None) != 1, c, 'l3 cần đúng một tình huống không có quảng cáo')
    co = [k for k in dung if k is not None]; sai(len(set(co)) != len(co) or any(k not in CHU for k in co), c, 'l3: mỗi quảng cáo dùng nhiều nhất một lần, chữ A đến J')
    for k, (ten, chu) in zip(CHU, qc):
        tam(f'{c} l3 quảng cáo {k}', chu, 22, 55)
    hoi = [cau(f'{c} l3', i, q, f'Anzeige {k}' if k else KHONG, [t for t in tat if t != (f'Anzeige {k}' if k else KHONG)], ev if k else None,
               [qc[CHU.index(k)][1]] if k is not None and k in CHU[:len(qc)] else []) for i, (q, k, ev) in enumerate(x['cau'], 13)]
    P.append({'ma': 'l3', 'ky_nang': 'read', 'ten': 'Lesen, Teil 3: Anzeigen', 'diem': 7,
              'doan': doan_ok(f'{c} l3', [y for k, (ten, chu) in zip(CHU, qc) for y in (f'## Anzeige {k}: {ten}', chu)]), 'cau': hoi})

    x = d['l4']; yk = x['meinungen']; sai(len(yk) != 7, c, 'l4 cần 7 ý kiến'); sai('{}' not in x['hoi'], c, 'l4: hoi cần chỗ {} cho tên người')
    sai(len({t for t, *_ in yk}) != 7, c, 'l4: tên người trùng nhau'); can_bang(f'{c} l4', [dy for *_, dy, _ in yk]); bai, hoi = [x['mo']], []
    for i, (ten, them, chu, dy, ev) in enumerate(yk, 20):
        tam(f'{c} l4 {ten}', chu, 30, 75); bai += [f'## {ten}, {them}' if them else f'## {ten}', chu]
        hoi.append(cau(f'{c} l4', i, x['hoi'].format(ten), JA if dy else NEIN, [NEIN if dy else JA], ev, [chu]))
    P.append({'ma': 'l4', 'ky_nang': 'read', 'ten': 'Lesen, Teil 4: Meinungen', 'diem': 7, 'doan': doan_ok(f'{c} l4', bai), 'cau': hoi})

    x = d['l5']; sai(len(x['cau']) != 4, c, 'l5 cần 4 câu'); tam(f'{c} l5', [y for y in x['doan'] if not y.startswith('## ')], 150, 260)
    P.append({'ma': 'l5', 'ky_nang': 'read', 'ten': 'Lesen, Teil 5: ' + x.get('ten', 'Regeln'), 'diem': 4, 'doan': doan_ok(f'{c} l5', ['## ' + x['tieu_de'], *x['doan']]),
              'cau': abc(f'{c} l5', x['cau'], 27, x['doan'])})
    return P


def hoeren(n, d):
    c, P = f'bộ {n} Hören', []
    x = d['h1']; sai(len(x) != 5, c, 'h1 cần 5 đoạn'); lt, hoi = [], []; can_bang(f'{c} h1', [t['rf'][1] for t in x])
    for k, t in enumerate(x):
        chu = [y[1] for y in t['loi']]; tam(f'{c} h1 đoạn {k + 1}', chu, 40, 90); lt += [['Ansage', f'Nummer {k + 1}.'], *loi_ok(f'{c} h1', t['loi'])]
        q, dg, ev = t['rf']; hoi.append(cau(f'{c} h1', 2 * k + 1, q, R if dg else F, [F if dg else R], ev, chu)); hoi += abc(f'{c} h1', [t['mc']], 2 * k + 2, chu)
    P.append({'ma': 'h1', 'ky_nang': 'listen', 'ten': 'Hören, Teil 1: Kurze Texte', 'diem': 10, 'loi_thoai': lt, 'cau': hoi})

    for ma, tu, so, ten, khoang in (('h2', 11, 5, 'Eine Führung', (210, 340)), ('h3', 16, 7, 'Ein Gespräch', (250, 360))):
        x = d[ma]; chu = [y[1] for y in x['loi']]; sai(len(x['cau']) != so, c, f'{ma} cần {so} câu'); tam(f'{c} {ma}', chu, *khoang)
        hoi = abc(f'{c} {ma}', x['cau'], tu, chu) if ma == 'h2' else dung_sai(f'{c} {ma}', x['cau'], tu, chu)
        P.append({'ma': ma, 'ky_nang': 'listen', 'ten': f'Hören, Teil {ma[1]}: ' + x.get('ten', ten), 'diem': so, 'loi_thoai': loi_ok(f'{c} {ma}', x['loi']), 'cau': hoi})

    x = d['h4']; ng = x['nguoi']; sai(len(ng) != 3 or len(set(ng)) != 3, c, 'h4 cần đúng ba người nói'); sai(len(x['cau']) != 8, c, 'h4 cần 8 câu'); tam(f'{c} h4', [y[1] for y in x['loi']], 330, 470)
    dem = [sum(1 for _, a, _ in x['cau'] if a == t) for t in ng]; sai(min(dem) < 1 or max(dem) > 4, c, f'h4: mỗi người 1 đến 4 câu, đang là {dem}'); hoi = []
    for i, (q, a, ev) in enumerate(x['cau'], 23):
        sai(a not in ng, c, f'h4 câu {i}: {a} không phải người nói')
        hoi.append(cau(f'{c} h4', i, 'Wer sagt das? ' + q, a, [t for t in ng if t != a], ev, [y[1] for y in x['loi'] if y[0] == a]))
    P.append({'ma': 'h4', 'ky_nang': 'listen', 'ten': 'Hören, Teil 4: ' + x.get('ten', 'Eine Diskussion'), 'diem': 8, 'loi_thoai': loi_ok(f'{c} h4', x['loi'], ng), 'cau': hoi})
    return P


def tieu_chi(moi):
    return [{'code': 'task', 'name': 'Erfüllung', 'max': moi, 'desc': 'Alle Punkte sind bearbeitet, Textsorte und Register passen.'},
            {'code': 'coherence', 'name': 'Kohärenz', 'max': moi, 'desc': 'Der Text ist logisch aufgebaut, die Sätze sind verbunden.'},
            {'code': 'vocab', 'name': 'Wortschatz', 'max': moi, 'desc': 'Die Wörter passen zum Thema und zum Niveau B1.'},
            {'code': 'grammar', 'name': 'Strukturen', 'max': moi, 'desc': 'Die Sätze sind verständlich, Fehler stören das Verstehen kaum.'}]


def y_ok(cho, y, thap, cao):
    sai(not thap <= len(y) <= cao or any(not t or len(t) > 200 for t in y), cho, f'cần {thap} đến {cao} ý, mỗi ý tối đa 200 ký tự')
    return list(y)


def schreiben(n, d):
    c, P = f'bộ {n} Schreiben', []
    for ma, ten, diem, tu, so_y, duoi, khoang in (
            ('s1', 'Aufgabe 1: Eine E-Mail', 40, 80, (3, 3), 'Schreiben Sie ungefähr 80 Wörter und gehen Sie auf alle drei Punkte ein. Denken Sie an Anrede und Gruß.', (70, 115)),
            ('s2', 'Aufgabe 2: Meinung im Forum', 40, 80, (1, 3), 'Schreiben Sie Ihre Meinung dazu, ungefähr 80 Wörter.', (70, 115)),
            ('s3', 'Aufgabe 3: Eine formelle E-Mail', 20, 40, (1, 3), 'Schreiben Sie ungefähr 40 Wörter. Denken Sie an Anrede und Gruß.', (35, 65))):
        x = d[ma]; de = f"{x['de']}\n\n{duoi}"; sai(len(de) > 1000, f'{c} {ma}', f'đề dài {len(de)} ký tự, tối đa 1000'); sai(len(x['mau']) > 4000, f'{c} {ma}', 'bài mẫu dài quá 4000')
        tam(f'{c} {ma} bài mẫu', x['mau'], *khoang)
        P.append({'ma': ma, 'ky_nang': 'write', 'ten': f'Schreiben, {ten}', 'diem': diem, 'kieu': 'free', 'bang': f'G-B1-P{ma[1]}', 'so_tu': tu, 'de': de,
                  'y': y_ok(f'{c} {ma}', x['y'], *so_y), 'tieu_chi': tieu_chi(diem // 4), 'mau': x['mau']})
    return P


def sprechen(n, d):
    c, P = f'bộ {n} Sprechen', []
    x = d['p1']; de = f"{x['de']}\n\nPlanen Sie laut: Machen Sie zu jedem Punkt einen Vorschlag und begründen Sie ihn. In der Prüfung planen Sie zusammen mit einer anderen Person."
    tam(f'{c} p1 bài mẫu', x['mau'], 90, 160)
    P.append({'ma': 'p1', 'ky_nang': 'speak', 'ten': 'Sprechen, Teil 1: Etwas planen', 'diem': 33, 'kieu': 'long', 'giay_min': 90, 'giay_max': 180, 'so_tu': 60, 'bang': 'LW-LONG-TEXT-B1',
              'de': de, 'y': y_ok(f'{c} p1', x['y'], 4, 4), 'mau': x['mau']})
    x = d['p2']; de2 = f"Thema: {x['thema']}\n\nHalten Sie eine kurze Präsentation und sprechen Sie zu jeder der fünf Folien."; tam(f'{c} p2 bài mẫu', x['mau'], 150, 260)
    P.append({'ma': 'p2', 'ky_nang': 'speak', 'ten': 'Sprechen, Teil 2: Ein Thema präsentieren', 'diem': 48, 'kieu': 'long', 'giay_min': 120, 'giay_max': 210, 'so_tu': 120, 'bang': 'LW-LONG-TEXT-B1',
              'de': de2, 'y': y_ok(f'{c} p2', x.get('y', FOLIEN), 5, 5), 'mau': x['mau']})
    x = d['p3']; tam(f'{c} p3 tóm tắt', x['de'], 50, 95); tam(f'{c} p3 bài mẫu', x['mau'], 25, 60)
    de3 = f"Ihre Partnerin hat eine Präsentation gehalten. Das hat sie gesagt:\n\n{x['de']}\n\nGeben Sie Ihrer Partnerin eine kurze Rückmeldung und fragen Sie sie etwas zum Thema."
    P.append({'ma': 'p3', 'ky_nang': 'speak', 'ten': 'Sprechen, Teil 3: Über ein Thema sprechen', 'diem': 19, 'giay': 30, 'de': de3,
              'y': y_ok(f'{c} p3', x.get('y', ['Rückmeldung geben', 'Eine Frage stellen']), 1, 3), 'mau': x['mau']})
    for p, t in zip(P, (de, de2, de3)):
        sai(len(t) > 1000, f"{c} {p['ma']}", f'đề dài {len(t)} ký tự, tối đa 1000'); sai(len(p['mau']) > 4000, f"{c} {p['ma']}", 'bài mẫu dài quá 4000')
    return P


def dung(cac_de):
    """Trả về {tên file: nội dung đề}. Lỗi nằm ở biến `loi`."""
    ra = {}
    for d in sorted(cac_de, key=lambda x: x['so']):
        n = d['so']; sai(not 1 <= n <= 9, f'bộ {n}', 'so phải từ 1 đến 9')
        for m, ham in (('l', lesen), ('h', hoeren), ('s', schreiben), ('p', sprechen)):
            ten, phut, thang = MODUL[m]
            try:
                phan = ham(n, d)
            except (KeyError, ValueError, TypeError, IndexError) as e:
                loi.append(f'bộ {n} {ten}: thiếu hoặc sai khuôn: {e!r}'); continue
            sai(sum(p['diem'] for p in phan) != thang['raw_max'], f'bộ {n} {ten}', 'tổng điểm các phần khác raw_max')
            gioi = f'Übungstest von Lernbuch mit eigenen Texten im Format der Prüfung Goethe-Zertifikat B1, Modul {ten}. Das ist keine offizielle Prüfung.'
            if m == 'p':
                gioi += ' Die Zeit: etwa 15 Minuten Vorbereitung und 15 Minuten Sprechen. Sie sprechen hier allein.'
            ra[f'goethe-b1-0{n}-{m}.json'] = {'ma': f'goethe-b1-0{n}-{m}', 'ten': f'Goethe-Format B1 · Übungstest {n} · {ten}', 'cap': 3, 'phut': phut,
                                              'chung_chi': f'Format Goethe-Zertifikat B1 · {ten}', 'gioi_thieu': gioi, 'thang': thang, 'phan': phan}
    return ra


def main(argv):
    if len(argv) < 2:
        print(__doc__); return 2
    cac_de = [runpy.run_path(f)['DE'] for f in sorted(glob.glob(os.path.join(argv[1], 'd[0-9].py')))]
    ra = dung(cac_de)
    for x in canh_bao:
        print('cảnh báo ·', x)
    if loi or not ra:
        print('\n'.join(['LỖI · ' + x for x in loi] or ['Không thấy file d1.py … trong thư mục.'])); return 1
    dich = (argv[2] if len(argv) > 2 else '/tmp/de-thi-thu').rstrip('/'); os.makedirs(dich, exist_ok=True)
    for ten, de in ra.items():
        with open(os.path.join(dich, ten), 'w', encoding='utf-8') as f:
            json.dump(de, f, ensure_ascii=False, indent=1); f.write('\n')
    print(f'Đã ghi {len(ra)} file vào {dich}: {len(cac_de)} bộ, {len(da_hoi)} câu hỏi.')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
