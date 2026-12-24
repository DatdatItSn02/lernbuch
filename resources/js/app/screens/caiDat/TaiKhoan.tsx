import { Crown, Link2, Mail } from 'lucide-react';
import { useId, useState } from 'react';
import { t } from '../../i18n';
import { LoiApi } from '../../lib/api';
import { cacMuiGio } from '../../lib/muiGio';
import { laKhachChung, useTaiKhoan, type HoSoMoi } from '../../state/taiKhoan';
import { DongLink, LOP_NHAP, LOP_NUT, LOP_O, OMuc, type Tin } from './khung';
import { MayDangNhap } from './MayDangNhap';

/** Nhóm Gói và tài khoản: gói đang dùng, tên, email, múi giờ, các máy đang đăng nhập. Khách xem thử chỉ có một câu báo. */
export function TaiKhoan() {
    const { toi } = useTaiKhoan();
    if (!toi) return null;
    return (
        <>
            {toi.plan && (
                <OMuc ten={t('caiDat.goi')}>
                    <p className="mt-2 mb-1 font-display text-headline leading-tight font-bold">{toi.plan.open_access ? t('goi.betaNgan') : toi.plan.name}</p>
                    <DongLink to="/goi" icon={Crown}>
                        {t('goi.xemChiTiet')}
                    </DongLink>
                </OMuc>
            )}
            {laKhachChung(toi) ? (
                <p className={`${LOP_O} text-ink-2`}>{t(toi.shared ? 'caiDat.xemThuDayDu' : 'caiDat.xemThu')}</p>
            ) : (
                <>
                    <HoSo />
                    <MayDangNhap />
                </>
            )}
        </>
    );
}

/** Hồ sơ: email (chỉ đọc), tên, múi giờ. */
function HoSo() {
    const { toi, capNhatHoSo } = useTaiKhoan();
    const uid = useId();
    const [tin, setTin] = useState<Tin | null>(null);
    const [loiTen, setLoiTen] = useState<string | null>(null);
    const [ten, setTen] = useState(toi?.name ?? '');
    if (!toi) return null;

    const luuHoSo = async (thayDoi: HoSoMoi) => {
        setTin(null);
        try {
            await capNhatHoSo(thayDoi);
            setTin({ loai: 'xong', chu: t('caiDat.daLuu') });
        } catch (e) {
            const chu = e instanceof LoiApi ? (Object.values(e.loiO)[0]?.[0] ?? (e.trangThai === 0 ? t('loi.matMang') : t('loi.chung'))) : t('loi.chung');
            setTin({ loai: 'loi', chu });
        }
    };

    return (
        <OMuc ten={t('caiDat.taiKhoan')}>
            <p className="mt-2 flex items-center gap-2.5 text-ink-2">
                <Mail size={18} aria-hidden="true" className="shrink-0" />
                <span className="min-w-0 break-words">
                    <span className="sr-only">{t('caiDat.emailNhan')}: </span>
                    {toi.email}
                </span>
            </p>
            {toi.google && (
                <p className="mt-1.5 flex items-center gap-2.5 text-ink-2">
                    <Link2 size={18} aria-hidden="true" className="shrink-0" />
                    {t('caiDat.daLienKetGoogle')}
                </p>
            )}
            <form
                className="mt-4"
                onSubmit={async (e) => {
                    e.preventDefault();
                    setLoiTen(null);
                    const tenMoi = ten.trim();
                    if (!tenMoi) return setLoiTen(t('caiDat.tenTrong'));
                    await luuHoSo({ name: tenMoi });
                }}
            >
                <label htmlFor={`${uid}-ten`} className="block font-semibold">
                    {t('caiDat.ten')}
                </label>
                <div className="mt-1.5 flex gap-2">
                    <input
                        id={`${uid}-ten`}
                        value={ten}
                        maxLength={100}
                        autoComplete="name"
                        onChange={(e) => setTen(e.target.value)}
                        aria-invalid={loiTen ? true : undefined}
                        aria-describedby={loiTen ? `${uid}-ten-loi` : undefined}
                        className={`${LOP_NHAP} mt-0! min-w-0 flex-1`}
                    />
                    <button type="submit" className={`${LOP_NUT} shrink-0`}>
                        {t('caiDat.luuTen')}
                    </button>
                </div>
                {loiTen && (
                    <p id={`${uid}-ten-loi`} className="mt-1.5 text-label font-semibold text-danger">
                        {loiTen}
                    </p>
                )}
            </form>
            <label htmlFor={`${uid}-mui-gio`} className="mt-4 block font-semibold">
                {t('caiDat.muiGio')}
            </label>
            <select id={`${uid}-mui-gio`} value={toi.timezone} onChange={(e) => void luuHoSo({ timezone: e.target.value })} aria-describedby={`${uid}-mui-gio-ghi-chu`} className={LOP_NHAP}>
                {cacMuiGio(toi.timezone).map((m) => (
                    <option key={m} value={m}>
                        {m}
                    </option>
                ))}
            </select>
            <p id={`${uid}-mui-gio-ghi-chu`} className="mt-1.5 text-label text-ink-2">
                {t('caiDat.muiGioGhiChu')}
            </p>
            <p role="status" className={`mt-2 text-label font-semibold empty:hidden ${tin?.loai === 'loi' ? 'text-danger' : 'text-success-ink'}`}>
                {tin?.chu}
            </p>
        </OMuc>
    );
}
