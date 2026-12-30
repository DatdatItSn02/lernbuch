import { fireEvent, render, screen, within } from '@testing-library/react';
import { useRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { NutCap, PhieuTrinhDo } from './PhieuTrinhDo';

// Đợt 27c (docs/viec-giao-dien-l-dot-27.md mục 13): trình độ là một nút nhỏ mở phiếu, không bày sẵn dãy A1 … C2.
const CAC = [
    { cap: 1, phu: 'Đang học' },
    { cap: 2, phu: '12 chương' },
    { cap: 3, phu: 'Premium', khoa: true },
];
const onChon = vi.fn();

function Thu({ dau = 1 as number | null }) {
    const [mo, setMo] = useState(false);
    const [cap, setCap] = useState(dau);
    const nut = useRef<HTMLButtonElement>(null);
    return (
        <>
            <NutCap ref={nut} onClick={() => setMo(true)}>
                {cap ? `Cấp ${cap}` : 'Chọn'}
            </NutCap>
            {mo && (
                <PhieuTrinhDo
                    tieuDe="Xem chặng"
                    cac={CAC}
                    chon={cap}
                    onChon={(c) => {
                        onChon(c);
                        setCap(c);
                    }}
                    onDong={() => setMo(false)}
                    nut={nut}
                >
                    <a href="#them">Làm bài kiểm tra trình độ</a>
                </PhieuTrinhDo>
            )}
        </>
    );
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
    vi.useRealTimers();
    onChon.mockReset();
});

describe('PhieuTrinhDo', () => {
    it('nút nhỏ báo sẽ mở hộp thoại; phiếu có đủ ô, ô đang chọn được nhấn, phần thêm nằm dưới lưới', () => {
        render(<Thu />);
        const nut = screen.getByRole('button', { name: 'Cấp 1' });
        expect(nut.getAttribute('aria-haspopup')).toBe('dialog');
        fireEvent.click(nut);
        const phieu = screen.getByRole('dialog', { name: 'Xem chặng' });
        const o = within(phieu).getAllByRole('listitem');
        expect(o.map((x) => x.textContent)).toEqual(['A1Đang học', 'A212 chương', 'B1Premium']);
        expect(within(o[0]!).getByRole('button').getAttribute('aria-pressed')).toBe('true');
        expect(within(o[1]!).getByRole('button').getAttribute('aria-pressed')).toBe('false');
        expect(within(phieu).getByRole('link', { name: 'Làm bài kiểm tra trình độ' })).toBeTruthy();
    });

    it('bấm một ô: báo trình độ đã chọn, đóng phiếu, tiêu điểm về nút mở', () => {
        render(<Thu />);
        fireEvent.click(screen.getByRole('button', { name: 'Cấp 1' }));
        fireEvent.click(screen.getByRole('button', { name: /^A2/ }));
        expect(onChon).toHaveBeenCalledExactlyOnceWith(2);
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cấp 2' }));
    });

    it('đóng bằng Esc thì không đổi gì; chưa chọn trình độ nào thì không ô nào được nhấn', () => {
        render(<Thu dau={null} />);
        fireEvent.click(screen.getByRole('button', { name: 'Chọn' }));
        const phieu = screen.getByRole('dialog');
        expect(phieu.querySelectorAll('[aria-pressed="true"]')).toHaveLength(0);
        fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(onChon).not.toHaveBeenCalled();
    });

    it('ô bị khoá vẫn bấm được (màn tự quyết cho xem hay mời Premium) và có ổ khoá', () => {
        render(<Thu />);
        fireEvent.click(screen.getByRole('button', { name: 'Cấp 1' }));
        const o = screen.getByRole('button', { name: /^B1/ });
        expect(o.querySelector('svg')).not.toBeNull();
        expect(screen.getByRole('button', { name: /^A2/ }).querySelector('svg')).toBeNull();
        fireEvent.click(o);
        expect(onChon).toHaveBeenCalledWith(3);
    });
});
