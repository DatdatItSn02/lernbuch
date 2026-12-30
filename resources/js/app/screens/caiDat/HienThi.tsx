import { useId, useState } from 'react';
import { CongTac } from '../../components/CongTac';
import { DayChon } from '../../components/DayChon';
import { CAC_NGON_NGU, ghiCookieNgonNgu, laMaNgonNgu, ngonNgu, t, trang, type MaNgonNgu } from '../../i18n';
import { api } from '../../lib/api';
import { KHO_API } from '../../lib/offline';
import { batRung, coRung, datRung } from '../../lib/rung';
import { doiTiengNghia, useStore, type FontSize, type Settings, type Theme } from '../../state/store';
import { DongLuu, LOP_O, OMuc, useTheoTaiKhoan } from './khung';

const NEN = [
    { value: 'light', khoa: 'caiDat.sang' },
    { value: 'dark', khoa: 'caiDat.toi' },
    { value: 'auto', khoa: 'caiDat.theoMay' },
] as const satisfies readonly { value: Theme; khoa: string }[];
const CO = [
    { value: 'sm', khoa: 'caiDat.nho', lop: 'text-[calc(0.8125rem*var(--type-scale))]' },
    { value: 'md', khoa: 'caiDat.vua', lop: 'text-[calc(0.9375rem*var(--type-scale))]' },
    { value: 'lg', khoa: 'caiDat.lon', lop: 'text-[calc(1.125rem*var(--type-scale))]' },
] as const satisfies readonly { value: FontSize; khoa: string; lop: string }[];

/** Nhóm Hiển thị: tiếng giao diện, sáng tối, cỡ chữ (đổi là thấy ngay trên màn), trợ năng; mỗi mục một hàng. */
export function HienThi() {
    const { settings, dispatch } = useStore();
    const uid = useId();
    const set = (patch: Partial<Settings>) => dispatch({ type: 'settings', patch });
    // Rung khi chạm lưu trên từng máy, chỉ hiện khi máy rung được (đợt 27k)
    const [dangRung, setDangRung] = useState(batRung);
    return (
        <>
            <NgonNguGiaoDien />

            <div className={LOP_O}>
                <DayChon<Theme>
                    to
                    ten={t('caiDat.giaoDien')}
                    name={`${uid}-giao-dien`}
                    value={settings.theme}
                    onChange={(theme) => set({ theme })}
                    options={NEN.map((x) => ({ value: x.value, label: t(x.khoa) }))}
                />
            </div>
            <div className={LOP_O}>
                <DayChon<FontSize>
                    to
                    ten={t('caiDat.coChu')}
                    name={`${uid}-co-chu`}
                    value={settings.fontSize}
                    onChange={(fontSize) => set({ fontSize })}
                    options={CO.map((x) => ({ value: x.value, label: <span className={x.lop}>{t(x.khoa)}</span> }))}
                />
            </div>

            <OMuc ten={t('caiDat.troNang')}>
                <div className="mt-1">
                    <CongTac ten={t('caiDat.tuongPhanCao')} moTa={t('caiDat.tuongPhanCaoMoTa')} bat={settings.highContrast} onDoi={(highContrast) => set({ highContrast })} />
                    <CongTac ten={t('caiDat.giamChuyenDong')} moTa={t('caiDat.giamChuyenDongMoTa')} bat={settings.reducedMotion} onDoi={(reducedMotion) => set({ reducedMotion })} />
                    {coRung() && (
                        <CongTac
                            ten={t('caiDat.rungKhiCham')}
                            moTa={t('caiDat.rungKhiChamMoTa')}
                            bat={dangRung}
                            onDoi={(bat) => {
                                datRung(bat);
                                setDangRung(bat);
                            }}
                        />
                    )}
                </div>
            </OMuc>
            <DongLuu />
        </>
    );
}

/** Tiếng giao diện: người có tài khoản riêng thì lưu vào hồ sơ, ai cũng được cookie; rồi bỏ bản API cũ và tải lại trang. */
function NgonNguGiaoDien() {
    const uid = useId();
    const theoTaiKhoan = useTheoTaiKhoan();
    const [dangDoi, setDangDoi] = useState<MaNgonNgu | null>(null);
    const [loi, setLoi] = useState(false);
    const hienTai = laMaNgonNgu(ngonNgu()) ? (ngonNgu() as MaNgonNgu) : 'vi';

    const doi = async (ma: MaNgonNgu) => {
        if (ma === hienTai || dangDoi) return;
        setDangDoi(ma);
        setLoi(false);
        try {
            if (theoTaiKhoan) await api.sua('/toi/ho-so', { ui_locale: ma });
            ghiCookieNgonNgu(ma);
            doiTiengNghia(hienTai, ma);
            if (typeof caches !== 'undefined') await caches.delete(KHO_API).catch(() => false);
            trang.taiLai();
        } catch {
            setDangDoi(null);
            setLoi(true);
        }
    };

    return (
        <div className={LOP_O}>
            <DayChon<MaNgonNgu>
                to
                ten={t('caiDat.ngonNguGiaoDien')}
                name={`${uid}-ngon-ngu`}
                value={dangDoi ?? hienTai}
                onChange={(ma) => void doi(ma)}
                options={CAC_NGON_NGU.map((ma) => ({ value: ma, label: <span lang={ma}>{t(`ngonNgu.tenRieng.${ma}`)}</span> }))}
            />
            {loi && (
                <p role="alert" className="mt-2.5 text-label font-semibold text-danger">
                    {t('caiDat.doiNgonNguLoi')}
                </p>
            )}
        </div>
    );
}
