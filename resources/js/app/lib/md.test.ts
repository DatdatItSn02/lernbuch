import { describe, expect, it } from 'vitest';
import { manhMd, tachMd } from './md';

describe('tachMd', () => {
    it('bảng có hàng tiêu đề, bỏ dòng kẻ; hàng tiêu đề toàn ô trống thì không có tiêu đề', () => {
        expect(tachMd('| A | B |\n|---|---|\n| 1 | **2** |')).toEqual([{ kieu: 'bang', dau: ['A', 'B'], hang: [['1', '**2**']] }]);
        expect(tachMd('| | |\n|---|---|\n| **Zeit** | 8 h |')).toEqual([{ kieu: 'bang', dau: null, hang: [['**Zeit**', '8 h']] }]);
        expect(tachMd('| x | y |')).toEqual([{ kieu: 'bang', dau: null, hang: [['x', 'y']] }]);
        expect(tachMd('| a | |\n|---|---|\n| 1 | |')[0]).toEqual({ kieu: 'bang', dau: ['a', ''], hang: [['1', '']] });
    });

    it('danh sách thường và có số, đoạn nhiều dòng, trích dẫn có dòng > trống', () => {
        expect(tachMd('\nDòng 1\nDòng 2\n\n- a\n- b\n1. x\n2. y\n')).toEqual([
            { kieu: 'doan', dong: ['Dòng 1', 'Dòng 2'] },
            { kieu: 'ds', so: false, muc: ['a', 'b'] },
            { kieu: 'ds', so: true, muc: ['x', 'y'] },
        ]);
        expect(tachMd('> **Titel**\n>\n> Text eins.\n> Text zwei.')).toEqual([
            { kieu: 'trich', con: [{ kieu: 'doan', dong: ['**Titel**'] }, { kieu: 'doan', dong: ['Text eins.', 'Text zwei.'] }] },
        ]);
    });

    it('chuỗi rỗng không có khối; ___ và chữ lạ để nguyên', () => {
        expect(tachMd('')).toEqual([]);
        expect(tachMd('  \n ')).toEqual([]);
        expect(tachMd('Ich ___ Ana. # kein Titel')).toEqual([{ kieu: 'doan', dong: ['Ich ___ Ana. # kein Titel'] }]);
    });
});

describe('manhMd', () => {
    it('đậm, nghiêng, đậm nghiêng; dấu * lẻ để nguyên', () => {
        expect(manhMd('a **b** *c* ***d*** 2 * 3')).toEqual([
            { chu: 'a ', dam: false, nghieng: false },
            { chu: 'b', dam: true, nghieng: false },
            { chu: ' ', dam: false, nghieng: false },
            { chu: 'c', dam: false, nghieng: true },
            { chu: ' ', dam: false, nghieng: false },
            { chu: 'd', dam: true, nghieng: true },
            { chu: ' 2 * 3', dam: false, nghieng: false },
        ]);
        expect(manhMd('')).toEqual([]);
        expect(manhMd('*(hide)*')).toEqual([{ chu: '(hide)', dam: false, nghieng: true }]);
    });
});
