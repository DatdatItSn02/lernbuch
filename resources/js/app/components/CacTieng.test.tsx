// Đức–Anh đợt 1b (docs/viec-de-en-dot-1b.md mục 6): nội dung chỉ có tiếng Anh vẫn hiện ở người học chỉ bật tiếng Việt.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { datNgonNgu } from '../i18n';
import { CacTieng } from './KhoiNguPhap';

const chiVi = { vi: true, en: false, zh: false };

describe('CacTieng', () => {
    it('chỉ có tiếng Anh, người học chỉ bật tiếng Việt: hiện tiếng Anh, gắn lang="en"', () => {
        const { container } = render(<CacTieng o={{ en: 'I would like a coffee.' }} langs={chiVi} />);
        const dong = container.querySelectorAll('span');
        expect(dong).toHaveLength(1);
        expect(dong[0].textContent).toBe('I would like a coffee.');
        expect(dong[0].getAttribute('lang')).toBe('en');
    });

    it('có cả hai tiếng: hiện tiếng người học bật như cũ', () => {
        const { container } = render(<CacTieng o={{ vi: 'Tôi muốn một ly cà phê.', en: 'I would like a coffee.' }} langs={chiVi} />);
        expect([...container.querySelectorAll('span')].map((s) => s.getAttribute('lang'))).toEqual(['vi']);
    });

    // 26/12: tiếng giao diện đứng đầu, chữ đậm màu; tiếng khác chữ nhạt ở dưới
    it('giao diện tiếng Anh, bật cả ba tiếng: tiếng Anh đứng đầu; tắt hết thì lấy tiếng Anh', () => {
        const o = { vi: 'cái bàn', en: 'the table', zh: '桌子' };
        const thu = (langs: typeof chiVi) => [...render(<CacTieng o={o} langs={langs} />).container.querySelectorAll('span')].map((s) => s.getAttribute('lang'));
        datNgonNgu('en');
        try {
            expect(thu({ vi: true, en: true, zh: true })).toEqual(['en', 'vi', 'zh']);
            expect(thu({ vi: false, en: false, zh: false })).toEqual(['en']);
        } finally {
            datNgonNgu('vi');
        }
        expect(thu({ vi: true, en: true, zh: true })).toEqual(['vi', 'en', 'zh']);
    });

    it('không có tiếng nào: không hiện gì', () => {
        const { container } = render(<CacTieng o={{}} langs={chiVi} />);
        expect(container.querySelectorAll('span')).toHaveLength(0);
    });
});
