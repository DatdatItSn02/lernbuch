import { useEffect, useRef, type RefObject } from 'react';
import { giamChuyenDong } from './chang';
import { rung } from './rung';

/** Kéo ngang quá ngần này (px) thì sang; ít hơn mà nhanh hơn VUOT_NHANH (px mỗi ms) cũng sang. */
const KEO_SANG = 88;
const VUOT_NHANH = 0.5;
/** Chạm bắt đầu sát mép màn là cử chỉ lùi của máy, không phải của trang. */
const MEP = 24;
const MS_RA = 150;

const cuonNgangDuoc = (tu: EventTarget | null, goc: HTMLElement) => {
    for (let e = tu instanceof Element ? tu : null; e && e !== goc; e = e.parentElement) {
        if (e.scrollWidth > e.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(e).overflowX)) return true;
    }
    return false;
};

/**
 * Vuốt ngang để sang mục trước hay mục sau (đợt 27f): khối đi theo ngón tay, kéo đủ xa hay vuốt nhanh thì trượt ra và gọi hàm, không
 * thì bật lại; phía không còn mục thì khối ghì tay. Chỉ cho ngón tay; chuột và bàn phím đã có nút và phím mũi tên. Khối cần lớp
 * touch-pan-y để trình duyệt nhường chiều ngang.
 */
export function useVuotNgang(khoi: RefObject<HTMLElement | null>, { truoc, sau, bat = true }: { truoc?: (() => void) | null; sau?: (() => void) | null; bat?: boolean }) {
    const goi = useRef({ truoc, sau });
    useEffect(() => {
        goi.current = { truoc, sau };
    });
    useEffect(() => {
        const el = khoi.current;
        if (!el || !bat) return;
        let bd: { id: number; x: number; y: number; luc: number } | null = null;
        let ngang = false;
        let hen: ReturnType<typeof setTimeout> | undefined;
        const veCho = () => {
            el.style.transition = giamChuyenDong() ? '' : 'translate 320ms var(--ease-lo-xo), opacity 200ms';
            el.style.translate = '';
            el.style.opacity = '';
        };
        const xuong = (e: PointerEvent) => {
            if (e.pointerType !== 'touch' || !e.isPrimary || hen !== undefined) return;
            if (e.clientX < MEP || e.clientX > window.innerWidth - MEP) return;
            if ((e.target as Element).closest?.('input, textarea, select') || cuonNgangDuoc(e.target, el)) return;
            bd = { id: e.pointerId, x: e.clientX, y: e.clientY, luc: e.timeStamp };
            ngang = false;
        };
        const di = (e: PointerEvent) => {
            if (!bd || e.pointerId !== bd.id) return;
            const dx = e.clientX - bd.x;
            const dy = e.clientY - bd.y;
            if (!ngang) {
                if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) bd = null;
                else if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                    ngang = true;
                    el.setPointerCapture?.(e.pointerId);
                    el.style.transition = 'none';
                }
                if (!ngang) return;
            }
            const co = dx > 0 ? goi.current.truoc : goi.current.sau;
            const lech = co ? dx : dx * 0.22;
            el.style.translate = `${lech}px 0`;
            el.style.opacity = String(1 - Math.min(0.35, Math.abs(lech) / 700));
        };
        const tha = (e: PointerEvent) => {
            const b = bd;
            bd = null;
            if (!b || e.pointerId !== b.id || !ngang) return;
            ngang = false;
            const dx = e.clientX - b.x;
            const co = dx > 0 ? goi.current.truoc : goi.current.sau;
            const du = e.type === 'pointerup' && (Math.abs(dx) > KEO_SANG || (Math.abs(dx) > 32 && Math.abs(dx) / Math.max(1, e.timeStamp - b.luc) > VUOT_NHANH));
            if (!co || !du) return veCho();
            rung('cham');
            if (giamChuyenDong()) {
                veCho();
                return co();
            }
            el.style.transition = `translate ${MS_RA}ms ease-out, opacity ${MS_RA}ms`;
            el.style.translate = `${dx > 0 ? 60 : -60}% 0`;
            el.style.opacity = '0';
            hen = setTimeout(co, MS_RA);
        };
        const huy = () => {
            if (bd && ngang) veCho();
            bd = null;
            ngang = false;
        };
        el.addEventListener('pointerdown', xuong);
        el.addEventListener('pointermove', di);
        el.addEventListener('pointerup', tha);
        el.addEventListener('pointercancel', huy);
        return () => {
            clearTimeout(hen);
            el.removeEventListener('pointerdown', xuong);
            el.removeEventListener('pointermove', di);
            el.removeEventListener('pointerup', tha);
            el.removeEventListener('pointercancel', huy);
        };
    }, [khoi, bat]);
}
