import { afterEach, describe, expect, it, vi } from 'vitest';
import { GOI_FREE } from '../../test/goiGia';
import { docCheDo, duongBatDau, ghiCheDo } from './cheDoGanNhat';

// Giao diện L, đợt 4: chế độ học dùng lần trước.
afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('chế độ gần nhất', () => {
    it('mặc định Flashcard; ghi rồi đọc; giá trị lạ là Flashcard', () => {
        expect(docCheDo()).toBe('flashcard');
        ghiCheDo('match');
        expect(docCheDo()).toBe('match');
        localStorage.setItem('lernbuch.cheDoGanNhat', 'bay');
        expect(docCheDo()).toBe('flashcard');
    });

    it('đường bắt đầu theo gói', () => {
        ghiCheDo('quiz');
        expect(duongBatDau({ plan: GOI_FREE })).toBe('/hoc?che-do=quiz');
        ghiCheDo('listening');
        expect(duongBatDau({ plan: GOI_FREE })).toBe('/hoc');
        expect(duongBatDau(null)).toBe('/hoc?che-do=listening');
    });

    it('localStorage ném lỗi: đọc ra Flashcard, ghi không ném', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('chặn');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('chặn');
        });
        expect(docCheDo()).toBe('flashcard');
        expect(() => ghiCheDo('quiz')).not.toThrow();
    });
});
