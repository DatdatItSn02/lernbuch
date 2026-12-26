"""Tự kiểm thử G5 (cổng G5): chấm 23 mục của docs/viec-cong-g5.md 1.9 từ bằng chứng có thật, ghi docs/tu-kiem-g5.json.

Bằng chứng (bản sao nhánh ci-results ở --ci):
  ket-qua/php/ket-qua.tsv, ket-qua/web/ket-qua.tsv   từng test, chấm theo cả file test của từng tuần
  ai-thu-g5/ket-qua.json, phat-am-thu/ket-qua.json   model thật (rút từ, chấm viết, chấm nói, soạn câu hỏi), Azure nhận chữ
  cong-beta/<việc>/ket-qua.json, latest-cong-beta-*  phép đo trên web thật; chỉ tính kết quả từ 08/12/2026
  runs/*-dien-tap-dien-tap.txt                       diễn tập trên bản sao dữ liệu thật của các nhánh G5
  latest-nightly-*, latest-windows-setup.txt         5 loại database, máy Windows
và --tay (docs/tu-kiem-g5-tay.json): Impeccable (mục 20), Sổ lỗi web thật (mục 23).

Dùng:
  python3 tools/tu-kiem/tu_kiem_g5.py --ci /tmp/ci-results --tay docs/tu-kiem-g5-tay.json --out docs/tu-kiem-g5.json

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
MOC = datetime(2026, 12, 8, tzinfo=timezone.utc)  # kết quả đo trước mốc này không tính cho G5


def t(*ds):
    return [('tep', d) for d in ds]


# Mục chấm bằng file test của việc lẻ 0 và tuần 1 đến 9 (mục 3 của docs/viec-g5-*.md)
KIEM_TEP = {
    1: ('nền AI: trần tháng, model theo chức năng, lời đồng ý bản mới (việc lẻ 0)', 'mọi test của việc lẻ 0 đạt',
        t(F + 'AiGiaiThichTuApiTest.php', F + 'AiModelGiaTest.php', F + 'AiThongKeTest.php', F + 'AiTranTest.php', F + 'AiTroChuyenTest.php',
          F + 'AiTuoiDongYTest.php', A + 'components/ai/CongAi.test.tsx', A + 'components/ai/GiaiThichAi.test.tsx')),
    2: ('bộ thẻ tự tạo, thẻ tự viết (tuần 1)', 'mọi test và spec của tuần 1 đạt',
        t(F + 'BoTheApiTest.php', F + 'BoThePhienTest.php', F + 'TheRiengTest.php', A + 'components/ThemVaoBo.test.tsx', A + 'lib/boThe.test.ts',
          A + 'screens/BoThe.test.tsx', A + 'screens/BoTheChiTiet.test.tsx', E + 'g5-tuan1.spec.ts')),
    3: ('trang công khai không lộ nội dung ngoài phần được chọn (tuần 2)', 'mọi test và spec của tuần 2 đạt',
        t(F + 'ChuNguPhapTest.php', F + 'CongKhaiNenTest.php', F + 'CongKhaiNguPhapTest.php', F + 'CongKhaiQuanTriTest.php',
          F + 'CongKhaiSitemapTest.php', F + 'CongKhaiTuTest.php', E + 'g5-tuan2.spec.ts')),
    4: ('nghe 1: thư viện, đường dẫn riêng, chép chính tả (tuần 3)', 'mọi test và spec của tuần 3 đạt',
        t(F + 'BaiNgheQuanTriTest.php', F + 'LoiThoaiTest.php', F + 'NgheApiTest.php', F + 'NgheThuVienTest.php', F + 'YouTubeMaTest.php',
          A + 'screens/nghe/ChepChinhTa.test.tsx', A + 'components/nghe/TrinhPhat.test.tsx', A + 'lib/chepChinhTa.test.ts', A + 'lib/youtube.test.ts',
          A + 'screens/nghe/Nghe.test.tsx', E + 'g5-tuan3.spec.ts')),
    5: ('nghe 2: tải subtitle, AI chép lời thoại, rút từ (tuần 4)', 'mọi test và spec của tuần 4 đạt',
        t(F + 'ChepLoiThoaiTest.php', F + 'DoLoiThoaiTest.php', F + 'PhatAmAzureTest.php', F + 'PhuDeSupadataTest.php', F + 'RutTuTest.php',
          F + 'TachCauTest.php', F + 'TaiPhuDeTest.php', A + 'screens/nghe/TuVungBaiNghe.test.tsx', E + 'g5-tuan4.spec.ts')),
    6: ('đọc (tuần 5)', 'mọi test và spec của tuần 5 đạt',
        t(F + 'BaiDocApiTest.php', F + 'BaiDocQuanTriTest.php', F + 'BaiDocTraLoiTest.php', F + 'SoanCauHoiTest.php',
          A + 'screens/doc/BaiDoc.test.tsx', A + 'screens/doc/DanhSachDoc.test.tsx', E + 'g5-tuan5.spec.ts')),
    7: ('viết (tuần 6)', 'mọi test và spec của tuần 6 đạt',
        t(F + 'AiCongTest.php', F + 'AiKhuonTest.php', F + 'BaiVietApiTest.php', F + 'BaiVietNopTest.php', F + 'DeVietQuanTriTest.php',
          F + 'DeVietTest.php', A + 'lib/soSanh.test.ts', A + 'screens/viet/BaiViet.test.tsx', A + 'screens/viet/DanhSachViet.test.tsx',
          E + 'g5-tuan6.spec.ts')),
    8: ('nói (tuần 7)', 'mọi test và spec của tuần 7 đạt',
        t(F + 'AiChenLenhTest.php', F + 'BaiNoiApiTest.php', F + 'BaiNoiNopTest.php', F + 'DeNoiQuanTriTest.php', F + 'NhanChuAzureTest.php',
          A + 'components/ai/AiTrongApp.test.tsx', A + 'components/ai/ChamPhatAm.test.tsx', A + 'screens/noi/BaiNoi.test.tsx',
          A + 'screens/noi/DanhSachNoi.test.tsx', E + 'g5-tuan7.spec.ts')),
    9: ('đề luyện, gợi ý kỹ năng yếu (tuần 8)', 'mọi test và spec của tuần 8 đạt',
        t(F + 'DeLuyenApiTest.php', F + 'DeLuyenQuanTriTest.php', F + 'HieuNangAiTest.php', F + 'KyNangYeuTest.php', F + 'LamDeTest.php',
          F + 'NgheHieuTest.php', A + 'screens/de/DanhSachDe.test.tsx', A + 'screens/de/DeLuyen.test.tsx', A + 'screens/nghe/NgheHieu.test.tsx',
          E + 'g5-tuan8.spec.ts')),
    10: ('lộ trình học (tuần 9)', 'mọi test và spec của tuần 9 đạt',
         t(F + 'LoTrinhApiTest.php', F + 'LoTrinhNhanhTest.php', F + 'LoTrinhQuanTriTest.php', F + 'LoTrinhTienDoTest.php',
           A + 'screens/loTrinh/LoTrinh.test.tsx', A + 'screens/loTrinh/ModuleLoTrinh.test.tsx', E + 'g5-tuan9.spec.ts')),
}

TEP_QUYEN_LOI = t(F + 'QuyenLoiG5Test.php')
TEP_DU_LIEU = t(F + 'DuLieuNguoiKhacTest.php', F + 'BangNguoiHocTest.php', F + 'XuatDuLieuTest.php', F + 'XoaTaiKhoanTest.php')
TEP_HIEU_NANG = t(F + 'HieuNangG5Test.php')
TEP_PHAP_LY = t(F + 'PhapLyTest.php')
TEP_RA_SOAT = t(F + 'RouteBaoVeTest.php', F + 'SoLoiTest.php')
NHANH_DIEN_TAP = tuple(f'work/g5-tuan{n}' for n in range(3, 10))
LOAI_AI_G5 = ('extract', 'write', 'speak', 'read_q')
BUOC_HIEU_NANG = 'Hiệu năng với dữ liệu cỡ thật (tạo phiên p95 < 150 ms, API khác < 200 ms)'


def tat_ca_spec():
    for so, (_, _, specs) in KIEM_TEP.items():
        for s in specs:
            yield so, s
    for so, ds in ((11, TEP_QUYEN_LOI), (12, TEP_DU_LIEU), (17, g3.TEP_BAO_MAT), (19, TEP_HIEU_NANG), (22, TEP_PHAP_LY), (23, TEP_RA_SOAT)):
        for s in ds:
            yield so, s


def doc_json(p):
    try:
        return json.loads(Path(p).read_text(encoding='utf-8')) if Path(p).is_file() else None
    except json.JSONDecodeError:
        return None


def moi(pd):
    """Phép đo có kết quả từ mốc G5; trước mốc coi như chưa chạy."""
    return pd.co(MOC)


def muc_ai_that(ci, so=13):
    them = []
    ai = doc_json(Path(ci) / 'ai-thu-g5/ket-qua.json')
    if not isinstance(ai, dict) or not isinstance(ai.get('tong'), dict):
        them.append(('thieu', 'ai-thu (loai=extract,write,speak,read_q): chưa chạy'))
    else:
        tg = ai['tong']
        luc = c.lay_luc(ai.get('luc'))
        loai = sorted({x.get('loai') for x in ai.get('cau', []) if isinstance(x, dict)})
        thieu_loai = [l for l in LOAI_AI_G5 if l not in loai]
        cau = f'ai-thu {ai.get("model", "?")} ({luc.strftime("%d/%m/%Y") if luc else "không rõ ngày"}): đúng khuôn {tg.get("dung_khuon")}/{tg.get("so_thuong")}'
        cau += ''.join(f'; {d.lstrip("✔✘ ")}' for d in tg.get('dong', [])[1:])
        if luc and luc < MOC:
            them.append(('thieu', cau + ' (trước mốc G5)'))
        elif thieu_loai:
            them.append(('thieu', cau + '; thiếu loại ' + ', '.join(thieu_loai)))
        else:
            them.append(('dat' if tg.get('dat') else 'hong', cau))
    pa = doc_json(Path(ci) / 'phat-am-thu/ket-qua.json')
    if not isinstance(pa, dict) or 'nhan_chu' not in (pa.get('ket_luan') or {}):
        them.append(('thieu', 'phat-am-thu --nhan-chu: chưa chạy'))
    else:
        ds = pa.get('nhan_chu', [])
        khop = ', '.join(f'{d.get("id")} {round(float(d.get("khop", 0)) * 100)}%' for d in ds if isinstance(d, dict))
        ok = bool(pa['ket_luan']['nhan_chu'])
        them.append(('dat' if ok else 'hong', f'Azure nhận chữ không câu mẫu: {"đạt" if ok else "chưa đạt"} (khớp {khop}; {pa.get("giay_nhan_chu", "?")} giây)'))
    return g1.item(so, 'AI thật: rút từ, chấm viết, chấm nói, soạn câu hỏi; Azure nhận chữ', 'mọi câu đúng khuôn; bài có lỗi cố ý được nêu lỗi; '
                   'chấm lại lệch tối đa 10%; Azure nhận chữ khớp từ 70%', g1.gop([], [k for k, _ in them]), [m for _, m in them])


def usd(micro):
    return f'{micro / 1e6:.2f}'


def muc_chi_phi(ci, so=14):
    pd = c.PhepDo(ci, 'chi-phi-ai')
    d = pd.data if isinstance(pd.data, dict) else None
    if not d or not moi(pd) or not isinstance(d.get('theo_han_muc'), dict):
        return g1.item(so, 'chi phí một lượt và mỗi người mỗi tháng', 'có số cho mọi loại có quyền lợi, cả hai gói', g1.CHUA_CHAY,
                       ['cong-beta chi-phi-ai: chưa chạy từ 08/12'])
    ev, them = [], ['dat']  # có bảng từ 08/12
    for goi, muc in d['theo_han_muc'].items():
        tran = muc.get('tran', {})
        thieu = sorted({x for m in muc.values() for x in m.get('thieu', [])})
        ev.append(f'{goi}: Trần {usd(tran.get("micro", 0))}, Đều {usd(muc.get("deu", {}).get("micro", 0))}, Nhẹ {usd(muc.get("nhe", {}).get("micro", 0))} USD '
                  f'mỗi người mỗi tháng; Azure Trần {tran.get("azure_giay", "?")} giây' + (f'; chưa có số: {", ".join(thieu)}' if thieu else ''))
        them.append('thieu' if thieu else 'dat')
    ev.append(f'đo {pd.ngay()} trên web thật')
    return g1.item(so, 'chi phí một lượt và mỗi người mỗi tháng', 'có số cho mọi loại có quyền lợi, cả hai gói', g1.gop([], them), ev)


def muc_do(ci, viec, so, ten, dat_khi, ham):
    pd = c.PhepDo(ci, viec)
    if not moi(pd):
        return g1.item(so, ten, dat_khi, g1.CHUA_CHAY, [f'{viec}: chưa chạy từ 08/12' + (f' (lần cuối {pd.ngay()})' if pd.co() else '')])
    k, cau = ham(pd)[:2]
    return g1.item(so, ten, dat_khi, g1.gop([], [k]), [cau])


def muc_bao_mat(kq, ci, logs, so=17):
    them = []
    zap = c.PhepDo(ci, 'zap')
    them.append(c.do_dong_ket_qua(zap, r'bảo mật: đạt') if moi(zap) else ('thieu', 'ZAP: chưa chạy từ 08/12'))
    kn = c.PhepDo(ci, 'kiem-ngoai')
    ghi = ''
    if moi(kn):
        k, cau, hong = c.do_kiem_ngoai(kn)
        if hong == ['HTTP chuyển sang HTTPS']:
            k, cau = 'thieu', cau + '; còn: HTTP chuyển sang HTTPS (việc 22 của bạn)'
            ghi = 'Còn HTTP chưa chuyển sang HTTPS: việc 22 của người dùng.'
        elif hong:
            cau += '; chưa đạt: ' + ', '.join(hong)
        them.append((k, cau))
    else:
        them.append(('thieu', 'kiểm từ ngoài: chưa chạy từ 08/12'))
    for job, b in (('ci-php', g3.BUOC_AUDIT[0]), ('ci-web', g3.BUOC_AUDIT[1])):
        lg = logs.get(job)
        if lg and b in lg.steps:
            them.append(('dat' if lg.ok(b) else 'hong', f'{b}: {"đạt" if lg.ok(b) else "hỏng"} ({lg.ref()})'))
        else:
            them.append(('thieu', f'{b}: chưa có'))
    return c.muc_bang_chung(so, 'bảo mật: ZAP, đầu bảo mật, audit, khoá lộ, kiểm từ ngoài', 'ZAP đạt; audit 0 cảnh báo; kiểm từ ngoài đạt',
                            kq, g3.TEP_BAO_MAT, them, ghi)


def muc_khoi_phuc(ci, so=18):
    ten, dat_khi = 'khôi phục bản sao lưu; migration G5 không đổi dữ liệu người học', 'khôi phục đạt từ 08/12; diễn tập đạt ở mọi nhánh G5 có migration'
    pd = c.PhepDo(ci, 'khoi-phuc')
    them = [c.do_khoi_phuc(pd) if moi(pd) else ('thieu', 'khôi phục: chưa chạy từ 08/12 (cần bạn đồng ý, việc 33)')]
    ra = g3.dien_tap(ci)
    for n in NHANH_DIEN_TAP:
        them.append(('thieu', f'diễn tập {n}: chưa có log') if n not in ra else ('dat' if ra[n] else 'hong', f'diễn tập {n}: {"đạt" if ra[n] else "hỏng"}'))
    return g1.item(so, ten, dat_khi, g1.gop(them), [m for _, m in them])


def muc_hieu_nang(kq, ci, logs, so=19):
    them = []
    php = logs.get('ci-php')
    if php and BUOC_HIEU_NANG in php.steps:
        them.append(('dat' if php.ok(BUOC_HIEU_NANG) else 'hong', f'bước hiệu năng của CI: {"đạt" if php.ok(BUOC_HIEU_NANG) else "hỏng"} ({php.ref()})'))
    else:
        them.append(('thieu', 'bước hiệu năng của CI: chưa có'))
    logs_mc = g1.doc_log_may_chu(ci)
    nha = next((l for l in reversed(logs_mc) if l.nha_mb is not None), None)
    db = next((l for l in reversed(logs_mc) if l.db_mb is not None), None)
    if nha and db:
        dung = nha.nha_mb + db.db_mb
        them.append(('dat' if dung / g1.GB < 0.8 else 'hong', f'máy chủ: {dung:.0f} MB = {dung / g1.GB:.0%} của 1 GB ({nha.name}, run {nha.run})'))
    else:
        them.append(('thieu', 'máy chủ: chưa có log deploy ghi dung lượng'))
    return c.muc_bang_chung(so, 'hiệu năng và dung lượng', 'p95 dưới 200 ms với dữ liệu cỡ thật; máy chủ dưới 80% của 1 GB', kq, TEP_HIEU_NANG, them)


def check(kq, logs, ci, tay):
    out = []
    for so in range(1, 24):
        if so in KIEM_TEP:
            ten, dat_khi, specs = KIEM_TEP[so]
            out.append(c.muc_bang_chung(so, ten, dat_khi, kq, specs))
        elif so == 11:
            out.append(c.muc_bang_chung(11, 'mỗi chức năng G5 có quyền lợi; tắt công tắc thì Free về đúng số', 'test đạt', kq, TEP_QUYEN_LOI))
        elif so == 12:
            out.append(c.muc_bang_chung(12, 'dữ liệu riêng: người khác không đọc được; xoá và tải dữ liệu phủ mọi bảng G5', 'test đạt', kq, TEP_DU_LIEU))
        elif so == 13:
            out.append(muc_ai_that(ci))
        elif so == 14:
            out.append(muc_chi_phi(ci))
        elif so == 15:
            out.append(muc_do(ci, 'tai', 15, 'tải: bậc 1 và bậc 2 đạt', 'p95 trang dưới 1.000 ms, API dưới 800 ms, lỗi dưới 1%, không 429', c.do_tai))
        elif so == 16:
            out.append(muc_do(ci, 'lighthouse', 16, 'Lighthouse điện thoại, 20 trang', 'Performance từ 90, Accessibility từ 95 ở mọi trang có nội dung',
                              c.do_lighthouse))
        elif so == 17:
            out.append(muc_bao_mat(kq, ci, logs))
        elif so == 18:
            out.append(muc_khoi_phuc(ci))
        elif so == 19:
            out.append(muc_hieu_nang(kq, ci, logs))
        elif so == 20:
            out.append(g3.muc_tro_nang(kq, tay, so=20))
        elif so == 21:
            ds = c.nightly_windows(logs)
            out.append(g1.item(21, '5 loại database và Windows', 'nightly 5/5 và windows đạt', g1.gop(ds), [m for _, m in ds]))
        elif so == 22:
            out.append(c.muc_bang_chung(22, 'điều khoản và quyền riêng tư bản mới', 'test đạt', kq, TEP_PHAP_LY))
        elif so == 23:
            e = tay.get(23)
            if e and 'loi_server_mo' in e:
                n = int(e['loi_server_mo'])
                so_loi = ('dat' if n == 0 or e.get('da_co_ly_do') else 'hong'), f'Sổ lỗi web thật: {n} lỗi server đang mở ({g0.tay_ref(e)})'
            else:
                so_loi = 'thieu', 'Sổ lỗi web thật: chưa đếm'
            out.append(c.muc_bang_chung(23, 'không còn lỗi mức cao: Sổ lỗi, route', 'route có lớp bảo vệ; lỗi server đang mở có lý do', kq, TEP_RA_SOAT,
                                        [so_loi]))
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
    return c.ghi_ket_qua('Tự kiểm thử G5 (23 mục, cổng G5)', check(kq, logs, ci, tay), kq, logs, a.out)


if __name__ == '__main__':
    sys.exit(main())
