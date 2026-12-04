// G5 tuần 1, mục tự kiểm 8: slug giả của bộ thẻ và đường quay về sau phiên học; ô form của thẻ tự viết.
import { describe, expect, it } from 'vitest';
import { duongVe, idBo, oDaDoi, oTuThe, slugBo, type OTheRieng } from './boThe';
import type { TheChiTiet } from './noiDung';

describe('slug của bộ', () => {
    it('slugBo, idBo cùng mẫu với máy chủ', () => {
        expect(slugBo(12)).toBe('bo-12');
        expect(idBo('bo-12')).toBe(12);
        expect(idBo('bo-9007199254740991')).toBe(Number.MAX_SAFE_INTEGER);
        expect(idBo('bo-9007199254740992')).toBeNull();
        for (const sai of ['bo-0', 'bo-012', 'bo-x', 'bo-', 'banh-mi-tu-vung', 'bo-12-a', '', null, undefined]) {
            expect(idBo(sai)).toBeNull();
        }
    });

    it('duongVe: bộ, chủ đề, Hôm nay', () => {
        expect(duongVe('bo-7')).toBe('/bo-the/7');
        expect(duongVe('banh-mi-tu-vung')).toBe('/chu-de/banh-mi-tu-vung');
        expect(duongVe('bo-07')).toBe('/chu-de/bo-07');
        expect(duongVe(null)).toBe('/hom-nay');
    });
});

describe('ô của thẻ tự viết', () => {
    const the = {
        id: 5,
        front: 'die Brezel',
        article: 'die',
        word: 'Brezel',
        forms: 'die Brezeln',
        note: 'Bayern',
        meanings: { vi: 'bánh xoắn', en: 'pretzel' },
        examples: [{ id: 1, sentence: 'Die Brezel ist gut.', translations: { vi: 'Bánh xoắn ngon.' } }],
    } as unknown as TheChiTiet;

    it('oTuThe: bỏ mạo từ ở mặt trước, nghĩa theo tiếng đang dùng, thiếu thì lấy nghĩa có', () => {
        expect(oTuThe(the, 'en')).toEqual({
            front: 'Brezel',
            article: 'die',
            forms: 'die Brezeln',
            meaning: 'pretzel',
            example: 'Die Brezel ist gut.',
            example_meaning: 'Bánh xoắn ngon.',
            note: 'Bayern',
        });
        expect(oTuThe({ ...the, article: null, front: 'Servus', meanings: {}, examples: [], forms: null, note: null } as unknown as TheChiTiet, 'vi')).toEqual({
            front: 'Servus',
            article: null,
            forms: '',
            meaning: '',
            example: '',
            example_meaning: '',
            note: '',
        });
    });

    it('oDaDoi: chỉ ô đã đổi; câu ví dụ và nghĩa của nó đi cùng nhau', () => {
        const cu: OTheRieng = oTuThe(the, 'vi');
        expect(oDaDoi(cu, cu)).toEqual({});
        expect(oDaDoi({ ...cu, meaning: 'bánh mì xoắn' }, cu)).toEqual({ meaning: 'bánh mì xoắn' });
        expect(oDaDoi({ ...cu, example_meaning: 'Ngon.' }, cu)).toEqual({ example: 'Die Brezel ist gut.', example_meaning: 'Ngon.' });
    });
});
