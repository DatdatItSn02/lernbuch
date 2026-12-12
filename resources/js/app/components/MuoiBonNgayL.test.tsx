import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { homNayMau } from '../../test/noiDungGia';
import { MuoiBonNgay } from './HomNayChung';

// Giao diện L, đợt 5c: lịch 14 ngày vẽ thành cột; vẫn là tablist như cũ.
const ve = () => {
    const days = homNayMau().days;
    render(
        <MemoryRouter>
            <MuoiBonNgay days={days} />
        </MemoryRouter>,
    );
    return days;
};

afterEach(() => {
    delete document.documentElement.dataset.skin;
});

describe('14 ngày ở giao diện L', () => {
    it('14 tab, mỗi tab một cột, ngày nhiều nhất cao 100%; mũi tên đổi tab', () => {
        document.documentElement.dataset.skin = 'l';
        const days = ve();
        const ds = screen.getByRole('tablist', { name: 'Chọn ngày' });
        const tab = within(ds).getAllByRole('tab');
        expect(tab).toHaveLength(14);
        expect(ds.querySelectorAll('[data-cot]')).toHaveLength(14);
        const max = Math.max(...days.map((d) => d.count));
        const i = days.findIndex((d) => d.count === max);
        expect((tab[i].querySelector('[data-cot]') as HTMLElement).style.height).toBe('100%');
        const chon = tab.findIndex((x) => x.getAttribute('aria-selected') === 'true');
        fireEvent.keyDown(ds, { key: 'ArrowLeft' });
        expect(within(ds).getAllByRole('tab')[chon - 1].getAttribute('aria-selected')).toBe('true');
    });

    it('giao diện cũ: không có cột', () => {
        ve();
        expect(document.querySelector('[data-cot]')).toBeNull();
    });
});
