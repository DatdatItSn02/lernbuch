"""Kiểm mã Hỏi AI nằm trong gói tải riêng (mục tự kiểm 20 của G2), đọc manifest của Vite sau khi build.

Ba màn AI phải là gói tải sau (isDynamicEntry) và không bị gói chính nhập thẳng ở bất kỳ tầng nào (chuỗi "imports"):
người học không dùng AI thì không phải tải mã AI. Lời giải thích từ (components/ai/GiaiThichAi.tsx) nằm trong gói chính từ 26/12/2026: nó
là một phần của tab Nghĩa và ví dụ, hiện cho cả người không dùng AI.

Dùng: python3 tools/ci/kiem_goi.py [--manifest public/build/manifest.json]
Mã thoát: 0 đạt; 1 có màn sai, thiếu, hoặc manifest đọc không được.
"""
import argparse
import json
import sys
from pathlib import Path

GOI_CHINH = 'resources/js/app/main.tsx'
MAN_AI = [
    'resources/js/app/screens/ai/HoiAi.tsx',
    'resources/js/app/screens/ai/CuocTroChuyen.tsx',
    'resources/js/app/screens/ai/XemBaiHocAi.tsx',
]


def nhap_thang(manifest, goc):
    """Mọi khoá gói chính nhập thẳng (imports), đi hết các tầng; không tính dynamicImports."""
    da, cho = set(), [goc]
    while cho:
        k = cho.pop()
        for con in manifest.get(k, {}).get('imports', []):
            if con not in da:
                da.add(con)
                cho.append(con)
    return da


def kiem(manifest):
    """Danh sách lỗi (chuỗi); rỗng là đạt."""
    if GOI_CHINH not in manifest:
        return [f'{GOI_CHINH}: không có trong manifest']
    loi = []
    thang = nhap_thang(manifest, GOI_CHINH)
    for k in MAN_AI:
        muc = manifest.get(k)
        if muc is None:
            loi.append(f'{k}: không có trong manifest (không còn là gói tải sau?)')
        elif not muc.get('isDynamicEntry'):
            loi.append(f'{k}: không phải gói tải sau (thiếu isDynamicEntry)')
        elif k in thang:
            loi.append(f'{k}: bị gói chính nhập thẳng')
    return loi


def kb(build, manifest, khoa):
    tong = 0
    for k in khoa:
        f = manifest.get(k, {}).get('file')
        p = build / f if f else None
        if p and p.is_file():
            tong += p.stat().st_size
    return tong / 1024


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--manifest', default='public/build/manifest.json')
    a = ap.parse_args(argv)
    p = Path(a.manifest)
    try:
        manifest = json.loads(p.read_text(encoding='utf-8'))
        if not isinstance(manifest, dict):
            raise ValueError('gốc không phải object')
    except (OSError, ValueError) as e:
        print(f'✘ Không đọc được {p}: {e}')
        return 1
    loi = kiem(manifest)
    for d in loi:
        print(f'✘ {d}')
    if loi:
        return 1
    build = p.parent
    chinh = kb(build, manifest, [GOI_CHINH, *nhap_thang(manifest, GOI_CHINH)])
    ai = kb(build, manifest, [k for k in MAN_AI])
    print(f'Gói chính {chinh:.0f} KB, Hỏi AI {ai:.0f} KB (tải riêng: {len(MAN_AI)}/{len(MAN_AI)} màn)')
    return 0


if __name__ == '__main__':
    sys.exit(main())
