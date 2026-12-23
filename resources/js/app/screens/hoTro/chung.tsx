// Phần dùng chung của Liên hệ, Yêu cầu, Trợ giúp: giờ theo múi giờ tài khoản, nhãn trạng thái, ô nhập có bộ đếm.
import { useId, type ReactNode } from 'react';
import { ngonNgu, t, type Khoa } from '../../i18n';
import type { TrangThaiYeuCau } from '../../lib/hoTro';

export function luc(giay: number, muiGio: string | undefined): string {
    const o: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' };
    try {
        return new Intl.DateTimeFormat(ngonNgu(), { ...o, timeZone: muiGio }).format(new Date(giay * 1000));
    } catch {
        return new Intl.DateTimeFormat(ngonNgu(), o).format(new Date(giay * 1000));
    }
}

export const tenTrangThai = (s: TrangThaiYeuCau) => t(`hoTro.trangThai_${s}` as Khoa);

export const LOP_O = 'mt-1.5 block w-full rounded-md border border-line-strong bg-paper px-3 py-2 text-body';

/** Ô chữ có nhãn, bộ đếm n/toiDa và lỗi của máy chủ (422) hay quá dài ngay dưới ô. */
export function OChu({ nhan, giaTri, onDoi, toiDa, loi, nhieuDong = false, them }: { nhan: string; giaTri: string; onDoi: (v: string) => void; toiDa: number; loi?: string | null; nhieuDong?: boolean; them?: ReactNode }) {
    const id = useId();
    const dai = giaTri.trim().length;
    const bao = dai > toiDa ? t('hoTro.daiQua', { toiDa }) : (loi ?? null);
    const chung = {
        id,
        value: giaTri,
        onChange: (e: { target: { value: string } }) => onDoi(e.target.value),
        'aria-invalid': bao ? true : undefined,
        'aria-describedby': `${id}-dem${bao ? ` ${id}-loi` : ''}`,
        className: LOP_O,
    } as const;
    return (
        <div className="mt-4">
            <label htmlFor={id} className="block text-label font-semibold">
                {nhan}
            </label>
            {nhieuDong ? <textarea rows={5} {...chung} /> : <input {...chung} className={`${LOP_O} min-h-11`} />}
            {/* Bộ đếm chỉ hiện khi sắp hết chỗ; trình đọc màn hình luôn đọc được */}
            <p id={`${id}-dem`} className={dai < toiDa * 0.8 ? 'sr-only' : 'mt-1 text-label text-ink-2 tabular-nums'}>
                {t('hoTro.dem', { n: dai, toiDa })}
            </p>
            {bao && (
                <p id={`${id}-loi`} className="mt-1 text-label text-danger">
                    {bao}
                </p>
            )}
            {them}
        </div>
    );
}
