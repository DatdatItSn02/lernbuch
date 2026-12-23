import { act, fireEvent, render } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVuotNgang } from './vuot';

// Đợt 27f: vuốt ngang để sang thẻ trước, thẻ sau. Chỉ cho ngón tay; kéo dọc là cuộn trang; hết thẻ thì khối ghì tay rồi bật lại.

const truoc = vi.fn();
const sau = vi.fn();

function Khoi({ coTruoc = true, coSau = true, bat = true }: { coTruoc?: boolean; coSau?: boolean; bat?: boolean }) {
    const khoi = useRef<HTMLDivElement>(null);
    useVuotNgang(khoi, { truoc: coTruoc ? truoc : null, sau: coSau ? sau : null, bat });
    return (
        <div ref={khoi} data-testid="khoi">
            <p>chữ</p>
            <textarea />
            <div data-testid="cuon" style={{ overflowX: 'auto' }}>
                bảng rộng
            </div>
        </div>
    );
}
const khoi = (r: ReturnType<typeof render>) => r.getByTestId('khoi');

/** Một cú kéo: chạm ở (x, y), đi dx, dy trong ms mili giây. */
function keo(o: Element, { x = 300, y = 300, dx = 0, dy = 0, ms = 400, loai = 'touch', cuoi = 'pointerUp' as 'pointerUp' | 'pointerCancel' }) {
    const chung = { pointerId: 7, pointerType: loai, isPrimary: true, bubbles: true };
    const luc = (e: Event, t: number) => Object.defineProperty(e, 'timeStamp', { value: t });
    const ban = (ten: string, cx: number, cy: number, t: number) => {
        const e = new PointerEvent(ten, { ...chung, clientX: cx, clientY: cy });
        luc(e, t);
        act(() => void o.dispatchEvent(e));
    };
    ban('pointerdown', x, y, 1000);
    ban('pointermove', x + dx / 2, y + dy / 2, 1000 + ms / 2);
    ban('pointermove', x + dx, y + dy, 1000 + ms);
    ban(cuoi === 'pointerUp' ? 'pointerup' : 'pointercancel', x + dx, y + dy, 1000 + ms);
}

beforeEach(() => {
    vi.useFakeTimers();
    truoc.mockClear();
    sau.mockClear();
    Object.defineProperty(window, 'innerWidth', { value: 400, configurable: true });
});
afterEach(() => vi.useRealTimers());

describe('useVuotNgang', () => {
    it('kéo sang trái đủ xa thì sang mục sau, sang phải thì về mục trước', () => {
        const r = render(<Khoi />);
        keo(khoi(r), { dx: -120 });
        vi.runAllTimers();
        expect(sau).toHaveBeenCalledOnce();
        expect(truoc).not.toHaveBeenCalled();
        r.unmount();
        const r2 = render(<Khoi />);
        keo(khoi(r2), { x: 100, dx: 130 });
        vi.runAllTimers();
        expect(truoc).toHaveBeenCalledOnce();
    });

    it('khối đi theo ngón tay; kéo chậm chưa đủ xa thì bật lại; vuốt nhanh thì ngắn cũng sang', () => {
        const r = render(<Khoi />);
        const o = khoi(r);
        const chung = { pointerId: 7, pointerType: 'touch', isPrimary: true };
        fireEvent.pointerDown(o, { ...chung, clientX: 300, clientY: 300 });
        fireEvent.pointerMove(o, { ...chung, clientX: 250, clientY: 302 });
        expect(o.style.translate).toBe('-50px');
        fireEvent.pointerCancel(o, { ...chung, clientX: 250, clientY: 302 });
        expect(o.style.translate).toBe('');

        keo(o, { dx: -60, ms: 600 });
        vi.runAllTimers();
        expect(sau).not.toHaveBeenCalled();
        expect(o.style.translate).toBe('');
        keo(o, { dx: -60, ms: 80 });
        vi.runAllTimers();
        expect(sau).toHaveBeenCalledOnce();
    });

    it('không có mục ở phía đó thì khối ghì tay và không gọi gì', () => {
        const r = render(<Khoi coSau={false} />);
        const o = khoi(r);
        const chung = { pointerId: 7, pointerType: 'touch', isPrimary: true };
        fireEvent.pointerDown(o, { ...chung, clientX: 300, clientY: 300 });
        fireEvent.pointerMove(o, { ...chung, clientX: 200, clientY: 300 });
        expect(Math.abs(parseFloat(o.style.translate))).toBeLessThan(30);
        fireEvent.pointerUp(o, { ...chung, clientX: 200, clientY: 300 });
        vi.runAllTimers();
        expect(truoc).not.toHaveBeenCalled();
        expect(o.style.translate).toBe('');
    });

    it.each([
        ['kéo dọc là cuộn trang', { dx: -30, dy: -160 }],
        ['kéo chéo nghiêng về dọc', { dx: -100, dy: -130 }],
        ['chuột', { dx: -150, loai: 'mouse' }],
        ['chạm bắt đầu sát mép màn (cử chỉ lùi của máy)', { x: 10, dx: 160 }],
        ['cử chỉ bị huỷ giữa chừng', { dx: -150, cuoi: 'pointerCancel' as const }],
    ])('không sang: %s', (_ten, cu) => {
        const r = render(<Khoi />);
        keo(khoi(r), cu);
        vi.runAllTimers();
        expect(sau).not.toHaveBeenCalled();
        expect(truoc).not.toHaveBeenCalled();
    });

    it('kéo trong ô nhập chữ hay trong phần tự cuộn ngang thì phần đó giữ cử chỉ', () => {
        const r = render(<Khoi />);
        keo(khoi(r).querySelector('textarea') as Element, { dx: -150 });
        const cuon = r.getByTestId('cuon');
        Object.defineProperty(cuon, 'scrollWidth', { value: 900 });
        Object.defineProperty(cuon, 'clientWidth', { value: 300 });
        keo(cuon, { dx: -150 });
        vi.runAllTimers();
        expect(sau).not.toHaveBeenCalled();
    });

    it('tắt (thẻ không thuộc chủ đề nào) thì không nghe cử chỉ', () => {
        const r = render(<Khoi bat={false} />);
        keo(khoi(r), { dx: -150 });
        vi.runAllTimers();
        expect(sau).not.toHaveBeenCalled();
    });
});
