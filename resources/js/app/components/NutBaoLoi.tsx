// Nút Báo lỗi ở thẻ, câu ví dụ, bài ngữ pháp, câu bài tập, động từ: mở form ngay tại chỗ (lý do, mô tả thêm), gửi tới hàng chờ
// của quản trị. Khách xem thử không thấy nút.
import { Flag } from 'lucide-react';
import { useId, useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { t, type Khoa } from '../i18n';
import { LoiApi } from '../lib/api';
import { baoLoi, GIOI_HAN_HO_TRO, LY_DO_BAO_LOI, type LoaiMuc, type LyDoBaoLoi } from '../lib/hoTro';
import { useTaiKhoan } from '../state/taiKhoan';
import { chuLoi } from './ai/CongAi';
import { NUT_AI, NUT_PHU_AI } from './ai/KetQuaAi';

type Props = { loai: LoaiMuc; ma: number; /** Tên đọc cho trình đọc màn hình khi một trang có nhiều nút (vd từng câu ví dụ). */ nhan?: string };

export function NutBaoLoi({ loai, ma, nhan }: Props) {
    const { toi } = useTaiKhoan();
    const id = useId();
    const [mo, setMo] = useState(false);
    const [lyDo, setLyDo] = useState<LyDoBaoLoi | null>(null);
    const [moTa, setMoTa] = useState('');
    const nutMo = useRef<HTMLButtonElement>(null);
    const khung = useRef<HTMLFormElement>(null);
    const [dangGui, setDangGui] = useState(false);
    const [loi, setLoi] = useState<string | null>(null);
    const [daGui, setDaGui] = useState(false);

    if (!toi || toi.guest) return null;

    const chu = moTa.trim();
    const quaDai = chu.length > GIOI_HAN_HO_TRO.moTa;
    const thieuMoTa = lyDo === 'other' && chu === '';
    const duocGui = lyDo !== null && !quaDai && !thieuMoTa && !dangGui;

    const gui = async (e: FormEvent) => {
        e.preventDefault();
        if (!duocGui || lyDo === null) return;
        setDangGui(true);
        setLoi(null);
        try {
            await baoLoi({ target_type: loai, target_id: ma, reason: lyDo, message: chu === '' ? null : chu });
            flushSync(() => {
                setDaGui(true);
                setMo(false);
                setLyDo(null);
                setMoTa('');
            });
            nutMo.current?.focus();
        } catch (er) {
            setLoi(er instanceof LoiApi ? (er.loiCua('message') ?? chuLoi(er)) : chuLoi(er));
        } finally {
            setDangGui(false);
        }
    };

    // Mở thì tiêu điểm vào lý do đầu tiên; đóng (Huỷ hay gửi xong) thì về nút Báo lỗi, người dùng bàn phím không bị lạc
    const moKhung = () => {
        flushSync(() => {
            setMo(true);
            setDaGui(false);
        });
        khung.current?.querySelector<HTMLInputElement>('input[type="radio"]')?.focus();
    };
    const dong = () => {
        flushSync(() => {
            setMo(false);
            setLoi(null);
        });
        nutMo.current?.focus();
    };

    if (!mo) {
        return (
            <div className="mt-2">
                <button
                    ref={nutMo}
                    type="button"
                    onClick={moKhung}
                    aria-label={nhan}
                    className="inline-flex min-h-11 items-center gap-2 rounded-md px-2 text-label text-ink-2 underline-offset-2 hover:underline"
                >
                    <Flag size={16} aria-hidden="true" />
                    {t('hoTro.baoLoi')}
                </button>
                {daGui && (
                    <p role="status" className="text-label text-ink-2">
                        {t('hoTro.daGui')}
                    </p>
                )}
            </div>
        );
    }

    const baoO = quaDai ? t('hoTro.daiQua', { toiDa: GIOI_HAN_HO_TRO.moTa }) : thieuMoTa ? t('hoTro.moTaCan') : null;

    return (
        <form ref={khung} onSubmit={gui} noValidate className="mt-2 border-y border-line py-3" aria-label={nhan ?? t('hoTro.baoLoi')}>
            <fieldset>
                <legend className="text-label font-semibold">{t('hoTro.lyDo')}</legend>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                    {LY_DO_BAO_LOI.map((l) => (
                        <label key={l} className="inline-flex min-h-11 items-center gap-2">
                            <input type="radio" name={`${id}-ly-do`} value={l} checked={lyDo === l} onChange={() => setLyDo(l)} className="size-5" />
                            {t(`hoTro.lyDo_${l}` as Khoa)}
                        </label>
                    ))}
                </div>
            </fieldset>
            <label htmlFor={`${id}-mo-ta`} className="mt-3 block text-label font-semibold">
                {t('hoTro.moTa')}
            </label>
            <textarea
                id={`${id}-mo-ta`}
                value={moTa}
                onChange={(e) => setMoTa(e.target.value)}
                rows={3}
                aria-invalid={quaDai || undefined}
                aria-describedby={`${id}-dem${baoO ? ` ${id}-loi` : ''}`}
                className="mt-1.5 block w-full rounded-md border border-line-strong bg-paper px-3 py-2 text-body"
            />
            <p id={`${id}-dem`} className="mt-1 text-label text-ink-2 tabular-nums">
                {t('hoTro.dem', { n: chu.length, toiDa: GIOI_HAN_HO_TRO.moTa })}
            </p>
            {baoO && (
                <p id={`${id}-loi`} className="mt-1 text-label text-danger">
                    {baoO}
                </p>
            )}
            {loi && (
                <p role="alert" className="mt-2 font-semibold">
                    {loi}
                </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
                <button type="submit" disabled={!duocGui} className={NUT_AI}>
                    {dangGui ? t('hoTro.dangGui') : t('hoTro.guiBaoLoi')}
                </button>
                <button type="button" onClick={dong} className={NUT_PHU_AI}>
                    {t('hoTro.huy')}
                </button>
            </div>
        </form>
    );
}
