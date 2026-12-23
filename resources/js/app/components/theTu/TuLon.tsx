import type { CSSProperties } from 'react';
import type { TheTomTat } from '../../lib/noiDung';
import { TuDuc } from '../Article';

const CO = {
    the: 'text-[clamp(1.375rem,100cqi/var(--n)/0.6,2rem*var(--type-scale))] min-[56rem]:text-[clamp(1.375rem,100cqi/var(--n)/0.6,2.5rem*var(--type-scale))]',
    hoc: 'text-[clamp(1.5rem,100cqi/var(--n)/0.58,2.875rem*var(--type-scale))] md:text-[clamp(1.5rem,100cqi/var(--n)/0.58,3.5rem*var(--type-scale))]',
};
/** Cả mạo từ lẫn từ ngắn hơn chừng này chữ cái thì nằm chung một dòng ở thẻ học. */
const MOT_DONG = 18;

/**
 * Từ viết lớn ở trang thẻ và ở thẻ học. Cỡ chữ co theo bề ngang khung (khối chứa phải có lớp @container) để chữ dài nhất nằm trọn một
 * dòng, khoảng 0,6 em mỗi chữ cái; quá dài mới ngắt theo vần. Cả câu (Giao tiếp) thì dùng cỡ tiêu đề.
 */
export function TuLon({ the, co, the_ = 'h1' }: { the: Pick<TheTomTat, 'article' | 'word' | 'front'>; co: keyof typeof CO; the_?: 'h1' | 'p' }) {
    const The = the_;
    const n = co === 'hoc' && the.front.length <= MOT_DONG ? the.front.length : Math.max(...the.front.split(/[\s-]+/).map((x) => x.length));
    return (
        <The
            lang="de"
            style={{ '--n': n } as CSSProperties}
            className={`font-display leading-[1.12] font-extrabold tracking-[-0.025em] text-balance break-words hyphens-auto ${the.front.length > 30 ? 'text-headline' : CO[co]}`}
        >
            <TuDuc the={the} />
        </The>
    );
}
