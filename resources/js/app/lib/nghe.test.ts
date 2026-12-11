// Việc từ, nghe, đọc A4: câu đang phát theo vị trí.
import { describe, expect, it } from 'vitest';
import { cauDangPhat } from './nghe';

const CAU = [{ start_ms: 0 }, { start_ms: 3000 }, { start_ms: null }, { start_ms: 7000 }];

describe('cauDangPhat', () => {
    it('trước, giữa, đúng mốc, sau câu cuối; câu không mốc bỏ qua', () => {
        expect(cauDangPhat(CAU, -5)).toBe(0);
        expect(cauDangPhat(CAU, 1500)).toBe(0);
        expect(cauDangPhat(CAU, 3000)).toBe(1);
        expect(cauDangPhat(CAU, 6999)).toBe(1);
        expect(cauDangPhat(CAU, 9000)).toBe(3);
        expect(cauDangPhat([{ start_ms: 2000 }], 0)).toBe(0);
        expect(cauDangPhat([], 100)).toBe(0);
    });
});
