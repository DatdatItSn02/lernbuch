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

    it('ô nền nằm đúng chỗ của ô đang chọn (đo từ trang)', () => {
        const do_ = (ten: string, v: (e: HTMLElement) => number) => vi.spyOn(HTMLElement.prototype, ten as 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
            return v(this);
        });
        do_('offsetWidth', () => 60);
        do_('offsetHeight', () => 44);
        do_('offsetLeft', (e) => (e.textContent === 'B1' ? 122 : 62));
        do_('offsetTop', () => 2);
        render(<Thu />);
        const nen = () => document.querySelector<HTMLElement>('[data-day-chon] > span')!.style;
        expect([nen().transform, nen().width]).toEqual(['translate(62px, 2px)', '60px']);
        fireEvent.click(screen.getByRole('radio', { name: 'B1 · Trung cấp' }));
        expect(nen().transform).toBe('translate(122px, 2px)');
        vi.restoreAllMocks();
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
