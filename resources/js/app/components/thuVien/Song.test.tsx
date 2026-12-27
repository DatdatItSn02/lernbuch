// Dải sóng âm của trang Nghe, Nói (27/12).
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Song, vachSong } from './Song';

const daQua = (xong: number) => {
    const { container, unmount } = render(<Song hat={3} n={20} xong={xong} day="day" cho="cho" />);
    const n = container.querySelectorAll('i.day').length;
    unmount();
    return n;
};

describe('Dải sóng âm', () => {
    it('cùng hạt giống thì cùng hình, khác hạt thì khác; vạch nào cũng thấy được', () => {
        expect(vachSong(7, 30)).toEqual(vachSong(7, 30));
        expect(vachSong(7, 30)).not.toEqual(vachSong(8, 30));
        for (const h of vachSong(123, 200)) {
            expect(h).toBeGreaterThanOrEqual(24);
            expect(h).toBeLessThanOrEqual(100);
        }
    });

    it('phần đã làm có màu đậm; mới làm một chút cũng thấy một vạch', () => {
        expect([0, 0.01, 0.5, 1].map(daQua)).toEqual([0, 1, 10, 20]);
    });
});
