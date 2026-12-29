import { describe, expect, it } from 'vitest';
import type { BaiNguPhap } from './baiTap';
import { chiaTrang, tachPhan, xepMan } from './xepPhan';

const p = (nua: number, rong = false, ca = Math.round(nua * 0.7)) => ({ nua, ca, rong });

describe('xepMan', () => {
    it('xếp nhiều phần liền nhau nhất còn vừa màn, hai cột cân nhau, giữ thứ tự', () => {
        expect(xepMan([p(500), p(250), p(230)], 700)).toEqual([[[0], [1, 2]]]);
        expect(xepMan([p(500), p(500), p(500)], 700)).toEqual([[[0], [1]], [[2]]]);
    });
    it('có bảng rộng thì chồng một cột; phần cao hơn cả màn đứng riêng', () => {
        expect(xepMan([p(250), p(500, true), p(300), p(300)], 700)).toEqual([[[0, 1]], [[2], [3]]]);
        expect(xepMan([p(2000), p(200), p(200)], 700)).toEqual([[[0]], [[1], [2]]]);
    });
    it('không sót, không lặp phần nào; bài rỗng thì không có màn', () => {
        const ds = [p(100), p(900, true), p(300), p(640), p(20), p(700)];
        expect(xepMan(ds, 600).flat(2)).toEqual([0, 1, 2, 3, 4, 5]);
        expect(xepMan([], 600)).toEqual([]);
    });
});

describe('tachPhan', () => {
    it('mỗi h2 mở một phần; bảng từ bốn cột là phần rộng; phần nhiều chữ cao hơn', () => {
        const khoi = [
            { t: 'p', x: 'Dẫn.' },
            { t: 'h2', x: 'Eins' },
            { t: 'md', x: '| a | b | c | d |\n|---|---|---|---|\n| 1 | 2 | 3 | 4 |' },
            { t: 'h2', x: 'Zwei' },
            { t: 'md', x: 'Lang. '.repeat(200) },
        ] as BaiNguPhap['blocks'];
        const g = tachPhan(khoi);
        expect(g.map((x) => [x.khoi.length, x.tu, x.rong])).toEqual([[1, 0, false], [2, 0, true], [2, 1, false]]);
        expect(g[2].nua).toBeGreaterThan(g[1].nua);
        expect(g[2].ca).toBeLessThan(g[2].nua);
    });
});

describe('chiaTrang (bài đọc trên máy tính, 30/12)', () => {
    it('gom đoạn tới khi hết chỗ; đoạn cao hơn cả trang thì đứng riêng', () => {
        expect(chiaTrang([100, 100, 100, 100], 220)).toEqual([[0, 1], [2, 3]]);
        expect(chiaTrang([100, 900, 100], 300)).toEqual([[0], [1], [2]]);
        expect(chiaTrang([100, 100], 500)).toEqual([[0, 1]]);
        expect(chiaTrang([], 500)).toEqual([]);
    });
    it('tiêu đề phụ không nằm trơ cuối trang; mẩu cuối quá ngắn thì nhập vào trang trước', () => {
        expect(chiaTrang([200, 30, 250], 300, [false, true, false])).toEqual([[0], [1, 2]]);
        expect(chiaTrang([200, 80, 20], 300)).toEqual([[0, 1, 2]]);
    });
});
