"""Dựng phần 2 của docs/bao-cao-a1-a2.md từ doc.txt, kiểm mã và đoạn cũ có thật trong dữ liệu.

python3 -I tools/lernweb/soat/bao_cao.py <raw_v7> docs/bao-cao-a1-a2.md
"""
import collections
import json
import pathlib
import re
import sys

NHOM = [
    ('sai', 'Đáp án hoặc bài giảng sai'),
    ('thieu', 'Thiếu đáp án đúng khác'),
    ('lo', 'Đề hỏng, lộ đáp án hoặc lặp một đáp án'),
    ('dan', 'Lời dặn không khớp câu hỏi'),
    ('cap', 'Vượt cấp'),
    ('nhan', 'Nhân vật mâu thuẫn giữa các chương'),
    ('khac', 'Câu gượng hoặc cần xem lại'),
]
LOAI = {'an': 'ẩn', 'sua': 'sửa', 'chuyen': 'chuyển chỗ', 'luuy': 'giữ, lưu ý'}


def nhom(ly_do, de_xuat):
    l = ly_do.lower()
    if re.search(r'nhân vật|jana là|jana ở|các chương khác|kofi nói|hồ sơ|mọi chương', l):
        return 'nhan'
    if re.search(r'(đáp án|phát âm|giải thích|tiêu đề|ví dụ) sai|ghi sollen|thay cho der|cùng nghĩa với đề', l):
        return 'sai'
    if re.search(r'vượt cấp|chưa học|học ở a2|của b1|b1 \(', l):
        return 'cap'
    if re.search(r'hỏng|lộ|chép y|cùng một đáp án|sẵn|không phải câu hỏi|vô nghĩa|tối nghĩa', l):
        return 'lo'
    if 'a+=' in de_xuat or re.search(r'cũng đúng|cũng hợp|đều hợp|số nhiều|vẫn là câu đúng|vẫn là câu|đều đúng|hợp cả', l):
        return 'thieu'
    if 'lời dặn' in l:
        return 'dan'
    return 'khac'


def doc(raw, ten):
    muc, loi, chuong, ma, chu = [], [], {}, set(), {}
    for k in range(1, 25):
        t = (raw / 'chapters' / f'K{k:02}.json').read_text(encoding='utf-8')
        chuong[f'K{k:02}'] = json.loads(t)
        chu[f'K{k:02}'] = t.replace('*', '')
        ma |= set(re.findall(r'"(K\d\d\.[^"\s]+)"', t))
    goc = {'.'.join(m.split('.')[:i]) for m in ma for i in range(1, len(m.split('.')) + 1)}
    for dong in ten.read_text(encoding='utf-8').splitlines():
        if not dong.strip() or dong.startswith('#'):
            continue
        o = [x.strip() for x in dong.split(' | ')]
        o += [''] * (4 - len(o))
        m, loai, ly_do, de_xuat = o[0], o[1], o[2], ' | '.join(o[3:]).strip(' |')
        if m not in goc:
            loi.append(f'mã lạ {m}')
        if loai not in LOAI:
            loi.append(f'loại lạ {dong}')
        for cu in re.findall(r'(?:^|; )([^;=]+?) => ', de_xuat):
            cu = cu.split(': ')[-1].strip()
            if cu.replace('*', '') not in chu[m[:3]]:
                loi.append(f'không thấy đoạn cũ {m}: {cu}')
        muc.append((m, loai, ly_do, de_xuat, nhom(ly_do, de_xuat)))
    trung = [m for m, n in collections.Counter(x[0] for x in muc).items() if n > 1]
    return muc, loi, trung, chuong


if __name__ == '__main__':
    raw, bao = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
    muc, loi, trung, _ = doc(raw, pathlib.Path(__file__).with_name('doc.txt'))
    print('\n'.join(loi) or 'mã và đoạn cũ: đủ', '| trùng mã:', trung)
    dem = collections.Counter(x[4] for x in muc if x[1] in ('sua', 'an'))
    print(dem, collections.Counter(x[1] for x in muc))
    for x in muc:
        if '-v' in sys.argv:
            print(x[4], x[0], x[2][:70])
    if loi:
        sys.exit(1)
    dau = bao.read_text(encoding='utf-8')
    moc = '<!-- bang-chuong -->'
    if moc not in dau:
        sys.exit('báo cáo chưa có mốc bảng')
    ten = dict(NHOM)
    ra = []
    for k in range(1, 25):
        c = f'K{k:02}'
        ds = sorted((x for x in muc if x[0].startswith(c)), key=lambda x: x[0])
        ra.append(f'\n#### {c} ({len(ds)} mục)\n\n| Mã | Loại | Nhóm | Lý do | Đề xuất |\n|---|---|---|---|---|')
        for m, loai, ly, de, n in ds:
            de = de.replace('|', '/')
            ra.append(f'| `{m}` | {LOAI[loai]} | {ten[n]} | {ly} | {de} |')
    bao.write_text(dau.split(moc)[0] + moc + '\n' + '\n'.join(ra) + '\n', encoding='utf-8')
