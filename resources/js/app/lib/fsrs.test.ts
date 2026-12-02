import { describe, expect, it } from 'vitest';
import bang from '../../../../tests/chung/fsrs.json';
import { buoc, D_MAX, D_MIN, d0, khoangNgay, muc, NGAY_TOI_DA, nho, QUEN_TOI_DA, s0, S_MAX, S_MIN, tuMuc, W } from './fsrs';

// G3 tuần 4, mục tự kiểm 2: cùng bảng ca thử với Pest (tests/Unit/FsrsTest.php) và bản tham chiếu Python.

describe('bảng ca thử chung FSRS-6', () => {
    it('hằng số khớp', () => {
        expect([...W]).toEqual(bang.hang.w);
        expect([S_MIN, S_MAX, D_MIN, D_MAX, NGAY_TOI_DA, QUEN_TOI_DA]).toEqual([
            bang.hang.s_min,
            bang.hang.s_max,
            bang.hang.d_min,
            bang.hang.d_max,
            bang.hang.ngay_toi_da,
            bang.hang.quen_toi_da,
        ]);
    });

    it('S, D của thẻ mới', () => {
        expect([1, 2, 3, 4].map(s0)).toEqual(bang.dau.s0);
        expect([1, 2, 3, 4].map(d0)).toEqual(bang.dau.d0);
    });

    it.each(bang.nho)('nhớ sau %d ngày với S = %d', (t, s, r) => {
        expect(Math.abs(nho(t, s) - r)).toBeLessThan(1e-6);
    });

    it.each(bang.muc)('S = %d: khoảng %d ngày, mức %d', (s, n, m) => {
        expect(khoangNgay(s)).toBe(n);
        expect(muc(s)).toBe(m);
    });

    it.each(bang.tu_muc)('chuyển từ mức %d, quên %d lần', (box, lapses, s, d) => {
        expect(tuMuc(box, lapses)).toEqual([s, d]);
    });

    it(`đủ ${bang.buoc.length} bước công thức`, () => {
        const sai = bang.buoc.filter(([s, d, t, c, s2, d2]) => {
            const [a, b] = buoc(s, d, t, c);
            return a !== s2 || b !== d2;
        });
        expect(sai).toEqual([]);
    });

    it('chấm hay mức ngoài khoảng thì báo lỗi', () => {
        expect(() => buoc(1, 5, 1, 4)).toThrow(RangeError);
        expect(() => buoc(1, 5, 1, -1)).toThrow(RangeError);
        expect(() => tuMuc(0, 0)).toThrow(RangeError);
        expect(() => tuMuc(6, 0)).toThrow(RangeError);
    });
});
