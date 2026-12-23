import { describe, expect, it } from 'vitest';
import { tachTienTo } from './dongTu';

const chu = (dang: string, tienTo: string | null) => tachTienTo(dang, tienTo).map((m) => (m.tienTo ? `[${m.chu}]` : m.chu)).join('');

describe('tachTienTo', () => {
    it('tiền tố ở đầu nguyên mẫu, đứng riêng cuối câu, đứng trước -ge-', () => {
        expect(chu('abbauen', 'ab')).toBe('[ab]bauen');
        expect(chu('baut ab', 'ab')).toBe('baut [ab]');
        expect(chu('hat abgebaut', 'ab')).toBe('hat [ab]gebaut');
        expect(chu('ist zurückgekommen', 'zurück')).toBe('ist [zurück]gekommen');
    });

    it('dạng có hai cách: tô ở cả hai', () => {
        expect(chu('wog ab / wägte ab', 'ab')).toBe('wog [ab] / wägte [ab]');
        expect(chu('hat abgewogen / hat abgewägt', 'ab')).toBe('hat [ab]gewogen / hat [ab]gewägt');
    });

    it('lỗi: không có tiền tố, tiền tố rỗng hay không có trong chữ thì trả nguyên chữ', () => {
        expect(tachTienTo('liest', null)).toEqual([{ chu: 'liest', tienTo: false }]);
        expect(tachTienTo('liest', ' ')).toEqual([{ chu: 'liest', tienTo: false }]);
        expect(tachTienTo('arbeitet', 'ab')).toEqual([{ chu: 'arbeitet', tienTo: false }]);
        expect(tachTienTo('', 'ab')).toEqual([]);
    });
});
