// Đức–Anh đợt 1b (docs/viec-de-en-dot-1b.md mục 6): nội dung chỉ có tiếng Anh vẫn hiện ở người học chỉ bật tiếng Việt.
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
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

    it('không có tiếng nào: không hiện gì', () => {
        const { container } = render(<CacTieng o={{}} langs={chiVi} />);
        expect(container.querySelectorAll('span')).toHaveLength(0);
    });
});
