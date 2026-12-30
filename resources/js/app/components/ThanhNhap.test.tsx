import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { useRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { O_GO_DUC, useNutNhap } from '../lib/banPhim';
import { DuoiO, ThanhNhap } from './ThanhNhap';

// Giao diện L, đợt 18a: thanh nhập trên bàn phím của máy chạm, hàng phím dưới ô của máy có chuột.

const cham = (co: boolean) => vi.stubGlobal('matchMedia', (q: string) => ({ matches: co && q.includes('coarse'), addEventListener() {}, removeEventListener() {} }));
afterEach(() => vi.unstubAllGlobals());

const thanh = () => document.querySelector<HTMLElement>('[data-thanh-nhap]');
const nutThanh = (ten: string) => within(thanh()!).getByRole('button', { name: ten });

function Man({ nut, haiO = false }: { nut?: () => void; haiO?: boolean }) {
    const [go, setGo] = useState('');
    const [khoa, setKhoa] = useState(false);
    const o = useRef<HTMLInputElement>(null);
    useNutNhap(nut && !khoa ? { nhan: 'Kiểm tra', onClick: nut } : null);
    return (
        <>
            <input aria-label="ô" ref={o} {...O_GO_DUC} value={go} readOnly={khoa} onChange={(e) => setGo(e.target.value)} />
            <DuoiO oRef={o} giaTri={go} khoa={khoa} />
            {haiO && <input aria-label="ô hai" {...O_GO_DUC} />}
            <input aria-label="tìm" />
            <button onClick={() => setKhoa(true)}>khoá</button>
            <ThanhNhap />
        </>
    );
}
const o = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'ô' });

describe('thanh nhập', () => {
    it('máy chạm: chọn ô tiếng Đức thì hiện, ô khác thì không; chèn đúng chỗ con trỏ, không mất ô đang gõ', async () => {
        cham(true);
        render(<Man />);
        expect(thanh()).toBeNull();
        act(() => o().focus());
        expect(document.documentElement.dataset.dangGo).toBe('');
        fireEvent.change(o(), { target: { value: 'Strae' } });
        o().setSelectionRange(4, 4);
        const phim = nutThanh('Gõ ß');
        expect(fireEvent.pointerDown(phim)).toBe(false);
        expect(fireEvent.mouseDown(phim)).toBe(false);
        fireEvent.click(phim);
        expect(o().value).toBe('Straße');
        expect(document.activeElement).toBe(o());

        // Sang phần tử khác: thanh còn đứng yên một nhịp để cú bấm vào phần tử đó không trượt, rồi mới ẩn
        act(() => screen.getByRole('textbox', { name: 'tìm' }).focus());
        expect(thanh()).not.toBeNull();
        await waitFor(() => expect(thanh()).toBeNull());
        // Dấu trên <html> gỡ trong effect, có thể chậm hơn thanh một nhịp
        await waitFor(() => expect(document.documentElement.dataset.dangGo).toBeUndefined());
    });

    it('phím chữ hoa gõ một chữ rồi tự tắt', () => {
        cham(true);
        render(<Man />);
        act(() => o().focus());
        fireEvent.click(nutThanh('Chữ hoa'));
        expect(nutThanh('Chữ hoa').getAttribute('aria-pressed')).toBe('true');
        fireEvent.click(nutThanh('Gõ Ä'));
        fireEvent.click(nutThanh('Gõ ä'));
        expect(o().value).toBe('Ää');
    });

    it('nút chính: màn khai thì dùng của màn; không khai thì "Ô tiếp", ô cuối là "Xong"', async () => {
        cham(true);
        const nut = vi.fn();
        const { unmount } = render(<Man nut={nut} />);
        act(() => o().focus());
        fireEvent.click(nutThanh('Kiểm tra'));
        expect(nut).toHaveBeenCalledOnce();
        unmount();

        render(<Man haiO />);
        act(() => o().focus());
        fireEvent.click(nutThanh('Ô tiếp theo'));
        expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'ô hai' }));
        fireEvent.click(nutThanh('Xong'));
        // Ẩn sau một nhịp để cú bấm vào nút khác không bị màn xê dịch làm trượt
        expect(thanh()).not.toBeNull();
        await waitFor(() => expect(thanh()).toBeNull());
    });

    it('ô bị khoá mà màn không khai nút, hay ô bị gỡ khỏi trang: thanh tự ẩn', async () => {
        cham(true);
        const { rerender } = render(<Man nut={() => {}} />);
        act(() => o().focus());
        fireEvent.click(screen.getByRole('button', { name: 'khoá' }));
        await waitFor(() => expect(thanh()).toBeNull());

        rerender(<><Man haiO key="b" /></>);
        act(() => o().focus());
        expect(thanh()).not.toBeNull();
        rerender(<ThanhNhap />);
        await waitFor(() => expect(thanh()).toBeNull());
    });

    it('máy có chuột: không có thanh; hàng phím dưới ô chèn được, ô khoá thì không còn', () => {
        cham(false);
        render(<Man />);
        act(() => o().focus());
        expect(thanh()).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Gõ ö' }));
        expect(o().value).toBe('ö');
        fireEvent.click(screen.getByRole('button', { name: 'khoá' }));
        expect(screen.queryByRole('button', { name: 'Gõ ö' })).toBeNull();
    });

    it('nhắc khi câu trả lời có dấu tiếng Việt, không sửa chữ', () => {
        render(<Man />);
        fireEvent.change(o(), { target: { value: 'schön' } });
        expect(document.querySelector('[data-nhac-ban-phim]')).toBeNull();
        fireEvent.change(o(), { target: { value: 'kôme' } });
        expect(document.querySelector('[data-nhac-ban-phim]')?.textContent).toContain('Deutsch hoặc English');
        expect(o().value).toBe('kôme');
    });
});
