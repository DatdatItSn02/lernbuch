"""Tách câu cho phụ đề bị cắt ngang (bản mẫu để chuyển sang PHP: App\\Support\\Nghe\\TachCau).

Vào: danh sách mảnh {start_ms, end_ms|None, text} theo thứ tự thời gian (SRT/VTT, YouTube dán tay,
Supadata: start_ms = offset, end_ms = offset + duration). Ra: danh sách câu {start_ms, end_ms, text}.
Chỉ dùng số nguyên (chia lấy phần nguyên) và độ dài tính theo ký tự Unicode để bản PHP cho kết quả y hệt
(PHP: intdiv, mb_strlen, mb_strtolower). Mô tả: docs/tach-cau-phu-de.md. Test: python3 -m unittest tools/nghe/test_tach_cau.py
"""
import re

NGHI_MS = 1200        # khoang lang: ngat cau khi phu de khong co dau cau
MS_MOI_KY_TU = 200    # mot ky tu noi lau nhat chung nay; phan con lai cua manh la khoang lang
DAI_TOI_DA = 180      # cau dai hon thi tach (co dau cau)
DAI_KHONG_DAU = 100   # nhu tren khi phu de khong co dau cau
MS_TOI_DA = 15000
NGAN_KY_TU = 12       # manh ngan hon va
NGAN_MS = 1000        # ... hoac nhanh hon thi gop vao cau ben canh
DEM_CUOI_MS = 600     # cau duoc keo dai toi da chung nay sau tu cuoi
TI_LE_DAU = 60        # duoi 1 dau ket cau / 60 tu thi coi la khong co dau cau

KET = r'[.!?…]+'
DONG = r'["\'“”’»«)\]]*'
VIET_TAT = {'z', 'b', 'z.b', 'usw', 'bzw', 'vgl', 'nr', 'ca', 'd.h', 'd', 'h', 's', 'hr', 'fr', 'u.a', 'u', 'a',
            'etc', 'dr', 'prof', 'sog', 'mr', 'mrs', 'ms', 'vs', 'e.g', 'i.e', 'st', 'inkl', 'ggf', 'evtl', 'str', 'tel'}
LIEN_TU = {'and', 'but', 'or', 'so', 'because', 'that', 'which', 'when', 'if',
           'und', 'aber', 'oder', 'denn', 'weil', 'dass', 'wenn', 'als', 'ob', 'sondern', 'damit', 'obwohl'}


def sach(chu):
    """Giong LoiThoai::sach nhung giu dau >> (doi nguoi noi) de dung lam moc ngat."""
    chu = re.sub(r'<[^>]*>', '', chu)
    chu = re.sub(r'\[[^\]]*\]|♪+', ' ', chu)
    chu = re.sub(r'\s+', ' ', chu)
    return re.sub(r'\s+([,.!?;:…])', r'\1', chu).strip()


def thanh_tu(manh):
    """Moi tu: [chu, bat_dau, ket_thuc, doi_nguoi_noi]. Gio cua tu chia theo so ky tu trong manh."""
    tu = []
    truoc = 0
    for i, m in enumerate(manh):
        dau = truoc = max(int(m['start_ms']), truoc)   # mốc lùi: kẹp về mốc trước
        sau = max(int(manh[i + 1]['start_ms']), dau) if i + 1 < len(manh) else None
        het = m.get('end_ms')
        het = int(het) if het is not None else (sau if sau is not None else dau + 4000)
        if sau is not None and sau > dau:
            het = min(het, sau)                      # manh chong len nhau (phu de cuon)
        het = max(het, dau + 1)
        cac = [x for x in sach(m['text']).split(' ') if x]
        chu = []
        doi = False
        for k, x in enumerate(cac):
            if x.startswith('>>'):
                doi, x = True, x.lstrip('>')
            elif x in ('-', '–', '—') and (k == 0 or re.search(KET + DONG + '$', cac[k - 1])):
                doi, x = True, ''
            if x:
                chu.append([x, doi])
                doi = False
        tong = sum(len(x) + 1 for x, _ in chu)
        if tong == 0:
            continue
        noi = min(het - dau, tong * MS_MOI_KY_TU)   # noi xong som thi phan sau la khoang lang
        da = 0
        for x, d in chu:
            a = dau + noi * da // tong
            da += len(x) + 1
            tu.append([x, a, dau + noi * da // tong, d])
    return tu


def het_cau(chu, sau, ngon_ngu):
    m = re.search('(' + KET + ')' + DONG + '$', chu)
    if not m:
        return False
    if m.group(1) != '.':
        return True
    than = re.sub(DONG + '$', '', chu)[:-1].lstrip('("\'„“«').lower()
    if than in VIET_TAT:
        return False
    if ngon_ngu == 'de' and re.fullmatch(r'\d{1,2}', than) and sau:     # "am 3. Mai", "im 19. Jahrhundert"
        return False
    if sau and sau[:1].islower():                                        # "ca. drei", "usw. und"
        return False
    return True


def co_dau_cau(tu):
    return sum(1 for x in tu if re.search(KET + DONG + '$', x[0])) * TI_LE_DAU >= len(tu)


def dai(c):
    return sum(len(x[0]) + 1 for x in c) - 1


def chia_dai(c, dai_max):
    """Cau qua dai: tach gan giua nhat, uu tien sau dau phay, truoc lien tu, cho co khoang lang."""
    if (dai(c) <= dai_max and c[-1][2] - c[0][1] <= MS_TOI_DA) or len(c) < 6:
        return [c]
    giua = dai(c) // 2
    tot = None
    d = 0
    for i in range(len(c) - 1):
        d += len(c[i][0]) + 1
        if i < 2 or i > len(c) - 4:
            continue
        diem = abs(d - giua)
        if re.search(r'[,;:—–]$', c[i][0]):
            diem -= 60
        elif c[i + 1][1] - c[i][2] >= 300:
            diem -= 40
        elif c[i + 1][0].lower() in LIEN_TU:
            diem -= 30
        if tot is None or diem < tot[0]:
            tot = (diem, i + 1)
    return chia_dai(c[:tot[1]], dai_max) + chia_dai(c[tot[1]:], dai_max)


def gop_ngan(cau, dai_max):
    """Manh qua ngan ("Yeah.", "right?", "Oh,") gop vao cau ben canh: uu tien cau dang do, roi cau cung nguoi noi."""
    def ngan(c):
        return dai(c) < NGAN_KY_TU or c[-1][2] - c[0][1] < NGAN_MS

    def do_dang(c):
        return not re.search(KET + DONG + '$', c[-1][0])

    def gan(a, b):
        return b[0][1] - a[-1][2] < NGHI_MS and dai(a) + dai(b) + 1 <= dai_max

    ra = []
    for i in range(len(cau)):
        c = cau[i]
        sau = cau[i + 1] if i + 1 < len(cau) else None
        lui = bool(ra) and gan(ra[-1], c)
        toi = sau is not None and gan(c, sau)
        if not ngan(c) or not (lui or toi):
            ra.append(c)
        elif lui and do_dang(ra[-1]):                 # "..., right?"
            ra[-1] = ra[-1] + c
        elif toi and (do_dang(c) or not sau[0][3]):   # "Oh, what's wrong?" / "Yes. I think so."
            cau[i + 1] = c + sau
        elif lui:                                     # "... for you. Yeah."
            ra[-1] = ra[-1] + c
        else:
            cau[i + 1] = c + sau
    return ra


def tach_cau(manh, ngon_ngu=''):
    tu = thanh_tu(manh)
    if not tu:
        return []
    co_dau = co_dau_cau(tu)
    dai_max = DAI_TOI_DA if co_dau else DAI_KHONG_DAU
    cau, hien = [], []
    for i, x in enumerate(tu):
        if hien and (x[3] or x[1] - hien[-1][2] >= (NGHI_MS * 3 if co_dau else NGHI_MS)):
            cau.append(hien)
            hien = []
        hien.append(x)
        if co_dau and het_cau(x[0], tu[i + 1][0] if i + 1 < len(tu) else '', ngon_ngu):
            cau.append(hien)
            hien = []
    if hien:
        cau.append(hien)
    cau = gop_ngan([p for c in cau for p in chia_dai(c, dai_max)], dai_max)
    ra = []
    for i, c in enumerate(cau):
        het = c[-1][2] + DEM_CUOI_MS
        if i + 1 < len(cau):
            het = min(het, cau[i + 1][0][1])
        ra.append({'start_ms': c[0][1], 'end_ms': max(het, c[0][1]), 'text': ' '.join(x[0] for x in c)})
    return ra
