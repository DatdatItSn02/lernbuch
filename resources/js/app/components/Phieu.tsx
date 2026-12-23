import { X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { rung } from '../lib/rung';
import { giamChuyenDong } from '../lib/chang';
import { t } from '../i18n';

/** Kéo đầu phiếu xuống quá ngần này (px) thì đóng. */
const KEO_DONG = 110;
/** Vuốt nhanh hơn ngần này (px mỗi ms), dù chưa đủ xa, cũng đóng. */
const VUOT_NHANH = 0.6;
/** Thời gian phiếu trượt ra (khớp .lb-phieu[data-ra] ở app.css). */
const MS_RA = 260;
const NHAN_TIEU_DIEM = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex="0"]';

const NguCanhDong = createContext<() => void>(() => {});

/** Hàm đóng phiếu đang mở (có chuyển động), cho thành phần nằm trong phiếu. */
export const useDongPhieu = () => useContext(NguCanhDong);

type Props = {
    tieuDe: ReactNode;
    /** Tiếng của tiêu đề khi khác tiếng giao diện (vd từ tiếng Đức). */
    langTieuDe?: string;
    /** Gọi khi phiếu đã đóng hẳn (sau chuyển động); nơi mở gỡ phiếu khỏi màn. */
    onDong: () => void;
    /** Nút đã mở phiếu, để trả tiêu điểm về; không đưa thì về phần tử đang có tiêu điểm lúc mở. */
    nut?: RefObject<HTMLElement | null>;
    children: ReactNode;
    className?: string;
};

/**
 * Phiếu (giao diện L, đợt 27k): hộp thoại cho mọi menu ẩn. Điện thoại: trượt từ dưới lên, kéo đầu phiếu xuống hoặc bấm nền mờ để
 * đóng. Từ md: hộp nhỏ giữa màn. Mở thì tiêu điểm vào nút Đóng (hoặc ô nhập mà nội dung tự chọn), Tab quay vòng trong phiếu, Esc
 * đóng, đóng thì trả tiêu điểm về nút mở.
 */
export function Phieu({ tieuDe, langTieuDe, onDong, nut, children, className = '' }: Props) {
    const id = useId();
    const hop = useRef<HTMLDivElement>(null);
    const nutDong = useRef<HTMLButtonElement>(null);
    const nen = useRef<HTMLDivElement>(null);
    const keo = useRef<{ y: number; luc: number; dy: number } | null>(null);
    const hen = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const [ra, setRa] = useState(false);
    const goiDong = useRef(onDong);
    useEffect(() => {
        goiDong.current = onDong;
    });

    const dong = useCallback(() => {
        if (hen.current !== undefined) return;
        if (giamChuyenDong()) return goiDong.current();
        setRa(true);
        hen.current = setTimeout(() => goiDong.current(), MS_RA);
    }, []);

    useEffect(() => {
        const dangCo = document.activeElement as HTMLElement | null;
        const truoc = hop.current?.contains(dangCo) ? null : dangCo;
        const nutMo = nut?.current ?? null;
        // Nội dung đã tự nhận tiêu điểm (form mở ra để gõ ngay) thì để yên
        if (!hop.current?.contains(document.activeElement)) nutDong.current?.focus({ preventScroll: true });
        rung('mo');
        const phim = (e: globalThis.KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            e.preventDefault();
            dong();
        };
        document.addEventListener('keydown', phim);
        return () => {
            document.removeEventListener('keydown', phim);
            clearTimeout(hen.current);
            hen.current = undefined;
            const ve = nutMo ?? truoc;
            if (ve?.isConnected) ve.focus({ preventScroll: true });
        };
    }, [dong, nut]);

    // Tab quay vòng trong phiếu
    const phimTab = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.key !== 'Tab') return;
        const ds = [...(hop.current?.querySelectorAll<HTMLElement>(NHAN_TIEU_DIEM) ?? [])];
        const dau = ds[0];
        const cuoi = ds[ds.length - 1];
        if (!dau || !cuoi) return;
        if (e.shiftKey && document.activeElement === dau) {
            e.preventDefault();
            cuoi.focus();
        } else if (!e.shiftKey && document.activeElement === cuoi) {
            e.preventDefault();
            dau.focus();
        }
    };

    const batKeo = (e: PointerEvent<HTMLDivElement>) => {
        const rong = typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 48rem)').matches;
        if (rong || (e.target as Element).closest('button')) return;
        keo.current = { y: e.clientY, luc: e.timeStamp, dy: 0 };
        hop.current?.setAttribute('data-keo', '');
        e.currentTarget.setPointerCapture?.(e.pointerId);
    };
    const dangKeo = (e: PointerEvent<HTMLDivElement>) => {
        if (!keo.current || !hop.current) return;
        const dy = Math.max(0, e.clientY - keo.current.y);
        keo.current.dy = dy;
        hop.current.style.translate = `0 ${dy}px`;
        if (nen.current) nen.current.style.opacity = String(1 - Math.min(0.9, dy / 420));
    };
    const thaKeo = (e: PointerEvent<HTMLDivElement>) => {
        const k = keo.current;
        keo.current = null;
        if (!k || !hop.current) return;
        hop.current.removeAttribute('data-keo');
        hop.current.style.translate = '';
        if (nen.current) nen.current.style.opacity = '';
        const nhanh = e.type === 'pointerup' && k.dy > 24 && k.dy / Math.max(1, e.timeStamp - k.luc) > VUOT_NHANH;
        if (k.dy > KEO_DONG || nhanh) dong();
    };

    return createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6 print:hidden" onKeyDown={phimTab}>
            <div ref={nen} aria-hidden="true" data-ra={ra ? '' : undefined} onClick={dong} className="lb-phieu-nen absolute inset-0 touch-none bg-[oklch(16%_0.02_268/0.5)]" />
            <div
                ref={hop}
                role="dialog"
                aria-modal="true"
                aria-labelledby={id}
                data-phieu
                data-ra={ra ? '' : undefined}
                className={`lb-phieu relative flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-t-lg bg-sheet text-ink shadow-raised md:max-h-[80dvh] md:max-w-[26.25rem] md:rounded-lg ${className}`}
            >
                <div
                    data-dau-phieu
                    onPointerDown={batKeo}
                    onPointerMove={dangKeo}
                    onPointerUp={thaKeo}
                    onPointerCancel={thaKeo}
                    className="shrink-0 cursor-grab touch-none pb-1 md:cursor-default md:pt-2"
                >
                    <span aria-hidden="true" className="mx-auto mt-2 mb-1 block h-[5px] w-10 rounded-sm bg-line-strong/50 md:hidden" />
                    <div className="flex items-center justify-between gap-3 pr-2 pl-5">
                        <h2 id={id} lang={langTieuDe} className="min-w-0 text-title font-bold break-words">
                            {tieuDe}
                        </h2>
                        <button ref={nutDong} type="button" onClick={dong} aria-label={t('chung.dong')} className="grid size-11 shrink-0 place-items-center rounded-md text-ink-2 hover:bg-sunken hover:text-ink">
                            <X size={20} aria-hidden="true" />
                        </button>
                    </div>
                </div>
                <div data-cuon className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-[calc(1.375rem+env(safe-area-inset-bottom))]">
                    <NguCanhDong value={dong}>{children}</NguCanhDong>
                </div>
            </div>
        </div>,
        document.body,
    );
}
