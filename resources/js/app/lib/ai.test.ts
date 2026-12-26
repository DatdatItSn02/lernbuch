import { describe, expect, it } from 'vitest';
import { tachNgoac } from './ai';

// Chữ AI viết hay để từ đang nói tới trong ngoặc: app hiện đậm và bỏ dấu ngoặc, nhưng dấu lược của tiếng Anh, tiếng Đức phải còn nguyên.

/** Phần đậm bọc bằng [ ] cho dễ đọc. */
const gon = (chu: string) => tachNgoac(chu).map((p) => (p.dam ? `[${p.chu}]` : p.chu)).join('');

describe('tachNgoac', () => {
    it.each([
        ['nháy đơn', "It is always 'die Eltern', never 'der Eltern'.", 'It is always [die Eltern], never [der Eltern].'],
        ['nháy kép', 'Nói "ein Brot" khi muốn nói một lát bánh.', 'Nói [ein Brot] khi muốn nói một lát bánh.'],
        ['ngoặc Đức', 'Man sagt „einen Vorschlag machen“.', 'Man sagt [einen Vorschlag machen].'],
        ['ngoặc cong và ngoặc nhọn', 'So sánh “Rat”, ‘Rad’ và «Radio».', 'So sánh [Rat], [Rad] và [Radio].'],
        ['hai dấu sao, dấu huyền', 'Dùng **machen**, không dùng `geben`.', 'Dùng [machen], không dùng [geben].'],
        ['trong ngoặc đơn, sau dấu bằng, gạch chéo', "('Mein Eltern' là sai) = 'Meine Eltern'/'die Eltern'", '([Mein Eltern] là sai) = [Meine Eltern]/[die Eltern]'],
        ['ở đầu và cuối', "'Rat'", '[Rat]'],
        ['dấu lược ở trong ngoặc', "Say 'Wie geht's?' to friends.", "Say [Wie geht's?] to friends."],
    ])('%s: chữ trong ngoặc hiện đậm, bỏ dấu ngoặc', (_ten, vao, ra) => {
        expect(gon(vao)).toBe(ra);
    });

    it.each([
        ["It's used with children, and it doesn't change."],
        ["The parents' house is old."],
        ['Geht’s dir gut?'],
        ['Màn hình 27" và 5 * 3 ** 2.'],
        ["Ngoặc 'không khép lại thì để yên."],
        ["Rỗng '' và khoảng trắng ' '."],
        [`Một câu trích dài "${'a'.repeat(61)}" thì giữ nguyên.`],
        ["Xuống dòng 'giữa\nchừng' thì thôi."],
        ['<b>x</b><script>alert(1)</script>'],
        [''],
    ])('không phải ngoặc thì giữ nguyên từng chữ: %s', (chu) => {
        expect(tachNgoac(chu).every((p) => !p.dam)).toBe(true);
        expect(gon(chu)).toBe(chu);
    });
});
