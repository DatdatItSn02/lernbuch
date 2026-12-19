import { afterEach, describe, expect, it } from 'vitest';
import { CHANG, mocKe, giamChuyenDong } from './chang';
import { stageName } from './srs';

// Giao diện L, đợt 5c: sáu chặng leo núi.
afterEach(() => {
    delete document.documentElement.dataset.skin;
    delete document.documentElement.dataset.motion;
});

describe('chặng leo núi', () => {
    it('sáu chặng, độ cao tăng dần', () => {
        expect(CHANG).toHaveLength(6);
        expect(CHANG.every((c, i) => i === 0 || c.cao > CHANG[i - 1].cao)).toBe(true);
        expect(CHANG[5].cao).toBe(2962);
    });

    it('mocKe', () => {
        expect([mocKe(0), mocKe(10), mocKe(49), mocKe(999), mocKe(1000), mocKe(2500)]).toEqual([10, 25, 50, 1000, 2000, 3000]);
    });

    it('stageName luôn là tên chặng, có hay không có data-skin (đợt 10)', () => {
        expect(stageName(0)).toBe('Thung lũng');
        expect(stageName(2)).toBe('Đồng cỏ');
        document.documentElement.dataset.skin = 'l';
        expect(stageName(2)).toBe('Đồng cỏ');
        expect(stageName(5)).toBe('Đỉnh núi');
    });

    it('giảm chuyển động theo Cài đặt', () => {
        document.documentElement.dataset.motion = 'reduce';
        expect(giamChuyenDong()).toBe(true);
    });
});
