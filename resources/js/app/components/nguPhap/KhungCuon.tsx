import { useEffect, useRef, useState, type ReactNode } from 'react';
import { t } from '../../i18n';

/**
 * Khung của một bảng (đợt 27): bo góc, bảng rộng hơn khung thì cuộn ngang. Chỉ khi cuộn được mới nhận tiêu điểm (bàn phím cuộn bằng phím mũi tên)
 * và có vệt mờ ở mép phải báo còn cột bên đó; cuộn tới hết thì vệt mờ biến mất.
 */
export function KhungCuon({ lang, className = '', children }: { lang?: string; className?: string; children: ReactNode }) {
    const khung = useRef<HTMLDivElement>(null);
    const [cuon, setCuon] = useState<'khong' | 'con' | 'het'>('khong');

    useEffect(() => {
        const el = khung.current;
        if (!el) return;
        const xet = () => setCuon(el.scrollWidth <= el.clientWidth + 1 ? 'khong' : el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 ? 'het' : 'con');
        xet();
        el.addEventListener('scroll', xet, { passive: true });
        const xem = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(xet);
        xem?.observe(el);
        return () => {
            el.removeEventListener('scroll', xet);
            xem?.disconnect();
        };
    }, []);

    return (
        <div lang={lang} className={`relative mt-3.5 overflow-hidden rounded-[12px] border border-line bg-sheet first:mt-0 ${className}`}>
            <div
                ref={khung}
                data-khung-cuon
                className="overflow-x-auto overflow-y-hidden rounded-[11px]"
                {...(cuon === 'khong' ? {} : { tabIndex: 0, role: 'region', 'aria-label': t('nguPhap.bangCuon') })}
            >
                {children}
            </div>
            <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-0 right-0 w-9 bg-linear-to-l from-sheet to-transparent transition-opacity duration-200 ${cuon === 'con' ? 'opacity-100' : 'opacity-0'}`}
            />
        </div>
    );
}
