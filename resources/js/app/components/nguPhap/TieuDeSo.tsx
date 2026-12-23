import type { ReactNode } from 'react';

/** Tiêu đề một phần của bài ngữ pháp (đợt 27): ô vuông có số, cùng số ở dải mục lục đầu bài. */
export function TieuDeSo({
    so,
    cap = 2,
    id,
    lang,
    className = '',
    children,
}: {
    so: number;
    cap?: 2 | 3;
    id?: string;
    lang?: string;
    className?: string;
    children: ReactNode;
}) {
    const The = cap === 2 ? 'h2' : 'h3';
    return (
        <The id={id} lang={lang} className={`flex scroll-mt-20 items-start gap-3 text-title leading-snug font-bold ${className}`}>
            <OSo so={so} className="size-8.5 rounded-[9px] bg-tim text-title text-on-tim" />
            <span className="min-w-0 pt-[3px] break-words">{children}</span>
        </The>
    );
}

/** Ô vuông có số, chỉ để nhìn: thứ tự đã có ở cấp tiêu đề, danh sách có số. */
export function OSo({ so, className = '' }: { so: number; className?: string }) {
    return (
        <span aria-hidden="true" className={`grid shrink-0 place-items-center font-display leading-none font-bold tabular-nums ${className}`}>
            {so}
        </span>
    );
}
