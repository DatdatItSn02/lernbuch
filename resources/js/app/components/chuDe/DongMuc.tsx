import { Check, ChevronRight, Lock } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { Link } from 'react-router';

export type KieuDong = 'thuong' | 'tiep' | 'dang' | 'xong' | 'khoa';

/** Ô nhỏ đầu dòng: chữ cái, số hay hình. */
const CHU_O: Record<KieuDong, string> = { thuong: 'text-ink-2', tiep: 'text-pen', dang: 'text-pen', xong: 'text-success-ink', khoa: 'text-ink-2' };
/** Còn khung (danh sách Đề luyện, thư viện). */
const MAU_O: Record<KieuDong, string> = { thuong: 'bg-sunken', tiep: 'bg-nhan text-on-nhan', dang: 'bg-nhan text-on-nhan', xong: 'bg-gp-meo-nen text-success-ink', khoa: 'bg-sunken text-ink-2' };

type Props = Omit<ComponentProps<'li'>, 'children' | 'title'> & {
    /** Chữ, số hay hình trong ô đầu dòng. */
    chu: ReactNode;
    ten: ReactNode;
    /** Tiếng của tên khi khác tiếng giao diện. */
    langTen?: string;
    /** Chữ hiện khi rê chuột. */
    title?: string;
    /** Phần đọc thêm sau tên, chỉ cho trình đọc màn hình. */
    doc?: string;
    to: string;
    state?: object;
    /** tiep: nên làm lúc này (viền đậm, ô màu mơ). dang: chỉ ô màu mơ (nút học nằm ở khối đầu trang). xong: ô xanh và dấu tích. khoa: ổ khoá. */
    kieu?: KieuDong;
    /** Dòng còn viền và ô màu; mặc định chỉ có chữ và kí hiệu (người dùng 30/12). */
    khung?: boolean;
    /** Danh sách dài: dòng thấp lại. */
    thap?: boolean;
    /** Danh sách rất dài (28/12): ô đầu dòng nhỏ lại. */
    gon?: boolean;
    /** Dòng thứ hai dưới tên. */
    duoi?: ReactNode;
    /** 0 đến 1; chưa học gì thì không vẽ thanh rỗng. */
    tienDo?: number;
    /** Kết quả cuối dòng ("12/42", "16/20"); không có thì chỉ có mũi tên. */
    cuoi?: ReactNode;
    /** Nút học của dòng nên làm lúc này. */
    nut?: { to: string; chu: string; nhan: string; state?: object };
    /** Nút thêm sau cùng (xoá), bấm riêng được. */
    sau?: ReactNode;
};

/** Một dòng của danh sách học (đợt 27g, dùng chung từ 27i): bấm chỗ nào trên dòng cũng mở. */
export function DongMuc({ chu, ten, langTen, title, doc, to, state, kieu = 'thuong', khung = false, thap = false, gon = false, duoi, tienDo, cuoi, nut, sau, className = '', ...li }: Props) {
    return (
        <li
            {...li}
            className={`relative flex items-center rounded-md transition-colors duration-200 has-[a:active]:bg-sunken ${gon ? 'min-h-12 py-0.5' : `py-1 ${thap || !khung ? 'min-h-12' : 'min-h-[3.875rem]'}`} ${
                khung ? `gap-3 border bg-sheet pr-2.5 pl-3 ${kieu === 'tiep' ? 'border-ink shadow-raised' : 'border-line hover:border-line-strong'}` : 'gap-2.5 hover:text-pen'
            } ${className}`}
        >
            <span aria-hidden="true" className={`grid shrink-0 font-display font-extrabold tabular-nums ${khung ? `place-items-center rounded-sm ${gon ? 'size-8 text-label' : 'size-9'} ${MAU_O[kieu]}` : `min-w-6 justify-items-start ${CHU_O[kieu]}`}`}>
                {chu}
            </span>
            <span className="min-w-0 flex-1">
                {/* after: phủ cả dòng để bấm chỗ nào cũng mở */}
                <Link
                    to={to}
                    state={state}
                    title={title}
                    className={`lb-yen block leading-tight break-words hyphens-auto after:absolute after:inset-0 after:content-[''] ${kieu === 'khoa' ? 'font-semibold text-ink-2' : 'font-bold'}`}
                >
                    <span lang={langTen}>{ten}</span>
                    {doc && <span className="sr-only">, {doc}</span>}
                </Link>
                {duoi}
                {!!tienDo && kieu !== 'khoa' && (
                    <span aria-hidden="true" className="mt-1.5 block h-[5px] max-w-37 overflow-hidden rounded-sm bg-line">
                        <span className="block h-full rounded-sm bg-nhan-strong" style={{ width: `${Math.max(0, Math.min(1, tienDo)) * 100}%` }} />
                    </span>
                )}
            </span>
            {nut ? (
                <Link
                    to={nut.to}
                    state={nut.state ?? state}
                    aria-label={nut.nhan}
                    className="relative z-[1] inline-flex min-h-11 shrink-0 items-center justify-center rounded-md bg-nhan px-3.5 text-label font-bold md:min-h-9 text-on-nhan transition-colors duration-200 hover:bg-nhan-strong"
                >
                    {nut.chu}
                </Link>
            ) : kieu === 'khoa' ? (
                <Lock size={18} aria-hidden="true" className="mr-1 shrink-0 text-ink-2" />
            ) : (
                <span aria-hidden="true" className="flex shrink-0 items-center gap-1.5 text-label font-bold text-ink-2 tabular-nums">
                    {cuoi}
                    {kieu === 'xong' ? (
                        khung ? (
                            <span className="grid size-7 shrink-0 place-items-center rounded-sm bg-gp-meo-nen text-success-ink">
                                <Check size={16} strokeWidth={3} />
                            </span>
                        ) : (
                            <Check size={20} strokeWidth={3} className="text-success-ink" />
                        )
                    ) : (
                        <ChevronRight size={18} className="text-line-strong" />
                    )}
                </span>
            )}
            {sau && <span className="relative z-[1] shrink-0">{sau}</span>}
        </li>
    );
}
