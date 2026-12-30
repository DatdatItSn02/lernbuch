import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { datNgonNgu, themBanDich } from '../../i18n';
import { en } from '../../i18n/en';
import type { MaoTu, MeoGiong as Meo } from '../../lib/noiDung';
import { MeoGiong } from './MeoGiong';

// Hoàn thiện A1, A2 chặng 3 (docs/viec-hoan-thien-a1-a2.md): mẹo giống từ của danh từ, câu theo tiếng giao diện.
const ve = (gender_tip: Meo | undefined, article: MaoTu | null) => render(<MeoGiong the={{ article, gender_tip }} />).container;
const chu = (meo: Meo, article: MaoTu) => ve(meo, article).textContent;

afterEach(() => {
    datNgonNgu('vi');
    themBanDich('en', {});
});

const CAC_MEO: [Meo, MaoTu, string, string][] = [
    [{ kind: 'compound', first: 'Haus', last: 'Nummer' }, 'die', 'Mẹo: Từ ghép Haus + die Nummer: lấy giống của từ cuối.', 'Tip: Compound Haus + die Nummer: the last word sets the gender.'],
    [{ kind: 'ending', ending: '-ung' }, 'die', 'Mẹo: Đuôi -ung: die.', 'Tip: Ending -ung: die.'],
    [{ kind: 'ending', ending: '-o', often: true }, 'das', 'Mẹo: Đuôi -o: thường là das.', 'Tip: Ending -o: usually das.'],
    [{ kind: 'ending', ending: '-e' }, 'die', 'Mẹo: Đuôi -e: phần lớn là die.', 'Tip: Ending -e: mostly die.'],
    [{ kind: 'ending', ending: '-in' }, 'die', 'Mẹo: Người nữ, đuôi -in: die.', 'Tip: Female person ending in -in: die.'],
    [{ kind: 'ending', ending: '-er' }, 'der', 'Mẹo: Người hoặc đồ dùng, máy móc có đuôi -er: der.', 'Tip: Person, tool or machine ending in -er: der.'],
    [{ kind: 'ending', ending: '-ent' }, 'der', 'Mẹo: Người có đuôi -ent, -ant, -ist: der.', 'Tip: Person ending in -ent, -ant, -ist: der.'],
    [{ kind: 'group', group: 'time' }, 'der', 'Mẹo: Ngày, tháng, mùa, buổi: der.', 'Tip: Days, months, seasons, times of day: der.'],
    [{ kind: 'group', group: 'ge' }, 'das', 'Mẹo: Nhiều từ bắt đầu bằng Ge- là das.', 'Tip: Many words starting with Ge- are das.'],
    [{ kind: 'exception', ending: '-e', usual: 'die' }, 'der', 'Mẹo: Ngoại lệ: đuôi -e thường là die, từ này là der.', 'Tip: Exception: the ending -e is usually die, this word is der.'],
    [{ kind: 'person' }, 'der', 'Mẹo: Người nam: der, người nữ: die.', 'Tip: Male person: der, female person: die.'],
];

describe('Mẹo giống từ', () => {
    it.each(CAC_MEO)('%o với %s', (meo, giong, vi, anh) => {
        expect(chu(meo, giong)).toBe(vi);
        themBanDich('en', en);
        datNgonNgu('en');
        expect(chu(meo, giong)).toBe(anh);
    });

    it('nhóm nào cũng có câu ở hai tiếng, không sót chỗ chèn', () => {
        for (const group of ['time', 'direction', 'weather', 'language', 'infinitive', 'ge'] as const) {
            datNgonNgu('vi');
            expect(chu({ kind: 'group', group }, 'der')).toMatch(/der\.$|là der\.$/);
            themBanDich('en', en);
            datNgonNgu('en');
            expect(chu({ kind: 'group', group }, 'der')).not.toMatch(/[{}]|meoGiong/);
        }
    });

    it('mạo từ tô màu theo giống và có lang de; ngoại lệ có hai màu', () => {
        const o = ve({ kind: 'exception', ending: '-e', usual: 'die' }, 'der');
        const mao = [...o.querySelectorAll('.font-bold')];
        expect(mao.map((x) => [x.textContent, x.className.includes(`text-${x.textContent}`), x.closest('[lang]')?.getAttribute('lang')])).toEqual([
            ['die', true, 'de'],
            ['der', true, 'de'],
        ]);
    });

    it('chỉ dùng span để đặt được trong nút lật thẻ', () => {
        const o = ve({ kind: 'compound', first: 'U-', last: 'Bahn' }, 'die');
        expect([...o.querySelectorAll('*')].map((x) => x.tagName.toLowerCase()).filter((x) => !['span', 'svg', 'path'].includes(x))).toEqual([]);
        expect(o.textContent).toContain('U- + die Bahn');
    });

    it('không vẽ gì: thẻ không có mẹo, thẻ không có mạo từ, mẹo loại app chưa biết', () => {
        expect(ve(undefined, 'die').innerHTML).toBe('');
        expect(ve({ kind: 'ending', ending: '-ung' }, null).innerHTML).toBe('');
        expect(ve({ kind: 'loai-moi' } as unknown as Meo, 'die').innerHTML).toBe('');
    });
});
