import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, type To } from 'react-router';
import { t } from '../i18n';

/** Hàng sang trang (đợt 27g, dùng chung từ 27i): mũi tên, "2/5", mũi tên. Chỉ một trang thì không vẽ gì. */
export function PhanTrang({ trang, tong, den, state, className = '' }: { trang: number; tong: number; /** Địa chỉ của trang n. */ den: (n: number) => To; state?: unknown; className?: string }) {
    if (tong <= 1) return null;
    return (
        <nav aria-label={t('chuDe.phanTrang')} className={`flex items-center justify-center gap-1.5 font-bold tabular-nums ${className}`}>
            <NutTrang to={trang > 1 ? den(trang - 1) : null} state={state} chu={t('chuDe.trangTruoc')} Hinh={ChevronLeft} />
            <span aria-current="page" className="min-w-14 text-center">
                {t('chuDe.trangTrenTong', { trang, tong })}
            </span>
            <NutTrang to={trang < tong ? den(trang + 1) : null} state={state} chu={t('chuDe.trangSau')} Hinh={ChevronRight} />
        </nav>
    );
}

/** Nút sang trang: có trang để sang thì là link viền, hết trang thì mờ và không bấm được. */
function NutTrang({ to, state, chu, Hinh }: { to: To | null; state: unknown; chu: string; Hinh: typeof ChevronLeft }) {
    const lop = 'grid size-11 place-items-center rounded-md';
    if (!to) {
        return (
            <span aria-hidden="true" className={`${lop} opacity-30`}>
                <Hinh size={20} />
            </span>
        );
    }
    return (
        <Link to={to} state={state} aria-label={chu} className={`${lop} border-[1.5px] border-line-strong bg-sheet hover:bg-sunken`}>
            <Hinh size={20} aria-hidden="true" />
        </Link>
    );
}
