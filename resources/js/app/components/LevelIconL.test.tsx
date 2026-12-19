import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { LevelIcon } from './LevelIcon';

// Giao diện L, đợt 5c: hình sáu mức là sáu chặng leo núi.
afterEach(() => {
    delete document.documentElement.dataset.skin;
});

describe('LevelIcon ở giao diện L', () => {
    it('tên đọc ra theo chặng; sáu hình khác nhau', () => {
        document.documentElement.dataset.skin = 'l';
        render(<LevelIcon level={5} />);
        expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Đỉnh núi');
        const hinh = [0, 1, 2, 3, 4, 5].map((i) => render(<LevelIcon level={i} title="" />).container.innerHTML);
        expect(new Set(hinh).size).toBe(6);
    });

    it('tên cho trình đọc là tên chặng leo núi (đợt 10: không còn tên giai đoạn cây)', () => {
        render(<LevelIcon level={5} />);
        expect(screen.getByRole('img').getAttribute('aria-label')).toContain('Đỉnh núi');
    });
});
