"""Tự kiểm thử G4 (cổng mở bán): chấm 18 mục của docs/viec-cong-mo-ban.md 1.9 từ bằng chứng có thật, ghi docs/tu-kiem-g4.json.

Bằng chứng (bản sao nhánh ci-results ở --ci):
  ket-qua/php/ket-qua.tsv, ket-qua/web/ket-qua.tsv   từng test, chấm theo cả file test
  cong-beta/<việc>/ket-qua.json, latest-cong-beta-*  phép đo trên web thật; chỉ tính kết quả từ 09/12/2026
  cong-beta/sao-luu-ngoai/ket-qua.json               sao lưu ra ngoài (workflow sao-luu-ngoai)
  latest-nightly-*, latest-windows-setup.txt         5 loại database, máy Windows
và --tay (docs/tu-kiem-g4-tay.json): Impeccable (mục 15), chạy thử Test mode của SePay (mục 17), đơn và hoàn thật (mục 18).

Dùng:
  python3 tools/tu-kiem/tu_kiem_g4.py --ci /tmp/ci-results --tay docs/tu-kiem-g4-tay.json --out docs/tu-kiem-g4.json

Mã thoát 1 nếu có mục chua_dat, 2 nếu file --tay hỏng.
"""
import argparse
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import tu_kiem as g0  # noqa: E402
import tu_kiem_cong as c  # noqa: E402
import tu_kiem_g1 as g1  # noqa: E402
import tu_kiem_g3 as g3  # noqa: E402

F, E, A = 'tests/Feature/', 'tests/e2e/', 'resources/js/app/'
MOC = datetime(2026, 12, 9, tzinfo=timezone.utc)  # kết quả đo trước mốc này không tính cho cổng mở bán


def t(*ds):
    return [('tep', d) for d in ds]


# Mục chấm chỉ bằng file test
KIEM_TEP = {
    1: ('quyền lợi theo gói ở máy chủ và quản trị (tuần 1)', 'mọi test của tuần 1 đạt',
        t(F + 'CapGoiTest.php', F + 'GoiNoiDungQuanTriTest.php', F + 'GoiPhienHocTest.php', F + 'GoiQuanTriTest.php', F + 'GoiTest.php',
          F + 'KhoaNoiDungTest.php', F + 'KiemGoiTest.php')),
    2: ('quyền lợi trong app: dấu khoá, mời nâng cấp, màn Gói (tuần 2)', 'mọi test và spec của tuần 2 đạt',
        t(F + 'GoiApiTest.php', F + 'GoiDanhSachTest.php', A + 'components/Goi.test.tsx', A + 'screens/GoiKhoa.test.tsx', E + 'g4-tuan2.spec.ts')),
    3: ('đơn, mã QR, webhook, mở gói, thư (tuần 3)', 'mọi test và spec của tuần 3 đạt',
        t(F + 'DonApiTest.php', F + 'DonHetHanLenhTest.php', F + 'DonThuTest.php', F + 'KichHoatTest.php', F + 'SePayWebhookTest.php', F + 'ThanhToanQuanTriTest.php',
          F + 'VietQrTest.php', A + 'screens/Don.test.tsx', E + 'g4-tuan3.spec.ts')),
    4: ('quản trị bán hàng, hoàn tiền, mã giảm giá, dùng thử, nhắc gia hạn (tuần 4)', 'mọi test và spec của tuần 4 đạt',
        t(F + 'BanHangQuanTriTest.php', F + 'DoanhThuTest.php', F + 'DungThuTest.php', F + 'GoiHetHanLenhTest.php', F + 'HoanTienTest.php', F + 'KhopTayTest.php',
          F + 'MaGiamGiaQuanTriTest.php', F + 'MaGiamGiaTest.php', E + 'g4-tuan4.spec.ts')),
    5: ('bán tắt thì không ai tạo được đơn; công tắc bật thì không ai bị khoá', 'test đạt', t(F + 'DonApiTest.php', F + 'KiemGoiTest.php')),
    6: ('tắt công tắc chỉ khi đủ ba điều kiện; tắt rồi người Free về đúng số', 'test đạt', t(F + 'MoDuChucNangTest.php', F + 'QuyenLoiG5Test.php')),
    7: ('điều khoản mua bán, hoàn tiền, quyền riêng tư bản mới; người bán', 'test đạt',
        t(F + 'CaiDatThanhToanTest.php', F + 'PhapLyMuaBanTest.php', F + 'DonThuTest.php', F + 'DonApiTest.php', A + 'screens/Don.test.tsx')),
    8: ('trang bảng giá công khai', 'test và spec đạt', t(F + 'BangGiaCongKhaiTest.php', E + 'cong-mo-ban.spec.ts')),
    9: ('báo trước: dải, thư, quà beta', 'test và spec đạt',
        t(F + 'BaoMoBanTest.php', F + 'MoDuChucNangTest.php', A + 'screens/HomNay.test.tsx', A + 'screens/Goi.test.tsx', E + 'cong-mo-ban.spec.ts')),
    10: ('đối soát SePay ở ba chế độ', 'test đạt', t(F + 'DoiSoatTest.php', F + 'SePayWebhookTest.php')),
}

TEP_RA_SOAT = t(F + 'ThanhToanRaSoatTest.php')
TEP_DU_LIEU = t(F + 'ThanhToanRaSoatTest.php', F + 'BangNguoiHocTest.php', F + 'XuatDuLieuTest.php')
TEP_HIEU_NANG = t(F + 'HieuNangG4Test.php')


def tat_ca_spec():
    for so, (_, _, specs) in KIEM_TEP.items():
        for s in specs:
            yield so, s
    for so, ds in ((12, TEP_RA_SOAT), (13, TEP_DU_LIEU), (14, TEP_HIEU_NANG)):
        for s in ds:
            yield so, s


def moi(pd):
    return pd.co(MOC)


def chua_moc(viec):
    return 'thieu', f'{viec}: chưa chạy từ 09/12'


def muc_sao_luu(ci, so=11):
    them = []
    sl = c.PhepDo(ci, 'sao-luu-ngoai')
    d = sl.data if isinstance(sl.data, dict) else None
    if moi(sl) and d:
        them.append(('dat' if d.get('dat') else 'hong', f'sao lưu ngoài ({sl.ngay()}): {"đạt" if d.get("dat") else "chưa đạt"}, '
                     f'{int(d.get("byte", 0)) / 1e6:.1f} MB, bản sao lưu {d.get("tuoi_gio", "?")} giờ tuổi, mã hoá rồi giải mã thử đúng băm'))
    else:
        them.append(('thieu', 'sao lưu ngoài: chưa chạy (cần bạn đặt secret BACKUP_PASSPHRASE, việc 50)'))
    kp = c.PhepDo(ci, 'khoi-phuc')
    them.append(c.do_khoi_phuc(kp) if kp.co() and kp.data else ('thieu', 'khôi phục: chưa chạy'))
    return g1.item(so, 'sao lưu ra ngoài, khôi phục được', 'sao lưu ngoài đạt từ 09/12 (bản dưới 26 giờ); khôi phục đạt', g1.gop([], [k for k, _ in them]),
                   [m for _, m in them])


def muc_bao_mat(kq, ci, so=12):
    them = []
    kn = c.PhepDo(ci, 'kiem-ngoai')
    if moi(kn):
        k, cau, hong = c.do_kiem_ngoai(kn)
        ten = {m.get('ten') for m in kn.data.get('muc', [])} if isinstance(kn.data, dict) else set()
        if not any('preise' in x for x in ten):
            k, cau = 'thieu', cau + '; chưa có các mục của cổng mở bán (bản kiem_ngoai.py cũ)'
        elif hong == ['HTTP chuyển sang HTTPS']:
            k, cau = 'thieu', cau + '; còn: HTTP chuyển sang HTTPS (việc 22 của bạn)'
        elif hong:
            cau += '; chưa đạt: ' + ', '.join(hong)
        them.append((k, cau))
    else:
        them.append(chua_moc('kiểm từ ngoài'))
    zap = c.PhepDo(ci, 'zap')
    them.append(c.do_dong_ket_qua(zap, r'bảo mật: đạt') if moi(zap) else chua_moc('ZAP'))
    return c.muc_bang_chung(so, 'bảo mật đường thanh toán', 'test rà soát đạt; kiểm từ ngoài và ZAP đạt từ 09/12', kq, TEP_RA_SOAT, them)


def muc_hieu_nang(kq, ci, so=14):
    lh = c.PhepDo(ci, 'lighthouse')
    if moi(lh):
        k, cau = c.do_lighthouse(lh)
        trang = {x.get('trang') for x in lh.data.get('trang', [])} if isinstance(lh.data, dict) else set()
        if not {'/vi/preise', '/app/goi'} <= trang:
            k, cau = 'thieu', cau + '; chưa đo /vi/preise, /app/goi'
        them = [(k, cau)]
    else:
        them = [chua_moc('Lighthouse')]
    return c.muc_bang_chung(so, 'hiệu năng', 'p95 dưới 200 ms với 10.000 đơn, số truy vấn không tăng; Lighthouse đạt cả /vi/preise, /app/goi',
                            kq, TEP_HIEU_NANG, them)


def muc_tay(tay, so, ten, dat_khi, viec):
    e = tay.get(so)
    if not e or 'dat' not in e:
        return g1.item(so, ten, dat_khi, g1.CHUA_CHAY, [f'chưa có: chờ bạn báo xong {viec}'])
    return g1.item(so, ten, dat_khi, g1.DAT if e['dat'] else g1.CHUA_DAT, [f'{e.get("ket_qua", "")} ({g0.tay_ref(e)})'.strip()])


def check(kq, logs, ci, tay):
    out = []
    for so in range(1, 19):
        if so in KIEM_TEP:
            ten, dat_khi, specs = KIEM_TEP[so]
            out.append(c.muc_bang_chung(so, ten, dat_khi, kq, specs))
        elif so == 11:
            out.append(muc_sao_luu(ci))
        elif so == 12:
            out.append(muc_bao_mat(kq, ci))
        elif so == 13:
            out.append(c.muc_bang_chung(13, 'dữ liệu người học: tải dữ liệu, xoá tài khoản', 'test đạt', kq, TEP_DU_LIEU))
        elif so == 14:
            out.append(muc_hieu_nang(kq, ci))
        elif so == 15:
            out.append(g3.muc_tro_nang(kq, tay, so=15))
        elif so == 16:
            ds = c.nightly_windows(logs)
            out.append(g1.item(16, '5 loại database và Windows', 'nightly 5/5 và windows đạt', g1.gop(ds), [m for _, m in ds]))
        elif so == 17:
            out.append(muc_tay(tay, 17, 'chạy thử bằng Test mode của SePay', 'webhook thử mở đúng gói, đối soát chỉ báo không báo thiếu', 'việc 43'))
        elif so == 18:
            out.append(muc_tay(tay, 18, 'một đơn thật, một lần hoàn thật, đối soát không báo thiếu', 'đơn mở gói, hoàn ghi đúng, doanh thu khớp sao kê',
                               'việc 48'))
    return out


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
    return c.ghi_ket_qua('Tự kiểm thử G4 (18 mục, cổng mở bán)', check(kq, logs, ci, tay), kq, logs, a.out)


if __name__ == '__main__':
    sys.exit(main())
