import { describe, expect, it } from 'vitest';
import { catCau, cauCuaBaiDoc, cauCuaVanBan, cauDeNghe } from './vanBanDoc';

const cat = (x: string) => catCau(x).map((c) => c.text);

describe('cắt câu để đọc', () => {
    it('hết câu ở . ! ? …, giữ ngoặc kép đóng, xuống dòng là hết câu', () => {
        expect(cat('Hallo! Wie geht es? Gut …\nDanke')).toEqual(['Hallo!', 'Wie geht es?', 'Gut …', 'Danke']);
        expect(cat('„Komm mit.“ Er lachte.')).toEqual(['„Komm mit.“', 'Er lachte.']);
    });

    it('không cắt sau chữ viết tắt, số thứ tự, hay khi câu còn tiếp bằng chữ thường', () => {
        expect(cat('Am 3. Mai kam Dr. Berg, z. B. mit Nr. 5. Dann ging er.')).toEqual(['Am 3. Mai kam Dr. Berg, z. B. mit Nr. 5. Dann ging er.']);
        expect(cat('Er wartete … und wartete. Dann kam sie.')).toEqual(['Er wartete … und wartete.', 'Dann kam sie.']);
        expect(cat('„Warum?“, fragte ich. „Darum.“')).toEqual(['„Warum?“, fragte ich.', '„Darum.“']);
        expect(cat('Das war 1989. Danach kam 1990.')).toEqual(['Das war 1989.', 'Danach kam 1990.']);
    });

    it('vị trí khớp chữ trong đoạn; mẩu không có chữ cái thì bỏ', () => {
        const d = '  Eins ist da. *** \n— Zwei ist weg.';
        for (const c of catCau(d)) expect(d.slice(c.tu, c.den)).toBe(c.text);
        expect(cat('… – 12')).toEqual([]);
        expect(cat('')).toEqual([]);
    });

    it('bài đọc: đủ đoạn, tiêu đề phụ bỏ dấu ##', () => {
        expect(cauCuaBaiDoc(['## Der Morgen', 'Ich stehe auf. Es ist kalt.'])).toEqual([
            { text: 'Der Morgen', tu: 0, den: 10, doan: 0 },
            { text: 'Ich stehe auf.', tu: 0, den: 14, doan: 1 },
            { text: 'Es ist kalt.', tu: 15, den: 27, doan: 1 },
        ]);
    });
});

describe('đoạn văn của khoá học', () => {
    it('chỉ đọc phần trong khung trích, bỏ dấu Markdown, ghi chú và số chỗ trống', () => {
        expect(cauCuaVanBan('*Lesen Sie den Text.*\n\n> **Mein Tag** *(Sachtext)*\n>\n> Ich stehe **früh** auf. (1) Dann koche ich.\n> - Kaffee trinken')).toEqual(['Mein Tag', 'Ich stehe früh auf.', 'Dann koche ich.', 'Kaffee trinken']);
    });
    it('không có khung trích, có bảng, hay lẫn tiếng Anh, tiếng Việt thì không có nút nghe', () => {
        expect(cauCuaVanBan('Ich stehe auf.')).toEqual([]);
        expect(cauCuaVanBan('> | A | B |\n> | - | - |')).toEqual([]);
        expect(cauCuaVanBan('> Ich stehe auf.\n> This is the end of the text.')).toEqual([]);
        expect(cauCuaVanBan('> Ich stehe auf.\n> Tôi thức dậy.')).toEqual([]);
    });
});

describe('câu đúng để nghe sau khi trả lời', () => {
    const nghe = (kind: 'fill' | 'mc' | 'order' | 'fix' | 'open', prompt: string, ...answers: string[]) => cauDeNghe({ kind, prompt, answers });

    it('đổi từ: "der Tisch → die ____" đọc cả cặp; đáp án lạ thì theo luật chung', () => {
        expect(nghe('fill', 'der Tisch → die ____', 'Tische')).toBe('der Tisch, die Tische');
        expect(nghe('fill', 'anmelden → die ____', 'Anmeldung')).toBe('anmelden, die Anmeldung');
        expect(nghe('fill', 'der Tisch → die ____', '-e (Tische)')).toBeNull();
        expect(nghe('fill', 'lesen → du', 'liest')).toBeNull();
    });
    it('điền đáp án vào chỗ trống, bỏ lời gợi ý trong ngoặc và chữ đậm', () => {
        expect(nghe('fill', 'Das Bild hängt an ____ Wand.', 'der')).toBe('Das Bild hängt an der Wand.');
        expect(nghe('fill', '____ **Kaffee** ist gut. (stark)', 'Starker')).toBe('Starker Kaffee ist gut.');
        expect(nghe('mc', 'Das Konzert beginnt ____ 20 Uhr.', 'um')).toBe('Das Konzert beginnt um 20 Uhr.');
        expect(nghe('fill', 'Schön____ Wochenende, Frau Weber!', '-es')).toBe('Schönes Wochenende, Frau Weber!');
        expect(nghe('fill', 'Preis: ____ ist zu hoch', '$& €')).toContain('$& €');
    });
    it('câu dịch, xếp câu, viết lại: đọc đáp án đầu, thiếu dấu hết câu thì thêm', () => {
        expect(nghe('fill', 'I want to buy bread.', 'Ich möchte Brot kaufen.', 'Ich will Brot kaufen.')).toBe('Ich möchte Brot kaufen.');
        expect(nghe('order', '', 'Plötzlich fing es an zu regnen')).toBe('Plötzlich fing es an zu regnen.');
        expect(nghe('order', '', 'Wann kommt der Zug')).toBe('Wann kommt der Zug?');
        expect(nghe('order', '', 'Wenn es regnet, bleibe ich hier')).toBe('Wenn es regnet, bleibe ich hier.');
    });
    it('không ra câu tiếng Đức thì không có nút nghe', () => {
        expect(nghe('fill', 'der Arzt', 'die Ärztin')).toBeNull();
        expect(nghe('mc', 'Was macht Ana?', 'Sie liest jeden Tag Zeitung.')).toBeNull();
        expect(nghe('mc', 'Er kommt nicht.', 'falsch')).toBeNull();
        expect(nghe('fill', 'Wir ____ in Dresden ____.', 'steigen um')).toBeNull();
        expect(nghe('open', 'Schreiben Sie einen Text.', 'Ich bin hier und dort.')).toBeNull();
        expect(nghe('fill', 'Übersetzen Sie.', 'the man is in the house')).toBeNull();
        expect(nghe('fill', 'x')).toBeNull();
    });
});
