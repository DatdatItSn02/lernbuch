"""Phần dùng chung của tự kiểm G3 và G5 (cổng beta, cổng G5): chấm theo cả file test và theo kết quả các phép đo.

Bằng chứng dạng file: ('tep', <đường dẫn file test>) — mọi dòng của file đó trong ket-qua.tsv (Pest, Vitest, Playwright)
phải đạt và có ít nhất một dòng. Bằng chứng dạng tên: ('pest', <tên test>) như công cụ G2.

Phép đo trên web thật: <ci>/cong-beta/<việc>/ket-qua.json và latest-cong-beta-cong-beta-<việc>.txt. Mỗi phép đo có
mốc thời gian; truyền tu_ngay để bỏ số đo cũ hơn (G5 chỉ tính số đo từ ngày soạn cổng G5).
"""
import json
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import tu_kiem as g0  # noqa: E402
import tu_kiem_g1 as g1  # noqa: E402

DAT, MOT_PHAN, CHUA_DAT, CHUA_CHAY = g0.DAT, g0.MOT_PHAN, g0.CHUA_DAT, g0.CHUA_CHAY
TEN_TT = {DAT: 'đạt', MOT_PHAN: 'đạt một phần', CHUA_DAT: 'CHƯA ĐẠT', CHUA_CHAY: 'chưa chạy'}
# Năm job của nightly đang dùng (php-mysql-2 là tên cũ, bỏ)
NIGHTLY = ['nightly-php-mariadb-0', 'nightly-php-mariadb-1', 'nightly-php-mariadb-2', 'nightly-php-mysql-3', 'nightly-php-mysql-4']


def bang_chung_tep(kq, file):
    """(kết quả 'dat' | 'hong' | 'thieu', câu) của cả một file test, mọi bộ."""
    dong = [d for d in kq.dong if d[3].endswith(file)]
    hong = [d for d in dong if d[0] == 'hong']
    if hong:
        return 'hong', f'{file}: hỏng {len(hong)}/{len(dong)} test ({hong[0][4][:80]})'
    if dong:
        return 'dat', f'{file}: đạt {len(dong)} test'
    return 'thieu', f'{file}: chưa có kết quả'


def bang_chung(kq, spec):
    if spec[0] == 'tep':
        return bang_chung_tep(kq, spec[1])
    return g1.bang_chung(kq, *spec)


def muc_bang_chung(so, ten, dat_khi, kq, specs, them=(), ghi_chu=''):
    """Mục chấm bằng các bằng chứng test, cộng các bằng chứng khác them = [(kết quả, câu)]."""
    ds = [bang_chung(kq, s) for s in specs] + list(them)
    return g1.item(so, ten, dat_khi, g1.gop(ds), [m for _, m in ds], ghi_chu)


def lay_luc(v):
    """Mốc thời gian (UTC) từ số Unix hay chuỗi ISO; None khi không đọc được."""
    if isinstance(v, (int, float)):
        return datetime.fromtimestamp(v, timezone.utc)
    if isinstance(v, str):
        try:
            d = datetime.fromisoformat(v.replace('Z', '+00:00'))
            return d if d.tzinfo else d.replace(tzinfo=timezone.utc)
        except ValueError:
            return None
    return None


def gio_commit(ci, p):
    """Giờ commit cuối của file trong bản sao ci-results (chuỗi ISO), None khi không phải kho git."""
    try:
        r = subprocess.run(['git', '-C', str(ci), 'log', '-1', '--format=%cI', '--', str(Path(p).relative_to(ci))],
                           capture_output=True, text=True, timeout=20)
    except (OSError, ValueError, subprocess.SubprocessError):
        return None
    return r.stdout.strip() or None


class PhepDo:
    """Một phép đo của cong-beta.yml: JSON kết quả (nếu có) và log trên ci-results."""

    def __init__(self, ci, viec):
        self.viec = viec
        p = Path(ci) / 'cong-beta' / viec / 'ket-qua.json'
        try:
            self.data = json.loads(p.read_text(encoding='utf-8')) if p.is_file() else None
        except json.JSONDecodeError:
            self.data = None
        lp = Path(ci) / f'latest-cong-beta-cong-beta-{viec}.txt'
        self.log = g0.Log(lp.name, lp.read_text(encoding='utf-8', errors='replace')) if lp.is_file() else None
        self.luc = lay_luc(self.data.get('luc')) if isinstance(self.data, dict) else None
        if self.luc is None and self.log:
            self.luc = lay_luc(self.log_luc())
        if self.luc is None and (self.data is not None or self.log):
            # Log không ghi giờ (ZAP): lấy giờ của commit ghi file lên ci-results
            self.luc = lay_luc(gio_commit(ci, lp if self.log else p))

    def log_luc(self):
        m = re.search(r'^Lúc: (\S+)', self.log.text, re.M) if self.log else None
        return m.group(1) if m else None

    def co(self, tu_ngay=None):
        """Có kết quả, và mới hơn tu_ngay nếu có mốc."""
        if self.data is None and self.log is None:
            return False
        if tu_ngay and self.luc and self.luc < tu_ngay:
            return False
        if tu_ngay and self.luc is None:
            return False
        return True

    def ngay(self):
        return self.luc.strftime('%d/%m/%Y') if self.luc else 'không rõ ngày'

    def ket_qua(self):
        """Các dòng KẾT QUẢ của log."""
        return [d for d in (self.log.text.splitlines() if self.log else []) if d.startswith('KẾT QUẢ')]


def do_lighthouse(pd, nguong_thieu=3):
    """(kết quả, câu): mọi trang đạt; trang thiếu nội dung trên web thật không tính là hỏng (từ nguong_thieu trang thì đạt một phần)."""
    trang = pd.data.get('trang', []) if isinstance(pd.data, dict) else []
    if not trang:
        return 'thieu', f'Lighthouse: chưa có số đo ({pd.ngay()})'
    dat = [t for t in trang if t.get('dat')]
    thieu = [t for t in trang if t.get('bo_qua')]
    hong = [t for t in trang if not t.get('dat') and not t.get('bo_qua')]
    p = min((t['P'] for t in dat if isinstance(t.get('P'), (int, float))), default=None)
    cau = f'Lighthouse ({pd.ngay()}): {len(dat)}/{len(trang) - len(thieu)} trang đạt' + (f', Performance thấp nhất {p}' if p is not None else '')
    if thieu:
        cau += f'; {len(thieu)} trang chưa có nội dung trên web thật'
    if hong:
        return 'hong', cau + '; chưa đạt: ' + ', '.join(f'{t["trang"]} ({"; ".join(t.get("ly", []))})' for t in hong)
    return ('thieu' if len(thieu) >= nguong_thieu else 'dat'), cau


def do_tai(pd):
    bac = pd.data.get('bac', []) if isinstance(pd.data, dict) else []
    if not bac:
        return 'thieu', 'đo tải: chưa có số đo'
    ok = all(b.get('dat') for b in bac[:2])
    p95 = []
    for b in bac[:2]:
        nhom = b.get('nhom', {})
        p95.append(f'{b["ten"]}: trang p95 {nhom.get("trang", {}).get("p95", "?")} ms, API đọc p95 {nhom.get("api-doc", {}).get("p95", "?")} ms')
    return ('dat' if ok else 'hong'), f'đo tải ({pd.ngay()}): bậc 1 và 2 {"đạt" if ok else "chưa đạt"}; ' + '; '.join(p95)


def do_dong_ket_qua(pd, mau_dat):
    """Phép đo chấm bằng dòng KẾT QUẢ của log (zap, kiểm từ ngoài)."""
    dong = pd.ket_qua()
    if not dong:
        return 'thieu', f'{pd.viec}: chưa có kết quả'
    cuoi = dong[-1]
    return ('dat' if re.search(mau_dat, cuoi) else 'hong'), f'{cuoi.removeprefix("KẾT QUẢ ").strip()} ({pd.ngay()}, {pd.log.ref()})'


def do_kiem_ngoai(pd):
    muc = pd.data.get('muc', []) if isinstance(pd.data, dict) else []
    if not muc:
        return 'thieu', 'kiểm từ ngoài: chưa có số đo', []
    hong = [m['ten'] for m in muc if not m.get('dat')]
    return ('dat' if not hong else 'hong'), f'kiểm từ ngoài ({pd.ngay()}): {len(muc) - len(hong)}/{len(muc)} đạt', hong


def do_khoi_phuc(pd):
    d = pd.data if isinstance(pd.data, dict) else None
    if not d:
        return 'thieu', 'khôi phục: chưa chạy'
    giay = d.get('giay', {})
    return ('dat' if d.get('dat') else 'hong'), (f'khôi phục ({pd.ngay()}): {"đạt" if d.get("dat") else "chưa đạt"}, file {d.get("co_file_byte", 0) / 1e6:.1f} MB, '
                                                f'tổng {giay.get("tong", "?")} giây từ lúc sao lưu tới lúc web chạy lại')


def nightly_windows(logs, tu_ngay=None):
    """[(kết quả, câu)]: năm job nightly và job windows có kết quả và đạt."""
    ra = []
    for ten in NIGHTLY:
        lg = logs.get(ten)
        if not lg:
            ra.append(('thieu', f'{ten}: chưa có kết quả'))
            continue
        ra.append(('dat' if lg.status == 'success' else 'hong', f'{ten}: {"đạt" if lg.status == "success" else "hỏng"} ({lg.ref()})'
                   + ('' if lg.status == 'success' else ': ' + ', '.join(s for s, ok in lg.steps.items() if not ok))))
    w = logs.get('windows-setup')
    if w:
        ra.append(('dat' if w.status == 'success' else 'hong', f'windows: {"đạt" if w.status == "success" else "hỏng"} ({w.ref()})'))
    else:
        ra.append(('thieu', 'windows: chưa có kết quả'))
    return ra


def ghi_ket_qua(ten, items, kq, logs, out, them=None):
    tally = {s: sum(1 for i in items if i['trang_thai'] == s) for s in (DAT, MOT_PHAN, CHUA_DAT, CHUA_CHAY)}
    result = {
        'ten': ten,
        'luc': datetime.now(timezone.utc).isoformat(timespec='seconds'),
        'tong': tally,
        'nguon_ket_qua_test': kq.nguon,
        'migration_moi': g1.dieu_kien_chung(logs),
        **(them or {}),
        'muc': items,
    }
    if out:
        Path(out).write_text(json.dumps(result, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    for i in items:
        print(f'{i["so"]:>2}. {i["ten"]}: {TEN_TT[i["trang_thai"]]}')
    print(f'Tổng: {tally[DAT]} đạt, {tally[MOT_PHAN]} đạt một phần, {tally[CHUA_DAT]} chưa đạt, {tally[CHUA_CHAY]} chưa chạy')
    return 1 if tally[CHUA_DAT] else 0


def tim_tep(goc, specs):
    """Đường dẫn các file test được dẫn ra mà không có trong repo (test của công cụ dùng)."""
    return [s[1] for s in specs if s[0] == 'tep' and not (Path(goc) / s[1]).is_file()]


def tim_ten(goc, ten):
    """Tên test Pest có trong mã test không (it('…') hay test('…'))."""
    for p in Path(goc, 'tests').rglob('*.php'):
        if f"'{ten}'" in p.read_text(encoding='utf-8') or f'"{ten}"' in p.read_text(encoding='utf-8'):
            return True
    return False
