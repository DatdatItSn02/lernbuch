import { describe, expect, it } from 'vitest';
import { gioO, loiChao, ngayO } from './gioHoc';

describe('giờ và ngày theo múi giờ người học', () => {
    it('lời chào tiếng Đức theo giờ ở múi giờ người học, không theo giờ của máy', () => {
        const chao = (luc: string) => loiChao(gioO('Asia/Ho_Chi_Minh', new Date(luc)));
        expect(chao('2026-11-27T01:00:00Z')).toBe('Guten Morgen');
        expect(chao('2026-11-27T04:00:00Z')).toBe('Guten Tag');
        expect(chao('2026-11-27T07:00:00Z')).toBe('Guten Tag');
        expect(chao('2026-11-27T14:00:00Z')).toBe('Guten Abend');
        expect(chao('2026-11-27T20:30:00Z')).toBe('Guten Abend');
        expect(chao('2026-11-27T21:00:00Z')).toBe('Guten Morgen');
    });

    it('ngày đổi đúng nửa đêm ở múi giờ người học', () => {
        expect(ngayO('Asia/Ho_Chi_Minh', new Date('2026-12-22T16:59:59Z'))).toBe('2026-12-22');
        expect(ngayO('Asia/Ho_Chi_Minh', new Date('2026-12-22T17:00:00Z'))).toBe('2026-12-23');
        expect(ngayO('America/New_York', new Date('2026-12-23T04:00:00Z'))).toBe('2026-12-22');
    });

    it('múi giờ lạ thì dùng giờ của máy, không lỗi', () => {
        const luc = new Date('2026-11-27T01:00:00Z');
        expect(gioO('Khong/Co', luc)).toBe(luc.getHours());
        expect(ngayO('Khong/Co', luc)).toMatch(/^2026-11-2[67]$/);
    });
});
