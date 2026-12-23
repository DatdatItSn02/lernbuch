// Phần dùng chung của Ngữ pháp, Bài tập, Động từ: nút dạng liên kết, ô lọc, thanh tiến độ nhỏ, đường quay lại.
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { kemVe } from '../../lib/duongVe';

const NUT = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-4 py-2 text-center font-semibold transition-colors duration-200';
/** Việc chính của màn: màu mơ (DESIGN.md, luật 1 từ 23/12/2026). */
export const LOP_NUT_CHINH = `${NUT} bg-nhan font-bold text-on-nhan hover:bg-nhan-strong`;
export const LOP_NUT_PHU = `${NUT} border border-line-strong hover:bg-sunken`;
/** Ô lọc (đợt 11: chữ nhật bo góc, không còn viên tròn). */
export const LOP_CHIP = (on: boolean) =>
    `flex min-h-11 items-center gap-1.5 rounded-md border px-3 text-label font-semibold transition-colors duration-200 ${
        on ? 'border-tim bg-tim-tint text-ink' : 'border-line text-ink-2 hover:border-line-strong hover:text-ink'
    }`;

type PropsNutLink = {
    to: string;
    chinh?: boolean;
    children: ReactNode;
    className?: string;
    /** Đợt 27e: đường của bài đang học, đi theo địa chỉ của màn kế (?ve=) để nút quay lại ở đó về đúng bước này. */
    ve?: string;
    /** Đường của màn đang mở, chỉ nằm trong lịch sử (không hiện trên địa chỉ). */
    tu?: string;
};

export function NutLink({ to, chinh = false, children, className = '', ve, tu = ve }: PropsNutLink) {
    return (
        <Link to={kemVe(to, ve)} state={tu ? { tu } : undefined} className={`${chinh ? LOP_NUT_CHINH : LOP_NUT_PHU} ${className}`}>
            {children}
        </Link>
    );
}

/** Thanh tiến độ nhỏ (đã thuộc / tổng); trình đọc màn hình đọc câu kèm theo. */
export function ThanhNho({ done, n, nhan }: { done: number; n: number; nhan: string }) {
    const pct = n > 0 ? Math.round((done / n) * 100) : 0;
    return (
        <span role="img" aria-label={nhan} className="inline-block h-1.5 w-16 shrink-0 overflow-hidden rounded-sm bg-line align-middle">
            <span className="block h-full bg-nhan-strong" style={{ width: `${pct}%` }} />
        </span>
    );
}

export { duongVe } from '../../lib/duongVe';
