// Lộ trình học đợt 4: hàm thuần của bài kiểm tra xếp trình độ.
import { describe, expect, it } from 'vitest';
import { capGoiY, capKe, trangThaiVong, type Vong } from './xepTrinhDo';

const v = (level: number, dat: boolean): Vong => ({ level, dung: 0, daLam: 0, tong: 8, need: 6, dat });

describe('trangThaiVong', () => {
    it('đủ need thì đạt sớm', () => {
        expect(trangThaiVong(6, 0, 8, 6)).toBe('dat');
        expect(trangThaiVong(5, 1, 8, 6)).toBe('tiep');
    });
    it('sai quá thì trượt sớm', () => {
        expect(trangThaiVong(0, 2, 8, 6)).toBe('tiep');
        expect(trangThaiVong(0, 3, 8, 6)).toBe('truot');
    });
    it('hết câu, vòng không có câu', () => {
        expect(trangThaiVong(1, 1, 2, 2)).toBe('truot');
        expect(trangThaiVong(0, 0, 0, 0)).toBe('truot');
    });
});

describe('capGoiY, capKe', () => {
    it('cấp gợi ý', () => {
        expect(capGoiY([])).toBeNull();
        expect(capGoiY([v(1, false)])).toBe(1);
        expect(capGoiY([v(1, true), v(2, false)])).toBe(2);
        expect(capGoiY([v(1, true), v(2, true), v(3, true)])).toBe(3);
    });
    it('cấp kế', () => {
        expect(capKe(1, [3, 1, 2])).toBe(2);
        expect(capKe(2, [1, 2, 4])).toBe(4);
        expect(capKe(6, [1, 6])).toBeNull();
    });
});
