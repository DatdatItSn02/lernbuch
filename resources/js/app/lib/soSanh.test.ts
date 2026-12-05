import { describe, expect, it } from 'vitest';
import { soSanhTu } from './soSanh';

describe('soSanhTu', () => {
    it('giống hệt: một mảnh giữ', () => {
        expect(soSanhTu('Ich bin  hier.', 'Ich bin\nhier.')).toEqual([{ loai: 'giu', chu: 'Ich bin hier.' }]);
    });
    it('thêm ở cuối, bỏ ở đầu', () => {
        expect(soSanhTu('Ich bin hier.', 'Ich bin hier. Deshalb komme ich.')).toEqual([
            { loai: 'giu', chu: 'Ich bin hier.' },
            { loai: 'them', chu: 'Deshalb komme ich.' },
        ]);
        expect(soSanhTu('Hallo Lena, ich komme.', 'ich komme.')).toEqual([
            { loai: 'bo', chu: 'Hallo Lena,' },
            { loai: 'giu', chu: 'ich komme.' },
        ]);
    });
    it('thay một từ giữa câu: một bo, một them', () => {
        expect(soSanhTu('ich habe gegangen heute', 'ich bin gegangen heute')).toEqual([
            { loai: 'giu', chu: 'ich' },
            { loai: 'them', chu: 'bin' },
            { loai: 'bo', chu: 'habe' },
            { loai: 'giu', chu: 'gegangen heute' },
        ]);
    });
    it('chuỗi rỗng; quá 600 từ thì không so', () => {
        expect(soSanhTu('', '')).toEqual([]);
        expect(soSanhTu('', 'neu')).toEqual([{ loai: 'them', chu: 'neu' }]);
        expect(soSanhTu('a '.repeat(601), 'a')).toEqual([]);
    });
});
