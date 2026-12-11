import { render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { datNgonNgu, themBanDich } from '../i18n';
import { en } from '../i18n/en';
import { cacDangDongTu, coDang, DangTungDong, DongDang, dongDongTu, tenSacThai } from './Article';

// G3 tuần 6, mục tự kiểm 7: dòng dạng có ba dạng chính của động từ; tên sắc thái theo tiếng giao diện.

afterEach(() => {
    datNgonNgu('vi');
    themBanDich('en', {});
});

const dong = (the: Parameters<typeof DongDang>[0]['the']) => render(<DongDang the={the} />).container.textContent;

describe('DongDang và sắc thái', () => {
    it('có ba dạng chính: "er …", Präteritum, Perfekt, rồi phần riêng của forms không trùng', () => {
        expect(dongDongTu({ er: 'nimmt auf', prat: 'nahm auf', perf: 'hat aufgenommen' }, 'nimmt auf · hat aufgenommen · bei sich')).toBe(
            'er nimmt auf · nahm auf · hat aufgenommen · bei sich',
        );
        expect(dongDongTu({ er: 'schlägt', prat: 'schlug', perf: 'hat geschlagen' }, 'Rekord')).toBe('er schlägt · schlug · hat geschlagen · Rekord');
        expect(dongDongTu({ er: 'backt', prat: 'backte', perf: 'hat gebacken' }, 'er backt · hat gebacken')).toBe('er backt · backte · hat gebacken');
        // Thiếu er hoặc Präteritum thì bỏ phần đó; forms rỗng hay "–" không thêm gì
        expect(dongDongTu({ er: null, prat: 'ging', perf: 'ist gegangen' }, null)).toBe('ging · ist gegangen');
        expect(dongDongTu({ er: 'geht', prat: null, perf: 'ist gegangen' }, '–')).toBe('er geht · ist gegangen');
    });

    it('DongDang: có stems thì hiện dòng động từ (lang="de"); không có thì như cũ', () => {
        const { container } = render(<DongDang the={{ pos: 'verb', forms: null, stems: { er: 'ruft an', prat: 'rief an', perf: 'hat angerufen' } }} />);
        expect(container.querySelector('[lang="de"]')?.textContent).toBe('er ruft an · rief an · hat angerufen');
        expect(coDang({ pos: 'verb', forms: null, stems: { er: 'ruft an', prat: null, perf: 'hat angerufen' } })).toBe(true);
        expect(dong({ pos: 'noun', forms: 'die Brote' })).toBe('die Brote');
        expect(dong({ pos: 'noun', forms: '–' })).toBe('thường chỉ dùng số ít');
        expect(dong({ pos: 'verb', forms: 'er zahlt · hat gezahlt' })).toBe('er zahlt · hat gezahlt');
        expect(dong({ pos: 'verb', forms: null })).toBe('');
        expect(coDang({ pos: 'verb', forms: null })).toBe(false);
    });

    it('tên sắc thái theo tiếng giao diện; không có thì null', () => {
        expect(tenSacThai({ register: 'formal' })).toBe('Trang trọng');
        expect(tenSacThai({ register: 'informal' })).toBe('Thân mật');
        expect(tenSacThai({})).toBeNull();
        themBanDich('en', en);
        datNgonNgu('en');
        expect(tenSacThai({ register: 'formal' })).toBe('Formal');
        expect(tenSacThai({ register: 'informal' })).toBe('Informal');
    });
});

// Giao diện L, đợt 4b: dạng từ mỗi dạng một dòng.
describe('cacDangDongTu và DangTungDong', () => {
    const ds = (the: Parameters<typeof DangTungDong>[0]['the']) => [...render(<DangTungDong the={the} />).container.querySelectorAll('li')].map((li) => li.textContent);

    it('cacDangDongTu nối lại bằng dấu chấm giữa đúng như dongDongTu', () => {
        const bo: [NonNullable<Parameters<typeof dongDongTu>[0]>, string | null][] = [
            [{ er: 'nimmt auf', prat: 'nahm auf', perf: 'hat aufgenommen' }, 'nimmt auf · hat aufgenommen · bei sich'],
            [{ er: 'schlägt', prat: 'schlug', perf: 'hat geschlagen' }, 'Rekord'],
            [{ er: 'backt', prat: 'backte', perf: 'hat gebacken' }, 'er backt · hat gebacken'],
            [{ er: null, prat: 'ging', perf: 'ist gegangen' }, null],
            [{ er: 'geht', prat: null, perf: 'ist gegangen' }, '–'],
        ];
        for (const [stems, forms] of bo) expect(cacDangDongTu(stems, forms).join(' · ')).toBe(dongDongTu(stems, forms));
        expect(cacDangDongTu({ er: 'backt', prat: 'backte', perf: 'hat gebacken' }, 'er backt · hat gebacken')).toEqual(['er backt', 'backte', 'hat gebacken']);
    });

    it('động từ có stems: mỗi dạng một dòng; danh từ: Số nhiều và die tô màu; "–": chỉ số ít; không có gì: null', () => {
        expect(ds({ pos: 'verb', forms: null, stems: { er: 'ruft an', prat: 'rief an', perf: 'hat angerufen' } })).toEqual(['er ruft an', 'rief an', 'hat angerufen']);
        const { container } = render(<DangTungDong the={{ pos: 'noun', forms: 'die Brote' }} />);
        expect(container.textContent).toBe('Số nhiều: die Brote');
        expect(container.querySelector('.text-plural')?.textContent).toBe('die');
        expect(ds({ pos: 'noun', forms: '–' })).toEqual(['thường chỉ dùng số ít']);
        expect(ds({ pos: 'verb', forms: 'er zahlt · hat gezahlt' })).toEqual(['er zahlt', 'hat gezahlt']);
        expect(render(<DangTungDong the={{ pos: 'verb', forms: null }} />).container.innerHTML).toBe('');
        expect(render(<DangTungDong the={{ pos: 'adj', forms: '–' }} />).container.innerHTML).toBe('');
    });
});
