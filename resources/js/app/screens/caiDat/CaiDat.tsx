// Giao diện L, đợt 27h (docs/viec-giao-dien-l-dot-27.md mục 8; bản mẫu design/mau/dot-27/cai-dat.html): Cài đặt chia sáu nhóm.
import { ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { NutVe } from '../../components/NutVe';
import { RanhGioiLoi } from '../../components/RanhGioiLoi';
import { ngonNgu, t } from '../../i18n';
import { MAN_RONG, useKhopMan } from '../../lib/khopMan';
import { useTitle } from '../../lib/useTitle';
import { laKhachChung, useTaiKhoan } from '../../state/taiKhoan';
import { AppDuLieu } from './AppDuLieu';
import { DangXuat } from './DangXuat';
import { HienThi } from './HienThi';
import { CapMuc } from './khung';
import { NhacHoc } from './NhacHoc';
import { cacNhom, NHOM, type MaNhom } from './nhom';
import { TaiKhoan } from './TaiKhoan';
import { TomTat } from './TomTat';
import { TroGiup } from './TroGiup';
import { ViecHoc } from './ViecHoc';

/**
 * Điện thoại: /cai-dat là danh sách nhóm, mỗi dòng ghi giá trị đang đặt; /cai-dat/<nhóm> là một nhóm, có nút về danh sách. Máy tính:
 * hai khung, danh sách bên trái đứng yên, nhóm đang chọn bên phải (chưa chọn thì Hiển thị).
 */
export function CaiDat() {
    const { nhom } = useParams();
    const rong = useKhopMan(MAN_RONG);
    const { trangThai, toi } = useTaiKhoan();
    // Vừa xin xoá tài khoản (phiên đã hết): chỉ còn lời báo và đường về trang chủ
    const [daXoa, setDaXoa] = useState<number | null>(null);

    const nguoi = trangThai === 'dang-tai' ? 'dang-tai' : trangThai === 'xong' && toi ? (laKhachChung(toi) ? 'khach' : 'co') : 'khong';
    const cac = cacNhom(nguoi);
    const chon = cac.find((m) => m === nhom) ?? null;
    const mo = chon ?? (rong ? 'hien-thi' : null);
    useTitle(chon ? t(NHOM[chon].ten) : t('khung.caiDat'));

    // Máy tính: đổi nhóm thì khung phải lên đầu, danh sách bên trái và tiêu điểm giữ nguyên
    const truoc = useRef(mo);
    useEffect(() => {
        if (truoc.current !== mo && rong) window.scrollTo(0, 0);
        truoc.current = mo;
    }, [mo, rong]);

    if (daXoa !== null) return <DaXoa han={daXoa} />;
    if (nhom !== undefined && chon === null) return <Navigate to="/cai-dat" replace />;

    const noiDung = mo && (
        <RanhGioiLoi key={mo}>
            <div className="lb-doi grid grid-cols-1 gap-4">
                {mo === 'hien-thi' && <HienThi />}
                {mo === 'viec-hoc' && <ViecHoc />}
                {mo === 'nhac-hoc' && <NhacHoc />}
                {mo === 'tai-khoan' && <TaiKhoan />}
                {mo === 'app' && <AppDuLieu onDaXoa={setDaXoa} />}
                {mo === 'tro-giup' && <TroGiup />}
            </div>
        </RanhGioiLoi>
    );

    if (rong) {
        return (
            <div className="grid grid-cols-[21.25rem_minmax(0,38.75rem)] items-start gap-10 px-8">
                <div className="sticky top-20">
                    <h1 className="text-[calc(2.1rem*var(--type-scale))] leading-tight font-bold">{t('khung.caiDat')}</h1>
                    <DanhSach cac={cac} mo={mo} />
                    {nguoi === 'co' && <DangXuat />}
                </div>
                <section aria-labelledby="cai-dat-nhom" className="min-w-0 pt-1">
                    <h2 id="cai-dat-nhom" className="mb-4 text-headline leading-tight font-bold">
                        {mo && t(NHOM[mo].ten)}
                    </h2>
                    <CapMuc.Provider value={3}>{noiDung}</CapMuc.Provider>
                </section>
            </div>
        );
    }
    if (mo) {
        return (
            <div className="mx-auto max-w-[40rem] px-5 pt-1.5 md:pt-0">
                <nav aria-label={t('chung.viTri')}>
                    <NutVe macDinh="/cai-dat" nhan={t('khung.caiDat')} />
                </nav>
                <h1 className="mb-4 text-headline leading-tight font-bold">{t(NHOM[mo].ten)}</h1>
                {noiDung}
            </div>
        );
    }
    return (
        <div className="mx-auto max-w-[40rem] px-5 pt-4 md:pt-0">
            <h1 className="text-headline leading-tight font-bold">{t('khung.caiDat')}</h1>
            <DanhSach cac={cac} mo={null} />
            {nguoi === 'co' && <DangXuat />}
        </div>
    );
}

/** Danh sách nhóm: hình, tên, giá trị đang đặt. mo: nhóm đang mở ở khung bên phải (máy tính). */
function DanhSach({ cac, mo }: { cac: MaNhom[]; mo: MaNhom | null }) {
    return (
        <nav aria-label={t('caiDat.cacNhom')} className="mt-4">
            <ul className="grid grid-cols-1 gap-2">
                {cac.map((m) => {
                    const Hinh = NHOM[m].hinh;
                    const on = m === mo;
                    return (
                        <li key={m}>
                            <Link
                                to={`/cai-dat/${m}`}
                                state={{ tu: '/cai-dat' }}
                                aria-current={on ? 'page' : undefined}
                                className={`lb-hang flex min-h-17 items-center gap-3.5 rounded-md border bg-sheet px-3 py-2 transition-colors duration-200 ${on ? 'border-ink shadow-raised' : 'border-line hover:border-line-strong'}`}
                            >
                                <span aria-hidden="true" className={`grid size-11 shrink-0 place-items-center rounded-[12px] transition-colors duration-200 ${on ? 'bg-ink text-paper' : 'bg-tim-tint'}`}>
                                    <Hinh size={22} />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block text-title leading-tight font-bold">{t(NHOM[m].ten)}</span>
                                    <span className="sr-only">: </span>
                                    <span className="mt-0.5 line-clamp-2 min-h-[1.4em] text-label leading-snug break-words text-ink-2">
                                        <TomTat nhom={m} />
                                    </span>
                                </span>
                                <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-line-strong" />
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}

function DaXoa({ han }: { han: number }) {
    return (
        <div className="mx-auto max-w-[40rem] px-5 pt-4 md:pt-0">
            <h1 className="text-headline leading-tight font-bold">{t('caiDat.xoaTaiKhoan')}</h1>
            <p role="status" className="mt-4">
                {t('caiDat.xoaDaNhan', { ngay: new Intl.DateTimeFormat(ngonNgu(), { dateStyle: 'long' }).format(new Date(han * 1000)) })}
            </p>
            <a href="/" className="mt-4 inline-flex min-h-11 items-center font-semibold underline underline-offset-3">
                {t('caiDat.veTrangChu')}
            </a>
        </div>
    );
}
