"""Tự kiểm thử G3 (cổng beta): chấm 22 mục của docs/viec-cong-beta.md 1.11 từ bằng chứng có thật, ghi docs/tu-kiem-g3.json.

Bằng chứng (bản sao nhánh ci-results ở --ci):
  ket-qua/php/ket-qua.tsv, ket-qua/web/ket-qua.tsv  từng test, chấm theo cả file test của từng tuần
  cong-beta/<việc>/ket-qua.json, latest-cong-beta-*   bốn phép đo trên web thật (cong-beta.yml)
  runs/*-dien-tap-dien-tap.txt                        các lần diễn tập trên bản sao dữ liệu thật
  latest-nightly-*, latest-windows-setup.txt          5 loại database, máy Windows
  runs/*-ci-deploy.txt                                dung lượng trên máy chủ
và --tay (docs/tu-kiem-g3-tay.json): Impeccable, dự báo dung lượng, lần chạy giam-sat đầu tiên.

Dùng:
  git clone --depth 1 -b ci-results <repo> /tmp/ci-results
  python3 tools/tu-kiem/tu_kiem_g3.py --ci /tmp/ci-results --tay docs/tu-kiem-g3-tay.json --out docs/tu-kiem-g3.json

Mã thoát 1 nếu có mục chua_dat, 2 nếu file --tay hỏng.
"""
import argparse
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import tu_kiem as g0  # noqa: E402
import tu_kiem_cong as c  # noqa: E402
import tu_kiem_g1 as g1  # noqa: E402

F, E, A, J = 'tests/Feature/', 'tests/e2e/', 'resources/js/app/', 'tests/js/'


def t(*ds):
    return [('tep', d) for d in ds]


# Mục chấm bằng file test của tuần (mục 3 của docs/viec-g3-tuan-N.md)
KIEM_TEP = {
    1: ('nền dữ liệu gói 29/11, ngữ pháp sắp lại (tuần 1)', 'mọi test của tuần 1 đạt',
        t(F + 'NguPhapSapXepTest.php', F + 'LuyenTapApiTest.php', F + 'BaiTapPhienNganTest.php', F + 'DienGoiLenhTest.php',
          F + 'KiemTraChatLuongTest.php', A + 'screens/luyenTap/LuyenTap.test.tsx', E + 'luyen-tap.spec.ts')),
    2: ('giao diện mặc định tiếng Anh, không chữ Việt viết cứng (tuần 2)', 'mọi test của tuần 2 đạt; bộ dò chữ viết thẳng đạt',
        t(F + 'NgonNguTest.php', F + 'BanDichMayChuTest.php', F + 'DangNhapWebsiteTest.php', F + 'XemThuTest.php', F + 'TroGiupTest.php',
          A + 'i18n/i18n.test.ts', J + 'chuVietThang.test.ts', E + 'tieng-anh.spec.ts', E + 'che-do.spec.ts')),
    3: ('bản dịch máy luôn có nhãn tới khi duyệt (tuần 3)', 'mọi test của tuần 3 đạt',
        t(F + 'DichMayTest.php', F + 'DichMayLenhTest.php', F + 'BanDichApiTest.php', F + 'BanDichQuanTriTest.php', F + 'KhoBanDichTest.php',
          F + 'NguonDichTest.php', A + 'screens/luyenTap/TiengAnh.test.tsx')),
    4: ('FSRS: không mất thẻ, thẻ đến hạn vẫn đến hạn, lịch sử giữ nguyên (tuần 4)', 'mọi test của tuần 4 đạt',
        t('tests/Unit/FsrsTest.php', F + 'LichFsrsTest.php', F + 'ChuyenFsrsLenhTest.php', F + 'HocApiTest.php', F + 'HocOfflineTest.php',
          F + 'CheDoHocTest.php', A + 'lib/fsrs.test.ts', A + 'lib/srs.test.ts', E + 'hoc.spec.ts')),
    5: ('Hôm nay, Cài đặt, sổ tay câu sai, tạm ngưng (tuần 5)', 'mọi test và spec của tuần 5 đạt',
        t(F + 'HomNayBoSungTest.php', F + 'CaiDatBoSungTest.php', F + 'CauSaiTest.php', F + 'TamNgungTest.php', F + 'SoTayApiTest.php',
          A + 'screens/HomNay.test.tsx', A + 'screens/caiDat/CaiDat.test.tsx', A + 'screens/SoTay.test.tsx', E + 'tuan5.spec.ts')),
    6: ('thẻ từ và tra từ mở rộng (tuần 6)', 'mọi test và spec của tuần 6 đạt',
        t(F + 'TheMoRongTest.php', F + 'TraTuApiTest.php', F + 'NoiDungApiTest.php', A + 'components/Article.test.tsx',
          A + 'screens/TheTu.test.tsx', A + 'screens/TraTu.test.tsx', E + 'tuan6.spec.ts')),
    7: ('mục tiêu ngày, chuỗi, huy hiệu, nhắc học (tuần 7)', 'mọi test và spec của tuần 7 đạt',
        t(F + 'ChuoiTest.php', F + 'HuyHieuTest.php', F + 'CaiDatHocTest.php', F + 'NhacHocApiTest.php', F + 'NhacHocLenhTest.php',
          F + 'PushTest.php', A + 'lib/nhacHoc.test.ts', A + 'screens/Tuan7.test.tsx', J + 'swPush.test.ts', E + 'tuan7.spec.ts')),
    8: ('Google, tải dữ liệu, xoá tài khoản, điều khoản (tuần 8)', 'mọi test và spec của tuần 8 đạt',
        t(F + 'GoogleDangNhapTest.php', F + 'XuatDuLieuTest.php', F + 'XoaTaiKhoanTest.php', F + 'PhapLyTest.php',
          A + 'lib/taiKhoanDuLieu.test.ts', A + 'screens/Tuan8.test.tsx', E + 'tuan8.spec.ts')),
    9: ('cổng duyệt, sổ giấy phép, đo việc học (tuần 8)', 'mọi test đạt', t(F + 'QuanTriNoiDungTest.php', F + 'DoViecHocTest.php')),
    10: ('học khi mất mạng đầy đủ (tuần 9)', 'mọi test và spec của tuần 9 đạt',
         t(F + 'BaiTapTaiTest.php', A + 'lib/offline.test.ts', A + 'lib/taiVe.test.ts', A + 'lib/ghiSau.test.ts', J + 'swTai.test.ts',
           A + 'screens/Tuan9.test.tsx', E + 'tuan9.spec.ts')),
    11: ('Sổ lỗi (tuần 9)', 'mọi test đạt', t(F + 'SoLoiTest.php', F + 'SoLoiQuanTriTest.php', A + 'lib/baoLoiMay.test.ts', A + 'components/RanhGioiLoi.test.tsx')),
}

# Mục 15, 21, 22: test của chính cổng beta
TEP_BAO_MAT = t(F + 'DauBaoMatTest.php', E + 'bao-mat.spec.ts')
TEP_RA_SOAT = t(F + 'RouteBaoVeTest.php', F + 'DuLieuNguoiKhacTest.php', F + 'SoLoiTest.php')
TEP_SAN_SANG = t(F + 'TranDangKyTest.php', F + 'SaoLuuLenhTest.php', F + 'NhipTest.php', F + 'TrangChuTest.php', F + 'DonKhachTest.php',
                 E + 'trang-chu.spec.ts')
BUOC_AUDIT = ['composer audit (lỗ hổng đã biết của gói PHP)', 'npm audit (lỗ hổng mức cao của gói chạy trên trình duyệt)']


def tat_ca_spec():
    for so, (_, _, specs) in KIEM_TEP.items():
        for s in specs:
            yield so, s
    for so, ds in ((15, TEP_BAO_MAT), (21, TEP_RA_SOAT), (22, TEP_SAN_SANG)):
        for s in ds:
            yield so, s


def dien_tap(ci):
    """[(kết quả, câu)]: mỗi nhánh có migration của G3 đã diễn tập đạt trên bản sao dữ liệu thật."""
    ra = {}
    for p in sorted(Path(ci).glob('runs/*-dien-tap-dien-tap.txt'), key=lambda p: int(p.name.split('-')[0])):
        lg = g0.Log(p.name, p.read_text(encoding='utf-8', errors='replace'))
        nhanh = re.search(r'ref: (\S+)', lg.text)
        ok = lg.status == 'success' and any(s.startswith('Diễn tập đạt') and v for s, v in lg.steps.items())
        ra[nhanh.group(1) if nhanh else p.name] = ok
    return ra


def muc_dien_tap(ci, nhanh_can=('work/g3-tuan5', 'work/g3-tuan7', 'work/g3-tuan8', 'work/g3-tuan9'), so=12,
                 ten='tiến độ, sổ tay, lịch sử ôn không đổi qua mọi migration của G3'):
    ra = dien_tap(ci)
    them = []
    for n in nhanh_can:
        if n not in ra:
            them.append(('thieu', f'diễn tập {n}: chưa có log'))
        else:
            them.append(('dat' if ra[n] else 'hong', f'diễn tập {n}: {"đạt" if ra[n] else "hỏng"}'))
    ghi = 'Tuần 1 đến 4 diễn tập trước khi lưu log lên ci-results (log diễn tập bắt đầu từ tuần 5).' if so == 12 else ''
    return g1.item(so, ten, 'mọi lần diễn tập trên bản sao dữ liệu thật đạt', g1.gop(them), [m for _, m in them], ghi)


def muc_tro_nang(kq, tay, so=17):
    wcag = sorted({tt for _, _, tt in kq.tim('playwright') if 'WCAG' in tt})
    ds = [g1.bang_chung(kq, 'pw', tt) for tt in wcag]
    ev = [f'{sum(1 for k, _ in ds if k == "dat")}/{len(ds)} test Playwright có axe WCAG 2.2 AA đạt'] + [m for k, m in ds if k != 'dat']
    them = ['dat' if ds else 'thieu']
    e = tay.get(so)
    if e and 'loi_impeccable' in e:
        ev.append(f'bộ dò Impeccable: {e["loi_impeccable"]} lỗi chính, {e.get("luu_y_impeccable", 0)} lưu ý trên {e.get("so_trang", "?")} trang ({g0.tay_ref(e)})')
        them.append('dat' if e['loi_impeccable'] == 0 else 'hong')
    else:
        them.append('thieu')
    return g1.item(so, 'trợ năng và giao diện', 'axe WCAG 2.2 AA đạt ở hai nền, hai cỡ; Impeccable 0 lỗi chính', g1.gop(ds, them), ev)


def muc_dung_luong(ci, tay, so=19):
    logs = g1.doc_log_may_chu(ci)
    nha = next((l for l in reversed(logs) if l.nha_mb is not None), None)
    db = next((l for l in reversed(logs) if l.db_mb is not None), None)
    them = []
    if nha and db:
        dung = nha.nha_mb + db.db_mb
        them.append(('dat' if dung / g1.GB < 0.8 else 'hong', f'hiện tại: thư mục nhà {nha.nha_mb:.0f} MB, database {db.db_mb:.1f} MB, tổng {dung / g1.GB:.0%} của 1 GB ({nha.name}, run {nha.run})'))
    else:
        them.append(('thieu', 'hiện tại: chưa có log deploy ghi dung lượng'))
    e = tay.get(so)
    if e and 'du_bao_90_ngay_mb' in e:
        mb = float(e['du_bao_90_ngay_mb'])
        them.append(('dat' if mb / g1.GB < 0.8 else 'hong', f'dự báo sau 90 ngày: {mb:.0f} MB = {mb / g1.GB:.0%} của 1 GB ({e.get("cach_tinh", "")}; {g0.tay_ref(e)})'))
    else:
        them.append(('thieu', 'dự báo 90 ngày: chưa có'))
    return g1.item(so, 'dung lượng', 'hiện tại và dự báo 90 ngày dưới 80% của 1 GB', g1.gop(them), [m for _, m in them])


def muc_bao_mat(kq, ci, logs, so=15):
    them = [c.do_dong_ket_qua(c.PhepDo(ci, 'zap'), r'bảo mật: đạt')]
    kn = c.PhepDo(ci, 'kiem-ngoai')
    k, cau, hong = c.do_kiem_ngoai(kn)
    ghi = ''
    if hong == ['HTTP chuyển sang HTTPS']:
        k, cau = 'thieu', cau + '; còn: HTTP chuyển sang HTTPS (bật "Force HTTPS" ở alwaysdata, việc 22 của bạn)'
        ghi = 'Còn HTTP chưa chuyển sang HTTPS: việc 22 của người dùng.'
    elif hong:
        cau += '; chưa đạt: ' + ', '.join(hong)
    them.append((k, cau))
    php, web = logs.get('ci-php'), logs.get('ci-web')
    for lg, b in ((php, BUOC_AUDIT[0]), (web, BUOC_AUDIT[1])):
        if lg and b in lg.steps:
            them.append(('dat' if lg.ok(b) else 'hong', f'{b}: {"đạt" if lg.ok(b) else "hỏng"} ({lg.ref()})'))
        else:
            them.append(('thieu', f'{b}: chưa có'))
    return c.muc_bang_chung(so, 'bảo mật', 'ZAP 0 High, 0 Medium chưa có lý do; đầu bảo mật; audit 0 cảnh báo cao; gitleaks 0; kiểm từ ngoài đạt',
                            kq, TEP_BAO_MAT, them, ghi)


def check(kq, logs, ci, tay):
    out = []
    for so in range(1, 23):
        if so in KIEM_TEP:
            ten, dat_khi, specs = KIEM_TEP[so]
            out.append(c.muc_bang_chung(so, ten, dat_khi, kq, specs))
        elif so == 12:
            out.append(muc_dien_tap(ci))
        elif so == 13:
            k, cau = c.do_tai(c.PhepDo(ci, 'tai'))
            out.append(g1.item(13, 'tải: bậc 1 và bậc 2 đạt', 'p95 trang dưới 1.000 ms, API dưới 800 ms, lỗi dưới 1%, không 429', g1.gop([], [k]), [cau]))
        elif so == 14:
            k, cau = c.do_lighthouse(c.PhepDo(ci, 'lighthouse'))
            out.append(g1.item(14, 'Lighthouse điện thoại', 'Performance từ 90, Accessibility từ 95, Best Practices từ 90 ở mọi trang', g1.gop([], [k]), [cau]))
        elif so == 15:
            out.append(muc_bao_mat(kq, ci, logs))
        elif so == 16:
            k, cau = c.do_khoi_phuc(c.PhepDo(ci, 'khoi-phuc'))
            out.append(g1.item(16, 'khôi phục bản sao lưu ra máy khác', 'nạp được, số dòng mọi bảng khớp, web chạy trên bản đã nạp', g1.gop([], [k]), [cau]))
        elif so == 17:
            out.append(muc_tro_nang(kq, tay))
        elif so == 18:
            ds = c.nightly_windows(logs)
            out.append(g1.item(18, '5 loại database và Windows', 'nightly 5/5 và windows đạt trên commit code cuối', g1.gop(ds), [m for _, m in ds]))
        elif so == 19:
            out.append(muc_dung_luong(ci, tay))
        elif so == 20:
            d = c.PhepDo(ci, 'do-viec-hoc')
            k = 'dat' if d.data and 'quay_lai' in d.data else 'thieu'
            out.append(g1.item(20, 'đo được tỉ lệ quay lại sau 7 ngày', 'app:do-viec-hoc --json chạy được trên web thật', g1.gop([], [k]),
                               [f'app:do-viec-hoc chạy trên web thật ({d.ngay()}), chỉ in số tổng' if k == 'dat' else 'chưa chạy']))
        elif so == 21:
            out.append(c.muc_bang_chung(21, 'không còn lỗi mức cao: Sổ lỗi, route, dữ liệu người khác',
                                        'mọi route api có lớp bảo vệ; người B không đọc được của người A; lỗi server đang mở có lý do', kq, TEP_RA_SOAT,
                                        [_so_loi(tay)]))
        elif so == 22:
            out.append(c.muc_bang_chung(22, 'sẵn mở beta: trần đăng ký, sao lưu hằng ngày, giám sát, trang chủ', 'test đạt; giam-sat đã chạy',
                                        kq, TEP_SAN_SANG, [_giam_sat(tay)]))
    return out


def _so_loi(tay):
    e = tay.get(21)
    if e and 'loi_server_mo' in e:
        n = int(e['loi_server_mo'])
        return ('dat' if n == 0 or e.get('da_co_ly_do') else 'hong'), f'Sổ lỗi web thật: {n} lỗi server đang mở ({g0.tay_ref(e)})'
    return 'thieu', 'Sổ lỗi web thật: chưa đếm'


def _giam_sat(tay):
    e = tay.get(22)
    if e and e.get('giam_sat_da_chay'):
        return 'dat', f'giam-sat.yml đã chạy theo lịch ({g0.tay_ref(e)})'
    return 'thieu', 'giam-sat.yml: chưa có lần chạy'


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('--ci', required=True)
    ap.add_argument('--tay')
    ap.add_argument('--out')
    a = ap.parse_args(argv)
    try:
        tay = g0.load_tay(a.tay)
    except (ValueError, KeyError, json.JSONDecodeError) as err:
        print(f'Lỗi file --tay: {err}', file=sys.stderr)
        return 2
    ci = Path(a.ci)
    kq = g1.KetQua.doc(ci / 'ket-qua/php/ket-qua.tsv', ci / 'ket-qua/web/ket-qua.tsv')
    logs = g0.load_logs(ci)
    return c.ghi_ket_qua('Tự kiểm thử G3 (22 mục, cổng beta)', check(kq, logs, ci, tay), kq, logs, a.out)


if __name__ == '__main__':
    sys.exit(main())
