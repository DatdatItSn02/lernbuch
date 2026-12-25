"""Đóng gói bản mẫu chế độ thi thành thư mục tự chứa để đăng cho người dùng bấm thử trên điện thoại.

    python3 design/mau/thi/tao_de.py && python3 design/mau/thi/dong_goi.py /tmp/thi-web

Phông nạp từ cdn.jsdelivr.net, đúng phiên bản trong node_modules. Ảnh bìa chép từ public/anh/bia vào thư mục anh/ đi kèm.
Thư mục kết quả không commit.
"""
import json
import re
import shutil
import sys
from pathlib import Path

GOC = Path(__file__).resolve().parent
ANH = ('lt-de', 'lt-nghe', 'lt-doc', 'lt-viet', 'lt-noi')
DUONG_ANH = "const DUONG_ANH = '../../../public/anh/bia/';"
PHONG = re.compile(r"@import url\('\.\./\.\./\.\./node_modules/(@fontsource/[a-z-]+)/(\d+)\.css'\);\n")


def main() -> int:
    ra = Path(sys.argv[1])
    ra.mkdir(parents=True, exist_ok=True)
    css = (GOC / 'thi.css').read_text(encoding='utf-8')
    the = []
    for goi, dam in PHONG.findall(css):
        ban = json.loads((GOC.parents[2] / 'node_modules' / goi / 'package.json').read_text(encoding='utf-8'))['version']
        the.append(f'<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/{goi}@{ban}/{dam}.css">')
    css = PHONG.sub('', css)
    if not the or 'node_modules' in css:
        print('Chưa đổi hết đường phông trong thi.css', file=sys.stderr)
        return 1
    (ra / 'thi.css').write_text(css, encoding='utf-8')
    html = (GOC / 'index.html').read_text(encoding='utf-8')
    html = html.replace('<link rel="stylesheet" href="thi.css">', '\n'.join(the) + '\n<link rel="stylesheet" href="thi.css">')
    (ra / 'index.html').write_text(html, encoding='utf-8')
    for f in ('de.js', 'icon.js'):
        shutil.copyfile(GOC / f, ra / f)
    js = (GOC / 'thi.js').read_text(encoding='utf-8')
    if js.count(DUONG_ANH) != 1:
        print('Không thấy dòng DUONG_ANH trong thi.js', file=sys.stderr)
        return 1
    (ra / 'thi.js').write_text(js.replace(DUONG_ANH, "const DUONG_ANH = 'anh/';"), encoding='utf-8')
    (ra / 'anh').mkdir(exist_ok=True)
    for t in ANH:
        shutil.copyfile(GOC.parents[2] / 'public' / 'anh' / 'bia' / f'{t}-600.jpg', ra / 'anh' / f'{t}-600.jpg')
    print('Đã ghi', ra, '·', len(the), 'tệp phông từ CDN ·', len(ANH), 'ảnh')
    return 0


sys.exit(main())
