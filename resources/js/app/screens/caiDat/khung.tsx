// Giao diện L, đợt 27h (docs/viec-giao-dien-l-dot-27.md mục 8): các mảnh dùng chung của trang Cài đặt.
import { Check, ChevronRight, type LucideIcon } from 'lucide-react';
import { createContext, useContext, useId, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { canPersist } from '../../state/store';
import { laKhachChung, useTaiKhoan } from '../../state/taiKhoan';
import { useDuongNay } from '../../lib/duongVe';
import { t } from '../../i18n';

/** Cấp tiêu đề của một mục: điện thoại, tên nhóm là h1 nên mục là h2; máy tính, "Cài đặt" là h1, tên nhóm là h2 nên mục là h3. */
export const CapMuc = createContext<2 | 3>(2);

export const LOP_O = 'min-w-0 rounded-lg border border-line bg-sheet p-4 md:px-5';
/** Tên của một ô mà cả ô là một nhóm chọn (legend nằm trong ô chứ không đè lên viền); phần sau nó cần clear-both. */
export const LOP_LEGEND = 'float-left mb-3 w-full text-title leading-tight font-bold';
export const LOP_NUT = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-line-strong px-4 font-semibold hover:bg-sunken disabled:opacity-60';
export const LOP_NHAP = 'mt-1.5 block min-h-11 w-full rounded-md border border-line-strong bg-sheet px-3 py-2 text-body';

/** Một mục của nhóm: ô bo góc có tiêu đề. anTen: tiêu đề trùng tên nhóm ở ngay trên nên chỉ cho trình đọc màn hình. */
export function OMuc({ ten, moTa, anTen = false, children }: { ten: string; moTa?: string; anTen?: boolean; children?: ReactNode }) {
    const id = useId();
    const The = useContext(CapMuc) === 3 ? 'h3' : 'h2';
    return (
        <section aria-labelledby={id} className={LOP_O}>
            <The id={id} className={anTen ? 'sr-only' : 'text-title leading-tight font-bold'}>
                {ten}
            </The>
            {moTa && <p className={`text-label text-ink-2 ${anTen ? '' : 'mt-1'}`}>{moTa}</p>}
            {children}
        </section>
    );
}

/** Một dòng dẫn sang màn khác, cả dòng bấm được. */
export function DongLink({ to, icon: Hinh, children }: { to: string; icon: LucideIcon; children: ReactNode }) {
    const tu = useDuongNay();
    return (
        <Link to={to} state={{ tu }} className="lb-hang -mx-2 flex min-h-13 items-center gap-3 rounded-md px-2 font-semibold hover:bg-sunken">
            <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-tim-tint">
                <Hinh size={18} />
            </span>
            <span className="min-w-0 flex-1 break-words">{children}</span>
            <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-line-strong" />
        </Link>
    );
}

/** Có tài khoản riêng: cài đặt lưu theo tài khoản. Khách xem thử dùng chung một tài khoản nên cài đặt chỉ nằm trên trình duyệt. */
export function useTheoTaiKhoan(): boolean {
    const { trangThai, toi } = useTaiKhoan();
    return trangThai === 'xong' && toi !== null && !laKhachChung(toi);
}

/** Kết quả lưu hồ sơ (mục tiêu, trình độ), khi khác với kết quả lưu cài đặt. */
export type Tin = { loai: 'xong' | 'loi'; chu: string };

/**
 * Dòng cuối nhóm: đã lưu chưa, và lưu ở đâu. Mọi thứ tự lưu nên bình thường dòng này nằm yên ở cuối; lưu hỏng thì thành thanh báo
 * dính ở đáy màn, vì người dùng có thể đang đứng ở đầu trang.
 */
export function DongLuu({ tin = null }: { tin?: Tin | null }) {
    const { luu } = useTaiKhoan();
    const theoTaiKhoan = useTheoTaiKhoan();
    const [luuDuoc] = useState(canPersist);
    if (!theoTaiKhoan && !luuDuoc) {
        return (
            <p role="alert" className={LOP_HONG}>
                {t('caiDat.biChanLuu')}
            </p>
        );
    }
    const loi = tin?.loai === 'loi' ? tin.chu : theoTaiKhoan && luu === 'loi' ? t('caiDat.luuLoi') : null;
    const xong = tin?.loai === 'xong' ? tin.chu : theoTaiKhoan && luu === 'da-luu' ? t('caiDat.daLuu') : null;
    return (
        <div role="status" className={loi ? LOP_HONG : 'flex items-start gap-2 px-1 text-label text-ink-2'}>
            {loi ?? (
                <>
                    {xong && <Check size={18} aria-hidden="true" className="lb-nay shrink-0 text-success-ink" />}
                    <p>
                        {theoTaiKhoan && luu === 'dang-luu' ? <span>{t('caiDat.dangLuu')}</span> : xong && <span>{xong}</span>}{' '}
                        <span>{t(theoTaiKhoan ? 'caiDat.luuTheoTaiKhoan' : 'caiDat.luuTrenTrinhDuyet')}</span>
                    </p>
                </>
            )}
        </div>
    );
}
const LOP_HONG = 'sticky bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-10 rounded-md border border-danger bg-danger-tint px-4 py-3 font-semibold text-danger-ink shadow-raised md:bottom-4';
