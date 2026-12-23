import { describe, expect, it } from 'vitest';
import { cacCapCo, capMoSan, soCuaCap } from './capXem';

describe('trình độ của danh sách (đợt 27i)', () => {
    it('các cấp có mặt, từ thấp lên cao; bài không ghi cấp thì bỏ qua', () => {
        expect(cacCapCo([{ level: 'B1' }, { level: null }, { level: 'A1' }, { level: 'B1' }])).toEqual(['A1', 'B1']);
        expect(cacCapCo([])).toEqual([]);
        expect(soCuaCap('B1')).toBe(3);
        expect(soCuaCap('X9')).toBe(0);
    });

    it('mở sẵn: trình độ đang học; không có cấp đó thì cấp gần nhất phía dưới, không nữa thì cấp thấp nhất', () => {
        const cac = ['A2', 'B1', 'B2'];
        expect(capMoSan(cac, { level: 3, chapter: 'K25' })).toBe('B1');
        expect(capMoSan(cac, { level: 6, chapter: null })).toBe('B2');
        expect(capMoSan(cac, { level: 1, chapter: 'K01' })).toBe('A2');
        expect(capMoSan(cac, null)).toBe('A2');
        expect(capMoSan(cac, undefined)).toBe('A2');
    });

    it('chỉ một cấp hay không có cấp nào thì không lọc', () => {
        expect(capMoSan(['A1'], { level: 1, chapter: 'K01' })).toBe('');
        expect(capMoSan([], null)).toBe('');
    });
});
