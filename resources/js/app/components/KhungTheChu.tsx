import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { t } from '../i18n';

/** Bề rộng thẻ (px) khi khung đủ chỗ. */
const RONG_THE = 352;

export type ChoThe = { tren: number; trai: number };

/** Chỗ đặt thẻ ngay dưới một chữ, không lòi ra mép phải của khung chứa câu. */
export function choDuoi(chu: HTMLElement): ChoThe {
    const khung = chu.offsetParent instanceof HTMLElement ? chu.offsetParent.clientWidth : 0;
    return { tren: chu.offsetTop + chu.offsetHeight + 6, trai: Math.max(0, Math.min(chu.offsetLeft, khung - Math.min(khung, RONG_THE))) };
}

/** Khung tối của thẻ nghĩa nổi dưới chữ. Đóng khi bấm ra ngoài thẻ và ngoài câu (nhom), Esc, đổi cỡ màn, cuộn quá 80px. doi: nội dung vừa đổi cỡ. */
export function KhungTheChu({
    id,
    ten,
    cho,
    nhom,
    onDong,
    doi,
    children,
}: {
    id: string;
    ten: string;
    cho: ChoThe;
    nhom: RefObject<HTMLElement | null>;
    onDong: (veChu: boolean) => void;
    doi?: unknown;
    children: ReactNode;
}) {
    const the = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const ngoai = (e: PointerEvent) => {
            const o = e.target as Node;
            if (!the.current?.contains(o) && !nhom.current?.contains(o)) onDong(false);
        };
        // Bắt trước các phím tắt của màn (Esc của Chép chính tả là gõ lại)
        const phim = (e: globalThis.KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            e.stopPropagation();
            onDong(true);
        };
        const doiCo = () => onDong(false);
        document.addEventListener('pointerdown', ngoai);
        document.addEventListener('keydown', phim, true);
        window.addEventListener('resize', doiCo);
        return () => {
            document.removeEventListener('pointerdown', ngoai);
            document.removeEventListener('keydown', phim, true);
            window.removeEventListener('resize', doiCo);
        };
    }, [nhom, onDong]);

    // Thẻ nằm thấp quá mép màn thì cuộn vừa đủ thấy; sau đó người học cuộn quá 80px thì đóng
    useEffect(() => {
        the.current?.scrollIntoView?.({ block: 'nearest' });
        const luc = window.scrollY;
        const cuon = () => Math.abs(window.scrollY - luc) > 80 && onDong(false);
        window.addEventListener('scroll', cuon, { passive: true });
        return () => window.removeEventListener('scroll', cuon);
    }, [doi, onDong]);

    return (
        <div
            ref={the}
            id={id}
            role="region"
            aria-label={ten}
            style={{ top: cho.tren, left: cho.trai, width: `min(100%, ${RONG_THE}px)` }}
            className="absolute z-10 scroll-mt-20 scroll-mb-24 rounded-lg bg-box px-4 pt-3 pb-4 font-sans text-body font-normal text-on-box shadow-raised"
        >
            <button
                type="button"
                onClick={() => onDong(true)}
                aria-label={t('theTu.traChuDong')}
                className="float-right -mt-1 -mr-2 flex size-11 items-center justify-center rounded-md text-on-box/80 hover:bg-on-box/10 hover:text-on-box"
            >
                <X size={18} aria-hidden="true" />
            </button>
            {children}
        </div>
    );
}
