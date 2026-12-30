import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CongTac } from './CongTac';
import { DayChon } from './DayChon';

// Đợt 27h: dãy chọn và công tắc của trang Cài đặt.
function Thu({ dau = 20, doi = vi.fn() }: { dau?: number | null; doi?: (n: number) => void }) {
    const [v, setV] = useState<number | null>(dau);
    return (
        <DayChon<number>
            ten="Số thẻ"
            name="so"
            value={v}
            onChange={(n) => {
                setV(n);
                doi(n);
            }}
            options={[{ value: 10, label: '10' }, { value: 20, label: '20' }, { value: 3, label: 'B1', doc: 'B1 · Trung cấp' }]}
        />
    );
}

describe('DayChon', () => {
    it('nhóm radio có tên; bấm thì đổi; ô viết tắt có tên đọc đầy đủ', () => {
        const doi = vi.fn();
        render(<Thu doi={doi} />);
        expect(screen.getByRole('group', { name: 'Số thẻ' })).toBeTruthy();
        expect((screen.getByRole('radio', { name: '20' }) as HTMLInputElement).checked).toBe(true);
        fireEvent.click(screen.getByRole('radio', { name: 'B1 · Trung cấp' }));
        expect(doi.mock.calls).toEqual([[3]]);
        expect(document.querySelectorAll('[data-chon]')).toHaveLength(1);
        expect(document.querySelector('[data-chon]')?.textContent).toBe('B1');
    });

    it('chưa chọn gì: không ô nào được đánh dấu, không có ô nền', () => {
        render(<Thu dau={null} />);
        expect(document.querySelector('[data-chon]')).toBeNull();
        expect(document.querySelector('[data-day-chon] > span')).toBeNull();
    });

    it('30/12: không khung, chỉ mục đang chọn có màu nhấn và gạch chân; đổi thì dấu chuyển sang mục mới', () => {
        render(<Thu />);
        const nhan = () => [...document.querySelectorAll('[data-day-chon] label')].filter((x) => x.className.includes('underline')).map((x) => x.textContent);
        expect(document.querySelector('[data-day-chon]')?.className).not.toMatch(/bg-|border/);
        expect(nhan()).toHaveLength(1);
        fireEvent.click(screen.getByRole('radio', { name: 'B1 · Trung cấp' }));
        expect(nhan()).toEqual(['B1']);
    });
});

describe('CongTac', () => {
    it('là công tắc (switch) có tên và câu tả; bấm cả hàng cũng bật', () => {
        const doi = vi.fn();
        render(<CongTac ten="Rung" moTa="Chỉ trên máy này." bat={false} onDoi={doi} />);
        const o = screen.getByRole<HTMLInputElement>('switch', { name: 'Rung' });
        expect(o.checked).toBe(false);
        expect(document.getElementById(o.getAttribute('aria-describedby')!)?.textContent).toBe('Chỉ trên máy này.');
        fireEvent.click(screen.getByText('Rung'));
        expect(doi).toHaveBeenCalledWith(true);
    });

    it('lỗi: đang chờ thì không bấm được', () => {
        const doi = vi.fn();
        render(<CongTac ten="Thông báo" bat onDoi={doi} tat />);
        const o = screen.getByRole<HTMLInputElement>('switch', { name: 'Thông báo' });
        expect(o.disabled).toBe(true);
        expect(o.getAttribute('aria-describedby')).toBeNull();
    });
});
