#!/usr/bin/env python3
"""Soát bằng máy nội dung A1, A2 của khoá học Lernweb (docs/viec-hoan-thien-a1-a2.md, chặng 1).

Dùng: python3 -I tools/lernweb/soat_a1_a2.py <thư mục raw_v7> <thư mục ra> [anh-tu.json]

Đọc chapters/K01.json … K24.json và wortschatz/{forms,senses}.jsonl. Ghi:
    <ra>/may.json   danh sách mục nghi vấn: {"loai", "ma", "cap", "muc", "ghi"}; muc: hong (chắc chắn sai về cấu trúc),
                    nghi (người đọc phải xem ở chặng 2), thieu (phần, bài, thẻ còn thiếu),
                    dich (có tiếng Anh nằm trong câu, dịch ở chặng 4)
    <ra>/may.md     bảng số đếm theo chương và theo loại
Không chép nội dung bài (kho công khai): chỉ mã, loại, số đếm và vài từ đơn ở mục vượt cấp.
"""
import collections
import json
import pathlib
import re
import sys

CHUONG = [f'K{i:02d}' for i in range(1, 25)]
TU_LAM = {'write', 'say'}                       # người học tự chấm hoàn toàn
CAN_NGU_LIEU = re.compile(r'\b(Bild(er)?|Foto(s)?|Zeichnung|Tabelle|Grafik|Stadtplan|Speisekarte|Anzeige(n)?|Hören Sie|'
                          r'picture|photo|listen|audio|chart|map)\b')
TU_CHU = re.compile(r"[A-Za-zÄÖÜäöüß]+")
DUOI = ('sten', 'esten', 'ste', 'ten', 'tet', 'est', 'ern', 'end', 'te', 'en', 'er', 'es', 'em', 'st', 'et', 'n', 'e', 's', 't')


def cap(k: str) -> str:
    return 'A1' if int(k[1:3]) <= 12 else 'A2'


def goc(t: str) -> set[str]:
    """Các gốc có thể có của một từ (bỏ đuôi chia, umlaut, ge-): chỉ để đoán "đã gặp hay chưa"."""
    t = t.lower().replace('ä', 'a').replace('ö', 'o').replace('ü', 'u').replace('ß', 'ss')
    ra = {t}
    for d in DUOI:
        if t.endswith(d) and len(t) - len(d) >= 3:
            ra.add(t[:-len(d)])
    ra |= {x[2:] for x in list(ra) if x.startswith('ge') and len(x) >= 5}
    return ra


def gon(s: str) -> str:
    return re.sub(r'\s+', ' ', re.sub(r'[^\w\s]', ' ', s.lower())).strip()


def co_tieng_anh(it: dict, duc: set[str], anh_ngu: set[str]) -> bool:
    """Lựa chọn hay gợi ý trong ngoặc của câu là tiếng Anh (người học tiếng Việt không hiểu): cần dịch ở chặng 4."""
    def la_anh(chu: str) -> bool:
        w = TU_CHU.findall(chu)
        return bool(w) and all(x.lower() in anh_ngu for x in w) and any(x.lower() not in duc for x in w)
    lc = [o['text'] for o in it.get('options') or []]
    if sum(la_anh(o) for o in lc) >= 2:
        return True
    return any(la_anh(m) for m in re.findall(r'\(([^()]*)\)', it.get('q') or ''))


def jsonl(p: pathlib.Path):
    with p.open(encoding='utf-8') as f:
        for d in f:
            if d.strip():
                yield json.loads(d)


def soat_bo(e: dict, them) -> None:
    ma, loai, items = e['group_id'], e['type'], e.get('items') or []
    lc = {o['id']: o['text'].strip() for o in e.get('group_options') or []}
    if not items:
        them('bo_rong', ma, 'hong')
        return
    if len(items) == 1 and loai not in TU_LAM:
        them('bo_mot_cau', ma, 'nghi')
    if len(items) > 20:
        them('bo_qua_dai', ma, 'nghi', f'{len(items)} câu')
    if '—' not in (e.get('prompt') or ''):
        them('loi_dan_khong_co_tieng_anh', ma, 'thieu')
    co_ctx = bool((e.get('context_markdown') or '').strip() or (e.get('block_context_markdown') or '').strip()
                  or e.get('available_input_block_ids') or e.get('source_block_ids'))
    if 'picture card' in (e.get('prompt') or ''):
        them('the_tranh_chi_co_chu', ma, 'nghi')
    elif CAN_NGU_LIEU.search(e.get('prompt') or '') and not co_ctx:
        them('can_ngu_lieu_khong_co', ma, 'nghi')
    if loai == 'match':
        if not lc:
            them('match_khong_lua_chon', ma, 'hong')
        elif len(lc) < len(items):
            them('match_lech_so_cap', ma, 'nghi', f'{len(items)} câu, {len(lc)} lựa chọn')
    if len(set(lc.values())) < len(lc):
        them('lua_chon_trung', ma, 'hong')
    for it in items:
        cid, q, a, sp = it['item_id'], (it.get('q') or '').strip(), it.get('a'), it.get('answer_spec') or {}
        mode = sp.get('mode')
        if not q:
            them('cau_khong_de', cid, 'hong')
        if a is None or str(a).strip() == '':
            them('cau_khong_dap_an', cid, 'hong')
            continue
        if mode == 'option_id':
            o = {x['id']: x['text'].strip() for x in it.get('options') or []}
            if len(o) < 2:
                them('mc_duoi_hai_lua_chon', cid, 'hong')
            if sp.get('correct_option_id') not in o:
                them('mc_dap_an_ngoai_lua_chon', cid, 'hong')
            if len(set(o.values())) < len(o):
                them('lua_chon_trung', cid, 'hong')
        elif mode == 'group_option_id' and sp.get('correct_option_id') not in lc:
            them('mc_dap_an_ngoai_lua_chon', cid, 'hong')
        elif mode == 'boolean_label' and sp.get('correct_label') not in ('richtig', 'falsch'):
            them('tf_nhan_la', cid, 'hong')
        if loai == 'gap':
            n = len(re.findall(r'_{2,}', q))
            if n == 0:
                them('gap_khong_cho_trong', cid, 'nghi')
            elif mode == 'exact_candidates_with_manual_fallback' and n > 1:
                them('gap_nhieu_cho_mot_dap_an', cid, 'nghi', f'{n} chỗ')
        if loai == 'order' and mode == 'manual_review':
            manh = re.sub(r'\([^()]*\)\s*$', '', q)
            if ' / ' not in manh:
                them('order_khong_co_manh', cid, 'nghi')
            elif not any(sorted(gon(manh.replace(' / ', ' ')).split()) == sorted(gon(m).split()) for m in sp.get('model_variants') or []):
                them('order_manh_khong_khop', cid, 'nghi')


def main() -> int:
    if len(sys.argv) not in (3, 4):
        print(__doc__)
        return 2
    raw, ra = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    if not (raw / 'chapters/K01.json').is_file() or not (raw / 'wortschatz/forms.jsonl').is_file():
        print('✘ Thư mục raw_v7 thiếu chapters/ hoặc wortschatz/.')
        return 2
    ra.mkdir(parents=True, exist_ok=True)
    ds: list[dict] = []

    def them(loai: str, ma: str, muc: str, ghi: str = '') -> None:
        ds.append({'loai': loai, 'ma': ma, 'cap': cap(ma) if ma[0] == 'K' else ma[:2], 'muc': muc, **({'ghi': ghi} if ghi else {})})

    tu = [f for f in jsonl(raw / 'wortschatz/forms.jsonl') if f['level'] in ('A1', 'A2')]
    nghia = {s['sense_id']: s for s in jsonl(raw / 'wortschatz/senses.jsonl')}
    tu_bai = collections.Counter(f['lesson_id'] for f in tu if f.get('lesson_id'))
    anh = {x['card_key'] for x in json.loads(pathlib.Path(sys.argv[3]).read_text(encoding='utf-8'))} if len(sys.argv) == 4 else set()

    # 1, 2: cấu trúc và bài tập
    bang = []
    chuong = {}
    for k in CHUONG:
        ch = chuong[k] = json.loads((raw / f'chapters/{k}.json').read_text(encoding='utf-8'))
        dem = collections.Counter()
        thay: dict[tuple, str] = {}
        for si, s in enumerate(ch['sections']):
            ma_phan = f'{k}.S{si:02d}'
            bai = re.match(r'(K\d{2}[A-Z])\b', s['title'])
            dem['phan'] += 1
            so_bo = sum(len(b['exercises']) for b in s['blocks'])
            if si > 0 and not s['blocks']:
                them('phan_khong_khoi', ma_phan, 'thieu')
            if si > 0 and so_bo == 0:
                them('phan_khong_bai_tap', ma_phan, 'thieu')
            if bai:
                dem['bai'] += 1
                if tu_bai[bai[1]] == 0:
                    them('bai_khong_tu_vung', ma_phan, 'thieu')
                for ten, mau in (('dialog', 'Dialog'), ('ngu_phap', 'Grammatik'), ('muc_tieu', 'Lernziele')):
                    if not any(mau in b['title'] for b in s['blocks']):
                        them('bai_thieu_' + ten, ma_phan, 'thieu')
            for b in s['blocks']:
                dem['khoi'] += 1
                if not any(x.strip() for x in b['lines']) and not b['exercises']:
                    them('khoi_rong', b['block_id'], 'hong')
                for e in b['exercises']:
                    dem['bo'] += 1
                    dem['cau'] += len(e['items'])
                    dem['tu_cham'] += e['type'] in TU_LAM
                    dem['co_tu_cham'] += e['type'] in TU_LAM or e['type'] == 'transform'
                    soat_bo(e, them)
                    for it in e['items']:
                        kh = (e['type'], gon(it.get('question_stem') or it.get('q') or ''), gon(str(it.get('a'))), gon(e['prompt']) if e['type'] in ('write', 'say') else '')
                        if kh[1] and kh in thay:
                            tu_kiem = s['title'].startswith('Selbsttest')
                            them('tu_kiem_lap_bai_tap' if tu_kiem else 'cau_trung', it['item_id'], 'nghi', 'trùng ' + thay[kh])
                        thay.setdefault(kh, it['item_id'])
        if not any(s['title'].startswith('Selbsttest') and any(b['exercises'] for b in s['blocks']) for s in ch['sections']):
            them('chuong_khong_tu_kiem', k, 'thieu')
        dem['tu'] = sum(n for b, n in tu_bai.items() if b.startswith(k))
        bang.append((k, dem))

    # 3: độ khó (gợi ý). Từ đã gặp = từ vựng, bài khoá, lời dặn cộng dồn tới hết chương; từ tiếng Anh trong nghĩa thì bỏ qua
    anh_ngu = {w.lower() for s in nghia.values() for x in [s.get('english') or '', *(v.get('en') or '' for v in s.get('examples') or [])] for w in TU_CHU.findall(x)}
    # chữ Đức thuần (từ và câu ví dụ tiếng Đức), để biết từ nào chỉ là tiếng Anh; bảng trong bài thì lẫn cả hai tiếng
    duc = {w.lower() for f in tu for w in TU_CHU.findall(f['display_de'] + ' ' + (f.get('plural_display') or ''))}
    duc |= {w.lower() for s in nghia.values() for x in s.get('examples') or [] for w in TU_CHU.findall(x['de'])}
    biet: set[str] = set()
    theo_chuong = collections.defaultdict(list)
    for f in tu:
        theo_chuong[f.get('chapter_id')].append(f)
    for f in theo_chuong[None]:
        if f['level'] == 'A1':
            for w in TU_CHU.findall(f['display_de']):
                biet |= goc(w)
    for k in CHUONG:
        if k == 'K13':
            for f in theo_chuong[None]:
                for w in TU_CHU.findall(f['display_de']):
                    biet |= goc(w)
        for f in theo_chuong[k]:
            for truong in ('display_de', 'plural_display', 'perfect_er_de', 'present_er_sie_es_de'):
                for w in TU_CHU.findall(f.get(truong) or ''):
                    biet |= goc(w)
            for c in f.get('combination_display_de') or []:
                for w in TU_CHU.findall(c):
                    biet |= goc(w)
        for s in chuong[k]['sections']:
            for b in s['blocks']:
                for w in TU_CHU.findall(' '.join(b['lines'])):
                    biet |= goc(w)
        for s in chuong[k]['sections']:
            for b in s['blocks']:
                for e in b['exercises']:
                    chung = ' '.join([e.get('context_markdown') or '', *(o['text'] for o in e.get('group_options') or [])])
                    for it in e['items']:
                        chu = it.get('question_stem') or it.get('q') or ''
                        dap = str(it.get('a')) if e['type'] not in ('mc', 'match', 'tf') and (it.get('answer_spec') or {}).get('mode') != 'group_option_id' else ''
                        la = sorted({w for w in TU_CHU.findall(chu + ' ' + dap) if len(w) >= 4 and not goc(w) & biet
                                     and w.lower() not in anh_ngu and not (w[0].isupper() and w in chung)})
                        if co_tieng_anh(it, duc, anh_ngu):
                            them('cau_co_tieng_anh', it['item_id'], 'dich')
                        if len(la) >= 2:
                            them('nhieu_tu_la', it['item_id'], 'nghi', ', '.join(la[:6]))
                        if cap(k) == 'A1' and any(len(TU_CHU.findall(c)) > 18 for c in re.split(r'[.!?\n]+', chu)):
                            them('cau_qua_dai_a1', it['item_id'], 'nghi')

    # 4: từ vựng
    so_tu = collections.defaultdict(collections.Counter)
    mat: dict[tuple, tuple] = {}
    for f in tu:
        c, L, ma = so_tu[f['level']], f['level'], f"{f['level']}:{f['form_id']}"
        s = nghia.get((f.get('sense_ids') or [''])[0]) or {}
        c['tu'] += 1
        danh_tu = f.get('pos') in ('noun', 'noun_or_nominalized', 'nominalized_adjective')
        if not (f.get('english') or '').strip():
            them('tu_thieu_nghia_anh', ma, 'thieu')
        if not s.get('examples'):
            them('tu_thieu_vi_du', ma, 'thieu')
        elif not (s['examples'][0].get('en') or '').strip():
            them('vi_du_thieu_tieng_anh', ma, 'thieu')
        c['co_ipa'] += bool(f.get('ipa'))
        c['danh_tu'] += danh_tu
        if danh_tu and not f.get('article') and s.get('plural_status') != 'plural_entry':
            them('danh_tu_thieu_mao_tu', ma, 'nghi', f['display_de'] if len(f['display_de']) <= 30 else '')
        kh = (L, gon(f['display_de']))
        if kh in mat:
            cu, nghia_cu = mat[kh]
            them('tu_trung_trong_cap', ma, 'nghi', f"trùng {cu}, {'cùng' if nghia_cu == f['english'] else 'khác'} nghĩa ghi")
        mat.setdefault(kh, (ma, f['english']))
        loai, a, b = f['form_id'].split('.')
        khoa = f"lw-{'x' if loai == 'vocab_extra' else 'v'}-{a}-{b}"
        c['co_anh'] += khoa in anh
        c['danh_tu_chua_anh'] += danh_tu and khoa not in anh

    dem_loai = collections.Counter((d['muc'], d['loai'], d['cap']) for d in ds)
    (ra / 'may.json').write_text('[\n' + ',\n'.join(json.dumps(d, ensure_ascii=False) for d in ds) + '\n]\n', encoding='utf-8')
    L = ['| Chương | Phần | Bài | Khối | Bộ | Câu | Bộ tự chấm (viết, nói) | Kể cả viết lại câu | Từ của bài |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |']
    for k, d in bang:
        L.append(f"| {k} ({cap(k)}) | {d['phan']} | {d['bai']} | {d['khoi']} | {d['bo']} | {d['cau']} | {d['tu_cham']} ({100 * d['tu_cham'] // max(1, d['bo'])}%) "
                 f"| {d['co_tu_cham']} ({100 * d['co_tu_cham'] // max(1, d['bo'])}%) | {d['tu']} |")
    L += ['', '| Mức | Loại | A1 | A2 |', '| --- | --- | --- | --- |']
    for muc, loai in sorted({(m, l) for m, l, _ in dem_loai}):
        L.append(f"| {muc} | `{loai}` | {dem_loai[(muc, loai, 'A1')]} | {dem_loai[(muc, loai, 'A2')]} |")
    L += ['', '| Từ vựng | A1 | A2 |', '| --- | --- | --- |']
    for ten, kh in (('Từ', 'tu'), ('Có IPA', 'co_ipa'), ('Danh từ', 'danh_tu'), ('Có ảnh (lô đã có)', 'co_anh'), ('Danh từ chưa có ảnh (kể cả trừu tượng)', 'danh_tu_chua_anh')):
        L.append(f"| {ten} | {so_tu['A1'][kh]} | {so_tu['A2'][kh]} |")
    (ra / 'may.md').write_text('\n'.join(L) + '\n', encoding='utf-8')
    print('\n'.join(L))
    return 0


if __name__ == '__main__':
    sys.exit(main())
