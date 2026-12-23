"""Gộp ba màn Hôm nay, Lộ trình, Chủ đề của bản mẫu đợt 27 thành một trang nhiều màn để thử trên điện thoại
(chạm, vuốt, phiếu trượt, chuyển màn). Kết quả là một thư mục tự chứa: index.html, chung.css, chung.js, icon.js, anh/.

    python3 design/mau/dot-27/dong_goi.py /tmp/dot-27/web

Phông nạp từ cdn.jsdelivr.net, đúng phiên bản trong node_modules. Thư mục kết quả không commit.
"""

import json
import re
import shutil
import sys
from pathlib import Path

GOC = Path(__file__).resolve().parent
MAN = ['hom-nay', 'lo-trinh', 'chu-de']
TIEN_TO = '../../../public/anh/bia/'
ANH = re.compile(re.escape(TIEN_TO) + r'([a-z0-9-]+\.jpg)')
PHONG = re.compile(r"@import url\('\.\./\.\./\.\./node_modules/(@fontsource/[a-z-]+)/(\d+)\.css'\);")
MO_TA = (
    'Bản thử giao diện Lernbuch, web học tiếng Đức, để chạm thử trên điện thoại. Có ba màn: Hôm nay, Lộ trình và Chủ đề; '
    'vuốt ngang dải ảnh để đổi chương, bấm nút trình độ để mở phiếu trượt từ dưới lên. Nền ngà, chữ xanh mực, nút màu mơ. '
    'Nội dung là chữ minh hoạ, không lưu gì.'
)


def main() -> int:
    ra = Path(sys.argv[1])
    (ra / 'anh').mkdir(parents=True, exist_ok=True)
    than, ma, anh = [], [], set()
    for ten in MAN:
        html = (GOC / f'{ten}.html').read_text(encoding='utf-8')
        trong = re.search(r'<main>(.*)</main>', html, re.S)
        if trong is None:
            print(f'{ten}.html không có <main>', file=sys.stderr)
            return 1
        than.append(f'<section data-man="{ten}" hidden>{trong.group(1)}</section>')
        ma += re.findall(r'<script>(.*?)</script>', html, re.S)
    gop = '\n'.join(than)
    for ten in MAN:
        gop = gop.replace(f'href="{ten}.html"', f'href="#{ten}"')
    anh.update(ANH.findall(gop))
    ma = [m.replace(TIEN_TO, 'anh/') for m in ma]
    # Ảnh ghép tên trong mã (bìa chương k01 … k10, cỡ 600 và 1200)
    anh.update(f'k{k:02d}-{co}.jpg' for k in range(1, 11) for co in (600, 1200))
    gop = gop.replace(TIEN_TO, 'anh/')
    for a in sorted(anh):
        shutil.copyfile(GOC.parents[2] / 'public/anh/bia' / a, ra / 'anh' / a)

    css = (GOC / 'chung.css').read_text(encoding='utf-8')
    # Phông: nạp từ cdn.jsdelivr.net đúng phiên bản đang cài trong node_modules (trang đăng lên không kèm file phông)
    the_phong = []
    for goi, dam in PHONG.findall(css):
        ban = json.loads((GOC.parents[2] / 'node_modules' / goi / 'package.json').read_text(encoding='utf-8'))['version']
        the_phong.append(f'<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/{goi}@{ban}/{dam}.css">')
    css = PHONG.sub('', css).lstrip()
    if not the_phong or 'node_modules' in css:
        print('Chưa đổi hết đường phông trong chung.css', file=sys.stderr)
        return 1
    (ra / 'chung.css').write_text(css, encoding='utf-8')
    for f in ('chung.js', 'icon.js'):
        shutil.copyfile(GOC / f, ra / f)
    ket = '\n'.join(f'<script>{m}</script>' for m in ma)
    (ra / 'index.html').write_text(
        f'''<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Lernbuch: bản thử chạm đợt 27</title>
<meta name="claude:search" content="{MO_TA}">
{chr(10).join(the_phong)}
<link rel="stylesheet" href="chung.css">
</head>
<body data-mot-trang data-mac-dinh="chu-de" data-chuoi="12">
<main>
{gop}
</main>
<script src="icon.js"></script>
<script src="chung.js"></script>
{ket}
</body>
</html>
''',
        encoding='utf-8',
    )
    print(ra, f'{len(MAN)} màn, {len(anh)} ảnh, {sum(f.stat().st_size for f in ra.rglob("*") if f.is_file()) / 1e6:.1f} MB')
    return 0


if __name__ == '__main__':
    sys.exit(main())
