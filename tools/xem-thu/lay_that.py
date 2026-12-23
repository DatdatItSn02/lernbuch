#!/usr/bin/env python3
"""Lấy nội dung thật của khoá học cho trang xem thử (bài ngữ pháp, các phần của chương), để soát màn bằng bài thật thay vì bài mẫu.

  python3 -I tools/xem-thu/lay_that.py <thư mục raw_v7> [K01 K05 …]

Ghi tools/xem-thu/that/{ngu-phap,khoa-hoc,danh-sach}.json (không commit; danh-sach: danh sách bài nghe và bài ngữ pháp, đợt 27i). Tách khối ngữ pháp như app/Support/NhapLernweb/ChuyenVanBan.php (h2 + md).
"""
import json
import re
import sys
from pathlib import Path

RA = Path(__file__).resolve().parent / 'that'
LOAI = {'Lernziele': 'goals', 'Wortschatz': 'vocab', 'Dialog': 'dialog', 'Grammatik': 'grammar', 'Übungen': 'exercises', 'Text': 'text'}


def khoi_ngu_phap(dong):
    khoi, gom = [], []

    def xa():
        x = '\n'.join(gom).strip('\n')
        if x.strip():
            khoi.append({'t': 'md', 'x': x})
        gom.clear()

    for d in dong:
        m = re.match(r'^\*\*(\d+)\. (.+?)\*\*\s*(.*)$', d)
        if m:
            xa()
            khoi.append({'t': 'h2', 'x': m[2].replace('*', '').strip().rstrip('.')})
            if m[3]:
                gom.append(m[3])
            continue
        gom.append(d)
    xa()
    return khoi


def main():
    goc = Path(sys.argv[1]) / 'chapters'
    chon = sys.argv[2:]
    np, kh = {}, {}
    bai = []
    chuong, nghe, cap_cua = [], [], {}
    for f in sorted(goc.glob('K*.json')):
        d = json.loads(f.read_text(encoding='utf-8'))
        ma = d['meta']['id']
        cap = d['meta']['level'][:2]
        chuong.append({'code': f'{cap}-{ma}', 'level': cap, 'no': 0, 'name': f"{ma} · {d['meta']['title_de']} · {d['meta'].get('title_en')}", 'subgroups': []})
        # Như GoiNghe.php: hội thoại của từng bài, rồi bài nghe của chương
        nghe += [f'{m[1]} · {m[2]} · Dialog' for s in d['sections'] if (m := re.match(r'^(K\d\d[A-Z]) · (.*?)(?: — |$)', s['title']))]
        nghe.append(f"{ma} · {d['meta']['title_de']} · Hörtext")
        cap_cua[ma] = cap
        for i, s in enumerate(d['sections']):
            ten, _, tieng_anh = s['title'].partition(' — ')
            m = re.match(r'^(K\d\d[A-Z]) · (.*)$', ten)
            bai_ma, ten_de = (m[1], m[2]) if m else (None, ten.split(' · ')[0])
            khoi = []
            for k in s['blocks']:
                tua = str(k.get('title') or '')
                loai = next((v for x, v in LOAI.items() if tua.startswith(x)), 'text')
                than = '\n'.join(k.get('lines') or []).strip('\n') or None
                o = {'code': k.get('block_id'), 'kind': loai, 'title_de': tua.split(' · ')[0], 'title_en': tua.partition(' · ')[2] or None, 'body': than}
                if loai == 'grammar' and bai_ma and than:
                    slug = f'lw-{bai_ma.lower()}-grammatik'
                    o['lesson'] = {'slug': slug, 'title': bai_ma}
                    kn = khoi_ngu_phap(k['lines'])
                    diem = ' · '.join(x['x'] for x in kn if x['t'] == 'h2')
                    bai.append(slug)
                    np[f'/api/v1/ngu-phap/{slug}'] = {'data': {
                        'id': len(bai), 'slug': slug, 'title': f'{bai_ma} · {diem}', 'level': cap, 'chapter': {'code': f'{cap}-{ma}', 'level': cap, 'no': 0, 'name': f"{ma} · {d['meta']['title_de']}"},
                        'role': 'core', 'title_de': None, 'title_local': f'{bai_ma} · {diem}', 'blocks': kn, 'translation': None,
                        'sets': [{'slug': f'lw-{bai_ma.lower()}', 'title': f'{bai_ma} · Übungen', 'count': 14}], 'prev': None, 'next': None, 'topics': [],
                        'course': {'chapter': ma, 'section': f'S{i:02d}', 'lesson': bai_ma, 'title_de': ten_de, 'title_en': tieng_anh or None}, 'read': False,
                    }}
                khoi.append(o)
            if not chon or ma in chon:
                kh[f'/api/v1/khoa-hoc/{ma}/S{i:02d}'] = {
                    'data': {'chapter': {'code': ma, 'level': ' ABC'.index(cap[0]) * 2 - 2 + int(cap[1]), 'title_de': d['meta']['title_de'], 'title_en': d['meta'].get('title_en')},
                             'code': f'{ma}.S{i:02d}', 'kind': 'lesson' if bai_ma else 'overview', 'lesson_code': bai_ma, 'title_de': ten_de, 'title_en': tieng_anh or None,
                             'intro': '\n'.join(s.get('intro') or []) or None, 'blocks': khoi, 'prev': None, 'next': None},
                    'meta': {'done': [], 'sets': {}},
                }
    for a, b in zip(bai, bai[1:]):
        np[f'/api/v1/ngu-phap/{a}']['data']['next'] = {'slug': b, 'title': b}
        np[f'/api/v1/ngu-phap/{b}']['data']['prev'] = {'slug': a, 'title': a}
    RA.mkdir(exist_ok=True)
    (RA / 'ngu-phap.json').write_text(json.dumps(np, ensure_ascii=False), encoding='utf-8')
    (RA / 'khoa-hoc.json').write_text(json.dumps(kh, ensure_ascii=False), encoding='utf-8')
    hoc = {'level': 1, 'chapter': 'K03'}
    ds = {
        '/api/v1/ngu-phap': {
            'data': {'chapters': chuong, 'lessons': [{**{k: v for k, v in np[f'/api/v1/ngu-phap/{s}']['data'].items() if k in ('slug', 'title', 'level', 'role', 'title_de')},
                                                      'title_local': None, 'subgroup': None, 'chapter': np[f'/api/v1/ngu-phap/{s}']['data']['chapter']['code'], 'exercises': 23} for s in bai]},
            'meta': {'read': bai[:7], 'current': hoc},
        },
        '/api/v1/nghe': {
            'data': {'library': [{'id': 100 + i, 'title': x, 'level': cap_cua[x[:3]], 'kind': 'tts', 'timed': True, 'segments': 12, 'passed': 12 if i < 8 else 5 if i == 8 else 0, 'own': False} for i, x in enumerate(nghe)],
                     'mine': [], 'failed': [{'id': 101, 'title': nghe[1], 'count': 3}]},
            'meta': {'limit': 50, 'can_create': True, 'subtitles': False, 'ai_transcribe': False, 'ai_transcribe_minutes': 10, 'current': hoc},
        },
    }
    (RA / 'danh-sach.json').write_text(json.dumps(ds, ensure_ascii=False), encoding='utf-8')
    print(len(np), 'bài ngữ pháp,', len(kh), 'phần')


main()
