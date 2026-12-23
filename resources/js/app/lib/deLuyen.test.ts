// Đợt 21 đề thi thử: điểm tự chấm (cùng bảng số với tests/Feature/LamDeTuChamTest.php) và phần nên làm kế.
import { describe, expect, it } from 'vitest';
import { diemTuCham, phanTiep, type MucDuc, type PhanLuot } from './deLuyen';

describe('diemTuCham', () => {
    it.each([
        [10, 2, 3, 2, 7],
        [10, 2, 3, 1, 5],
        [10, 3, 3, 2, 10],
        [10, 3, 3, 1, 7],
        [10, 3, 3, 0, 4],
        [10, 0, 3, 2, 0],
        [10, 1, 4, 2, 3],
        [40, 2, 3, 1, 19],
        [6, 1, 1, 1, 4],
    ])('%i điểm, %i/%i ý, mức %i: %i', (diem, k, n, muc, ra) => expect(diemTuCham(diem, k, n, muc as MucDuc)).toBe(ra));
});

describe('phanTiep', () => {
    const p = (id: number, done: boolean) => ({ id, done }) as PhanLuot;
    it('phần chưa nộp đứng sau trước, rồi quay lại đầu đề, không tính chính nó', () => {
        const ds = [p(1, false), p(2, true), p(3, false), p(4, true), p(5, false)];
        expect(phanTiep(ds)?.id).toBe(1);
        expect(phanTiep(ds, 3)?.id).toBe(5);
        expect(phanTiep(ds, 5)?.id).toBe(1);
        expect(phanTiep([p(1, true), p(2, false)], 2)).toBeNull();
        expect(phanTiep([], 2)).toBeNull();
    });
});
