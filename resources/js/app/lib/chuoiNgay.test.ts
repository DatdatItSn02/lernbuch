import { describe, expect, it } from 'vitest';
import type { NgayHoc } from './hoc';
import { tuanNay } from './chuoiNgay';

// 2026-12-23 là thứ Tư; /hom-nay gửi 10 ngày trước, hôm nay, 3 ngày sau.
const ngay = (date: string, count: number, kind: NgayHoc['kind'], them: Partial<NgayHoc> = {}): NgayHoc => ({ date, count, kind, ...them });

describe('tuanNay', () => {
    it('bảy ngày từ thứ Hai; học, đóng băng, nghỉ, bỏ lỡ, hôm nay chưa học, chưa tới', () => {
        const ds = tuanNay('2026-12-25', [
            ngay('2026-12-20', 9, 'past'),
            ngay('2026-12-21', 12, 'past'),
            ngay('2026-12-22', 0, 'past', { frozen: true }),
            ngay('2026-12-23', 0, 'past', { rest: true }),
            ngay('2026-12-24', 0, 'past'),
            ngay('2026-12-25', 0, 'today'),
            ngay('2026-12-26', 5, 'future'),
        ]);
        expect(ds.map((x) => x.date)).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27']);
        expect(ds.map((x) => x.kieu)).toEqual(['hoc', 'bang', 'nghi', 'lo', 'nay', 'toi', 'toi']);
    });

    it('hôm nay đã học thì ô hôm nay là có học; ngày nghỉ mà vẫn học cũng là có học', () => {
        const ds = tuanNay('2026-12-22', [ngay('2026-12-21', 3, 'past', { rest: true }), ngay('2026-12-22', 1, 'today')]);
        expect(ds.slice(0, 2).map((x) => x.kieu)).toEqual(['hoc', 'hoc']);
    });

    it('Chủ nhật là ngày cuối tuần, không phải ngày đầu; tuần vắt qua hai năm', () => {
        expect(tuanNay('2026-12-27', []).map((x) => x.date)[6]).toBe('2026-12-27');
        expect(tuanNay('2027-01-01', []).map((x) => x.date)).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03']);
    });
});
