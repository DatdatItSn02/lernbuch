import { describe, expect, it } from 'vitest';
import { chiaDong, mauCua, soanMd, tachDiem, tachThuatNgu, tachViDu, tiengCua, type ViDu, tiengDich } from './soanMd';

// Giao diện L đợt 27 (docs/viec-giao-dien-l-dot-27.md mục 4): Markdown của bài ngữ pháp thành các khối để vẽ, không mất chữ nào.
const cau = (v: ViDu) => v.de.map((m) => (m.dam ? `[${m.chu}]` : m.chu)).join('') + (v.nghia !== null ? ` => ${v.nghia}` : '');
const chia = (d: string) => chiaDong(d).map((x) => (x.kieu === 'chu' ? x.chu : `▸ ${cau(x.cau)}`));

describe('điểm có số', () => {
    it('số, tên bỏ dấu chấm hay hai chấm cuối, phần nối viết hoa; dãy từ thì giữ chữ thường', () => {
        expect(tachDiem('**3. W-questions** start with a question word.')).toEqual({ so: 3, ten: 'W-questions', con: 'Start with a question word.' });
        expect(tachDiem('**4. A chunk: *ein* → *einen*.** *Ich habe …*')).toEqual({ so: 4, ten: 'A chunk: *ein* → *einen*', con: '*Ich habe …*' });
        expect(tachDiem('**5. Colours as nouns:** *Blau*')).toMatchObject({ ten: 'Colours as nouns' });
        expect(tachDiem('**2. Useful forms.** abholen — **abgeholt** · annehmen')).toMatchObject({ con: 'abholen — **abgeholt** · annehmen' });
        expect(tachDiem('**Regel:** x')).toBeNull();
        expect(tachDiem('1. Punkt')).toBeNull();
    });
});

describe('chia dòng thành lời giảng và câu ví dụ', () => {
    it('câu in nghiêng đứng riêng sau hai chấm, ngăn bằng gạch hay chấm giữa, mỗi câu một dòng', () => {
        expect(chia('Put it after the verb: *Ich wohne nicht in Berlin.* — *Ich komme **nicht** aus Spanien.*')).toEqual([
            'Put it after the verb:',
            '▸ Ich wohne nicht in Berlin.',
            '▸ Ich komme [nicht] aus Spanien.',
        ]);
        expect(chia('*Ich kaufe **einen** Salat. — Sie trinkt **den** Tee. · Wir essen.*')).toEqual([
            '▸ Ich kaufe [einen] Salat.',
            '▸ Sie trinkt [den] Tee.',
            '▸ Wir essen.',
        ]);
        // Dấu ngăn nằm sau một mảnh đậm
        expect(chia('*Welchen nehmen Sie? — **Den schwarzen.** · Welche gefallen dir?*')).toEqual([
            '▸ Welchen nehmen Sie?',
            '▸ [Den schwarzen.]',
            '▸ Welche gefallen dir?',
        ]);
    });

    it('nghĩa: trong ngoặc, sau gạch, hay câu tiếng Anh đi kèm; lời dẫn vào câu kế thì đứng riêng', () => {
        expect(chia('*Ich tanze gern.* (I like dancing.) Negative: *Ich tanze **nicht** gern.*')).toEqual([
            '▸ Ich tanze gern. => I like dancing.',
            'Negative:',
            '▸ Ich tanze [nicht] gern.',
        ]);
        expect(chia('*Sofia kauft den Käse.* — Who buys? **Sofia**.')).toEqual(['▸ Sofia kauft den Käse. => Who buys? **Sofia**.']);
        expect(chia("*Ich **mochte** Mathe nicht. — I didn't like maths.*")).toEqual(["▸ Ich [mochte] Mathe nicht. => I didn't like maths."]);
        expect(chia('*Das Kleid ist teurer.* — **Not equal:** *Der Rock ist nicht so teuer.*')).toEqual([
            '▸ Das Kleid ist teurer.',
            '**Not equal:**',
            '▸ Der Rock ist nicht so teuer.',
        ]);
    });

    it('chữ nghiêng nằm trong lời giảng, từ lẻ, câu tiếng Anh, câu sai dẫn ra để tránh: để nguyên trong dòng', () => {
        for (const d of [
            '*Es ist …* answers *Wie spät ist es?* in the official style.',
            '*Kofi* → **sein** Sohn · *Linh* → **ihr** Bruder.',
            'Everything: *Only the masculine changes.*',
            // Lời giảng tiếng Anh có kèm vài từ tiếng Đức cũng không phải câu để nghe
            '*Only the masculine changes in the Akkusativ (den, einen, meinen, keinen).*',
            '*(At A1 you must produce the forms for ich, du, er, sie, es, wir; it is enough to recognise euch, ihnen and Ihnen.)*',
            '*Question: Is something happening now (werden) or is it finished (sein)?*',
            'The word can be dropped. **Not:** *Ich habe 24 Jahre.*',
            '✗ *Ich verlasse mich, dass du kommst.*',
            '*Es hat 25 Grad.* = *Es sind 25 Grad.*',
            '**Bold only.**',
            'Kein Stern.',
        ]) {
            expect(chia(d)).toEqual([d]);
        }
        expect(chia('')).toEqual([]);
        expect(chia('Ein * allein und **offen')).toEqual(['Ein * allein und **offen']);
    });

    it('mục danh sách: chỉ khi cả mục là câu ví dụ', () => {
        expect(tachViDu('*Der Planer, **dessen** Vorschlag gut ist, ist da.*')?.map(cau)).toEqual(['Der Planer, [dessen] Vorschlag gut ist, ist da.']);
        expect(tachViDu('Das Partizip steht am Ende: *Er bekommt es **überwiesen**.*')).toBeNull();
        expect(tachViDu('')).toBeNull();
    });
});

describe('soạn cả khối', () => {
    it('đoạn, tiêu đề, ví dụ, danh sách, bảng, dãy ô chữ', () => {
        const k = soanMd(
            '**1. Two questions.** Nine prepositions:\n\n| in | an | auf |\n|---|---|---|\n\n- *Ich bin da.*\n- **Sie:** Infinitiv\n\n| A | B |\n|---|---|\n| x | y |',
            true,
        );
        expect(k.map((x) => x.kieu)).toEqual(['diem', 'doan', 'day-chu', 'ds', 'bang']);
        expect(k[2]).toEqual({ kieu: 'day-chu', cac: ['in', 'an', 'auf'] });
        expect(k[3]).toMatchObject({ so: false, muc: [{ cau: [{ nghia: null }] }, { chu: '**Sie:** Infinitiv', cau: null }] });
    });

    it('khối trích: mỗi dòng có nhãn mở một ô mới; dòng không nhãn nối vào ô trước; bảng trong khối trích giữ nguyên chỗ', () => {
        const k = soanMd(
            '> **Learn as chunks:** *im Erdgeschoss*\n> **Note:** the ground floor\n> is different.\n>\n> | A | B |\n> |---|---|\n> | x | y |',
            true,
        );
        expect(k).toMatchObject([
            { loai: 'nho', con: [{ kieu: 'doan', dong: ['**Learn as chunks:** *im Erdgeschoss*'] }] },
            { loai: 'chu-y', con: [{ kieu: 'doan', dong: ['The ground floor', 'is different.'] }, { kieu: 'bang' }] },
        ]);
        expect(soanMd('> Zitat', false)).toMatchObject([{ kieu: 'ghi-chu', loai: null, con: [{ kieu: 'doan', dong: ['Zitat'] }] }]);
    });

    it('nội dung không phải ngữ pháp: không tách câu ví dụ, không thành tiêu đề', () => {
        expect(soanMd('**1. Sie.** *Ich komme.*')).toEqual([{ kieu: 'doan', dong: ['**1. Sie.** *Ich komme.*'] }]);
        expect(soanMd('- Ich kann fragen: *ob / wann …?* — *I can ask.*')).toMatchObject([{ muc: [{ chu: 'Ich kann fragen: *ob / wann …?*', phu: 'I can ask.' }] }]);
        expect(soanMd('- Ich kann grüßen. — *I can greet people.*')).toMatchObject([{ muc: [{ chu: 'Ich kann grüßen.', phu: 'I can greet people.' }] }]);
    });

    it('thuật ngữ và tóm tắt ở bài B2 trở lên', () => {
        expect(tachThuatNgu('*Fachwörter: das **Attribut**, -e (attribute, an addition) · **subjektiv** (subjective) · der **Konjunktiv I**.*')).toEqual([
            { mao: 'das', tu: 'Attribut', duoi: '-e', nghia: 'attribute, an addition' },
            { mao: null, tu: 'subjektiv', duoi: null, nghia: 'subjective' },
            { mao: 'der', tu: 'Konjunktiv I', duoi: null, nghia: null },
        ]);
        expect(tachThuatNgu('*Wörter: das Attribut*')).toBeNull();
        expect(soanMd('*In short: es can be a pronoun.*', true)).toEqual([
            { kieu: 'ghi-chu', loai: 'tom-tat', con: [{ kieu: 'doan', dong: ['es can be a pronoun.'] }] },
        ]);
    });

    it('chuỗi rỗng không lỗi', () => {
        expect(soanMd('', true)).toEqual([]);
        expect(mauCua([])).toEqual([]);
    });
});

describe('màu có trong bài và tiếng của đoạn', () => {
    it('chỉ liệt kê màu có dùng, theo thứ tự cố định', () => {
        expect(mauCua(soanMd('Say **please**.', true))).toEqual([]);
        expect(mauCua(soanMd('*Ich habe **einen** Bruder.*', true))).toEqual(['nho']);
        expect(mauCua(soanMd('> **Tipp:** *Ich habe **einen** Bruder* here', true))).toEqual(['nho']);
        expect(
            mauCua(soanMd('| | masculine | feminine |\n|---|---|---|\n| Nom | **der** | die |\n\n| Position 1 | Position 2 |\n|---|---|\n| Ich | bin |', true)),
        ).toEqual(['verb', 'der', 'die']);
        expect(mauCua(soanMd('| Word | Example |\n|---|---|\n| **um** | **Um** acht Uhr. |', true))).toEqual(['nho']);
    });

    it('lời giảng tiếng Anh, câu tiếng Đức', () => {
        expect(tiengCua('After *sein* the adjective has no ending')).toBe('en');
        expect(tiengCua('Das Verb steht am Ende.')).toBe('de');
        expect(tiengCua('**bin**')).toBe('de');
    });

    it('bản dịch tiếng Việt: đoạn có chữ Việt là lời giảng, câu tiếng Đức trong đó vẫn thành dòng ví dụ', () => {
        expect(tiengCua('Sau *sein* tính từ không có đuôi')).toBe('vi');
        expect([tiengDich('Rất vui được gặp bạn.'), tiengDich('Nice to meet you.')]).toEqual(['vi', 'en']);
        expect(soanMd('Động từ đứng ở vị trí 2. *Heute komme ich nicht.*', true)).toMatchObject([
            { kieu: 'doan', dong: ['Động từ đứng ở vị trí 2.'] },
            { kieu: 'vi-du', cau: [{ nghia: null }] },
        ]);
        // Câu tiếng Việt in nghiêng sau câu Đức là nghĩa của câu đó, không phải một câu để nghe
        expect(soanMd('*Freut mich. — Rất vui được gặp bạn.*', true)).toMatchObject([{ kieu: 'vi-du', cau: [{ nghia: 'Rất vui được gặp bạn.' }] }]);
        expect(soanMd('*Tóm tắt: es có thể là đại từ.*', true)).toEqual([{ kieu: 'ghi-chu', loai: 'tom-tat', con: [{ kieu: 'doan', dong: ['es có thể là đại từ.'] }] }]);
    });
});
