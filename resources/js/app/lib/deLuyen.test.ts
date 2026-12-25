// Đợt 21 đề thi thử: điểm tự chấm (cùng bảng số với tests/Feature/LamDeTuChamTest.php).
import { describe, expect, it } from 'vitest';
import { diemTuCham, type MucDuc } from './deLuyen';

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
