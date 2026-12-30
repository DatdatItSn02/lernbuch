import { useEffect, useId, useState } from 'react';
import { CongTac } from '../../components/CongTac';
import { Xuong } from '../../components/KhungXuong';
import { LoiTai } from '../../components/TaiNoiDung';
import { t } from '../../i18n';
import { api } from '../../lib/api';
import { batPush, dangCoPush, GIO_NHAC, guiLaiPush, tatPush, type KetQuaPush, type NhacHocApi } from '../../lib/nhacHoc';
import { useApi } from '../../lib/useApi';
import { useTaiKhoan } from '../../state/taiKhoan';
import { OMuc } from './khung';

/**
 * Nhóm Nhắc học (G3 tuần 7): email và thông báo trên máy này, giờ nhắc theo múi giờ của tài khoản. Bật kênh đầu tiên khi chưa có
 * giờ thì đặt 20:00; tắt cả hai kênh thì tắt hẳn (time null).
 */
export function NhacHoc() {
    const uid = useId();
    const email = useTaiKhoan().toi?.email ?? '';
    const { duLieu, sua, loi, taiLai } = useApi<{ data: NhacHocApi }>('/nhac-hoc');
    const [push, setPush] = useState(false);
    const [trangThai, setTrangThai] = useState<KetQuaPush | null>(null);
    const [dangBat, setDangBat] = useState(false);

    useEffect(() => {
        let con = true;
        void dangCoPush().then((dk) => {
            if (!con) return;
            setPush(dk !== null);
            if (dk) void guiLaiPush();
        });
        return () => {
            con = false;
        };
    }, []);

    if (!duLieu) {
        return loi ? (
            <LoiTai loi={loi} taiLai={taiLai} />
        ) : (
            <Xuong className="h-52 rounded-lg" />
        );
    }
    const d = duLieu.data;
    const luu = async (time: string | null, coEmail: boolean) => {
        sua((cu) => ({ data: { ...cu.data, time, email: coEmail } }));
        try {
            const r = await api.sua<{ data: NhacHocApi }>('/nhac-hoc', { time, email: coEmail });
            sua(() => r);
        } catch {
            sua((cu) => ({ data: { ...cu.data, time: d.time, email: d.email } }));
        }
    };
    const gioKhiBat = d.time ?? '20:00';
    const doiEmail = () => void luu(!d.email ? gioKhiBat : push ? d.time : null, !d.email);
    const doiPush = async () => {
        setDangBat(true);
        setTrangThai(null);
        if (push) {
            await tatPush().catch(() => {});
            setPush(false);
            if (!d.email) await luu(null, false);
        } else {
            const kq = await batPush(d.push_key);
            setTrangThai(kq);
            if (kq === 'bat') {
                setPush(true);
                if (d.time === null) await luu(gioKhiBat, d.email);
            }
        }
        setDangBat(false);
    };
    const cauTrangThai: Partial<Record<KetQuaPush, string>> = {
        'khong-ho-tro': t('caiDat.nhacKhongHoTro'),
        'bi-chan': t('caiDat.nhacBiChan'),
        loi: t('caiDat.nhacLoi'),
    };

    return (
        <OMuc ten={t('caiDat.nhacHoc')} moTa={t('caiDat.nhacHocMoTa')} anTen>
            <div className="mt-2 divide-y divide-line">
                <CongTac ten={t('caiDat.nhacEmail', { email })} bat={d.email} onDoi={doiEmail} />
                <div>
                    <CongTac ten={t('caiDat.nhacPush')} bat={push} tat={dangBat} onDoi={() => void doiPush()} />
                    <p role="status" className="pb-2 text-label font-semibold text-ink-2 empty:hidden">
                        {trangThai ? (cauTrangThai[trangThai] ?? '') : ''}
                    </p>
                </div>
                {d.time !== null && (
                    <div className="lb-doi flex min-h-14 items-center gap-4 pt-3">
                        <div className="min-w-0 flex-1">
                            <label htmlFor={`${uid}-gio`} className="font-semibold">
                                {t('caiDat.nhacGio')}
                            </label>
                            <p id={`${uid}-mui-gio`} className="mt-0.5 text-label text-ink-2">
                                {t('caiDat.nhacMuiGio', { tz: d.timezone })}
                            </p>
                        </div>
                        <select
                            id={`${uid}-gio`}
                            value={d.time}
                            onChange={(e) => void luu(e.target.value, d.email)}
                            aria-describedby={`${uid}-mui-gio`}
                            className="min-h-11 shrink-0 border-b-[1.5px] border-line-strong bg-transparent px-1 font-bold tabular-nums"
                        >
                            {[...new Set([...GIO_NHAC, d.time])].sort().map((g) => (
                                <option key={g} value={g}>
                                    {g}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>
        </OMuc>
    );
}
