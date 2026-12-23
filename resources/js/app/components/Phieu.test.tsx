import { act, fireEvent, render, screen } from '@testing-library/react';
import { useRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Phieu, useDongPhieu } from './Phieu';

// Đợt 27k (docs/viec-giao-dien-l-dot-27.md mục 14, việc 3): phiếu trượt từ dưới lên dùng chung.
function NutXong() {
    const dong = useDongPhieu();
    return <button onClick={dong}>Xong</button>;
}
function Thu({ coNut = true }: { coNut?: boolean }) {
    const [mo, setMo] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);
    return (
        <>
            <button ref={nut} onClick={() => setMo(true)}>
                Mở
            </button>
            {mo && (
                <Phieu tieuDe="Trình độ" onDong={() => setMo(false)} nut={coNut ? nut : undefined}>
                    <a href="#a">A1</a>
                    <NutXong />
                </Phieu>
            )}
        </>
    );
}
const mo = (coNut = true) => {
    render(<Thu coNut={coNut} />);
    const nut = screen.getByRole('button', { name: 'Mở' });
    nut.focus();
    fireEvent.click(nut);
    return screen.getByRole('dialog', { name: 'Trình độ' });
};
/** Máy có chuyển động; rong: màn từ md trở lên. */
const coChuyenDong = (rong = false) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: rong && q.includes('min-width') }));
const dau = () => document.querySelector('[data-dau-phieu]') as HTMLElement;
/** jsdom không có PointerEvent đầy đủ: sự kiện chuột mang tên pointer, có toạ độ và giờ (giờ 0 thì React thay bằng giờ thật). */
const tro = (el: Element, ten: string, y: number, luc: number) => {
    const e = new MouseEvent(ten, { bubbles: true, clientY: y });
    Object.defineProperty(e, 'timeStamp', { value: luc });
    fireEvent(el, e);
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Phieu', () => {
    it('mở: hộp thoại có tên, aria-modal, tiêu điểm vào nút Đóng; bấm Đóng thì gỡ và tiêu điểm về nút mở', () => {
        const hop = mo();
        expect(hop.getAttribute('aria-modal')).toBe('true');
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Đóng' }));
        fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Mở' }));
    });

    it('Esc, bấm nền mờ và nút bên trong đều đóng; không đưa nút mở thì tiêu điểm về chỗ cũ', () => {
        mo(false);
        fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Mở' }));
        fireEvent.click(screen.getByRole('button', { name: 'Mở' }));
        fireEvent.click(document.querySelector('.lb-phieu-nen')!);
        expect(screen.queryByRole('dialog')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Mở' }));
        fireEvent.click(screen.getByRole('button', { name: 'Xong' }));
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('Tab quay vòng trong phiếu', () => {
        const hop = mo();
        const xong = screen.getByRole('button', { name: 'Xong' });
        xong.focus();
        fireEvent.keyDown(xong, { key: 'Tab' });
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Đóng' }));
        fireEvent.keyDown(document.activeElement!, { key: 'Tab', shiftKey: true });
        expect(document.activeElement).toBe(xong);
        expect(hop.contains(document.activeElement)).toBe(true);
    });

    it('máy có chuyển động: đóng thì trượt ra trước rồi mới gỡ; bấm Đóng hai lần chỉ đóng một lần', () => {
        coChuyenDong();
        const hop = mo();
        fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
        fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
        expect(hop.hasAttribute('data-ra')).toBe(true);
        expect(screen.queryByRole('dialog')).not.toBeNull();
        act(() => void vi.advanceTimersByTime(300));
        expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('kéo đầu phiếu: ít thì bật lại, quá 110px thì đóng, vuốt nhanh cũng đóng', () => {
        coChuyenDong();
        const hop = mo();
        tro(dau(), 'pointerdown', 100, 10);
        tro(dau(), 'pointermove', 160, 400);
        expect(hop.style.translate).toMatch(/^0(px)? 60px$/);
        expect(hop.hasAttribute('data-keo')).toBe(true);
        tro(dau(), 'pointerup', 160, 500);
        expect(hop.style.translate).toBe('');
        expect(hop.hasAttribute('data-ra')).toBe(false);
        // kéo lên không đẩy phiếu lên khỏi mép
        tro(dau(), 'pointerdown', 100, 1000);
        tro(dau(), 'pointermove', 40, 1100);
        expect(hop.style.translate).toMatch(/^0(px)?( 0px)?$/);
        tro(dau(), 'pointerup', 40, 1200);
        // vuốt nhanh 60px trong 50ms
        tro(dau(), 'pointerdown', 100, 2000);
        tro(dau(), 'pointermove', 160, 2040);
        tro(dau(), 'pointerup', 160, 2050);
        expect(hop.hasAttribute('data-ra')).toBe(true);
        act(() => void vi.advanceTimersByTime(300));
        expect(screen.queryByRole('dialog')).toBeNull();

        fireEvent.click(screen.getByRole('button', { name: 'Mở' }));
        tro(dau(), 'pointerdown', 100, 3000);
        tro(dau(), 'pointermove', 250, 4000);
        tro(dau(), 'pointerup', 250, 4100);
        expect(screen.getByRole('dialog').hasAttribute('data-ra')).toBe(true);
    });

    it('kéo bị hệ điều hành ngắt (pointercancel) khi mới kéo ít thì bật lại; màn rộng thì không kéo được', () => {
        coChuyenDong();
        const hop = mo();
        tro(dau(), 'pointerdown', 100, 10);
        tro(dau(), 'pointermove', 170, 20);
        tro(dau(), 'pointercancel', 170, 30);
        expect(hop.hasAttribute('data-ra')).toBe(false);
        coChuyenDong(true);
        tro(dau(), 'pointerdown', 100, 100);
        tro(dau(), 'pointermove', 400, 200);
        expect(hop.style.translate).toBe('');
    });
});
