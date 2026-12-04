"""Chấm báo cáo JSON của ZAP (cổng beta, docs/viec-cong-beta.md mục 1.4 d).

Đạt: 0 cảnh báo High; 0 cảnh báo Medium ngoài các dòng của .zap/rules.tsv. Low và Informational chỉ liệt kê.
Mỗi dòng của rules.tsv: <mã>\\t<IGNORE|INFO>\\t<lý do cụ thể>[\\t<đường>,<đường>]; mã là pluginid (vd 10038) hoặc
alertRef (vd 10055-6). Cột đường (không bắt buộc): luật chỉ áp khi mọi chỗ của cảnh báo nằm dưới một trong các đường đó.
Không in bằng chứng (evidence) hay tham số: chỉ tên cảnh báo, mã, số chỗ và tối đa 3 đường dẫn.

Dùng:
  python3 tools/cong-beta/cham_zap.py report_json.json --ten baseline [--luat .zap/rules.tsv] [--json ra.json]
"""
import argparse
import json
import sys
from urllib.parse import urlsplit

MUC = {'3': 'High', '2': 'Medium', '1': 'Low', '0': 'Informational'}


def doc_luat(noi_dung):
    """Trả {mã: (lý do, [đường] hoặc None)}. Dòng thiếu lý do hoặc hành động lạ thì báo lỗi: bỏ qua phải có lý do."""
    luat = {}
    for so, dong in enumerate(noi_dung.splitlines(), 1):
        if not dong.strip() or dong.lstrip().startswith('#'):
            continue
        phan = dong.split('\t')
        if len(phan) < 3 or not phan[2].strip():
            raise ValueError(f'rules.tsv dòng {so}: thiếu lý do')
        if phan[1].strip() not in ('IGNORE', 'INFO'):
            raise ValueError(f'rules.tsv dòng {so}: hành động phải là IGNORE hoặc INFO')
        duong = [d.strip() for d in phan[3].split(',') if d.strip()] if len(phan) > 3 and phan[3].strip() else None
        luat[phan[0].strip()] = (phan[2].strip(), duong)
    return luat


def cac_canh_bao(bao_cao):
    """Gộp cảnh báo của mọi site trong báo cáo: mỗi phần tử có ma, ref, ten, muc, so_cho, duong."""
    ra = []
    for site in bao_cao.get('site', []):
        for a in site.get('alerts', []):
            duong = sorted({urlsplit(i.get('uri', '')).path or '/' for i in a.get('instances', [])})
            ra.append({
                'ma': str(a.get('pluginid', '')),
                'ref': str(a.get('alertRef', a.get('pluginid', ''))),
                'ten': a.get('alert') or a.get('name') or '?',
                'muc': MUC.get(str(a.get('riskcode', '0')), 'Informational'),
                'so_cho': int(a.get('count') or len(a.get('instances', [])) or 1),
                'duong': duong[:3],
                'moi_duong': duong,
            })
    return ra


def cham(bao_cao, luat):
    canh_bao = cac_canh_bao(bao_cao)
    for c in canh_bao:
        c['ly_do'] = None
        for khoa in (c['ref'], c['ma']):
            if khoa in luat:
                ly_do, duong = luat[khoa]
                if duong is None or all(any(d == g or d.startswith(g.rstrip('/') + '/') for g in duong) for d in c['moi_duong']):
                    c['ly_do'] = ly_do
                    break
        del c['moi_duong']
    high = [c for c in canh_bao if c['muc'] == 'High']
    medium_chua = [c for c in canh_bao if c['muc'] == 'Medium' and not c['ly_do']]
    return {
        'dat': not high and not medium_chua,
        'high': high,
        'medium_chua_ly_do': medium_chua,
        'medium_co_ly_do': [c for c in canh_bao if c['muc'] == 'Medium' and c['ly_do']],
        'low': [c for c in canh_bao if c['muc'] == 'Low'],
        'info': [c for c in canh_bao if c['muc'] == 'Informational'],
    }


def in_ket_qua(ten, kq):
    dong = []
    for c in kq['high'] + kq['medium_chua_ly_do']:
        dong.append(f"✘ {c['muc']} {c['ref']} {c['ten']} ({c['so_cho']} chỗ: {', '.join(c['duong'])})")
    for c in kq['medium_co_ly_do']:
        dong.append(f"✔ Medium {c['ref']} {c['ten']}: đã có lý do ({c['ly_do']})")
    for nhom, ds in (('Low', kq['low']), ('Info', kq['info'])):
        if ds:
            dong.append(f"   {nhom}: " + '; '.join(f"{c['ref']} {c['ten']}" for c in ds))
    dong.append(f"KẾT QUẢ ZAP {ten}: {'đạt' if kq['dat'] else 'chưa đạt'} · {len(kq['high'])} High · "
                f"{len(kq['medium_chua_ly_do'])} Medium chưa có lý do · {len(kq['medium_co_ly_do'])} Medium có lý do · "
                f"{len(kq['low'])} Low · {len(kq['info'])} Info")
    return dong


def main(argv=None):
    p = argparse.ArgumentParser()
    p.add_argument('bao_cao')
    p.add_argument('--ten', default='zap')
    p.add_argument('--luat', default='.zap/rules.tsv')
    p.add_argument('--json')
    a = p.parse_args(argv)
    try:
        with open(a.luat, encoding='utf-8') as f:
            luat = doc_luat(f.read())
        with open(a.bao_cao, encoding='utf-8') as f:
            bao_cao = json.load(f)
    except (OSError, ValueError) as e:
        print(f'✘ không chấm được: {e}')
        return 1
    kq = cham(bao_cao, luat)
    print('\n'.join(in_ket_qua(a.ten, kq)))
    if a.json:
        with open(a.json, 'w', encoding='utf-8') as f:
            json.dump({'ten': a.ten, **kq}, f, ensure_ascii=False, indent=2)
    return 0 if kq['dat'] else 1


if __name__ == '__main__':
    sys.exit(main())
