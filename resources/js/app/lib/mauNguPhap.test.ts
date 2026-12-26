import { describe, expect, it } from 'vitest';
import { bangDoc, chuanBang, coBut, dauLaDuLieu, giongTheoDay, mauO, tachNhanGhiChu, xepBang } from './mauNguPhap';
import { tachMd } from './md';

// Giao diện L đợt 27 (docs/viec-giao-dien-l-dot-27.md mục 4): màu suy ra từ cấu trúc của bảng và khối ghi chú.
const bang = (md: string) => {
    const k = tachMd(md)[0];
    if (k?.kieu !== 'bang') throw new Error('không phải bảng');
    return chuanBang(k);
};
const cot = (md: string) => bang(md).cot;

describe('giống', () => {
    it('nhãn giống ở ba thứ tiếng, viết tắt, có ngoặc; ô nhắc hai giống thì trung tính, giống kèm số nhiều theo giống đó', () => {
        expect(giongTheoDay(['', 'masculine', 'feminine', 'neuter', 'plural'])).toEqual([null, 'der', 'die', 'das', null]);
        expect(giongTheoDay(['masc.', 'neut.', 'fem.', 'plural'])).toEqual(['der', 'das', 'die', null]);
        expect(giongTheoDay(['', 'der-Wort (m)', 'die-Wort (f)', 'das-Wort (n)', 'Plural'])).toEqual([null, 'der', 'die', 'das', null]);
        expect(giongTheoDay(['', 'giống đực', 'giống cái', 'giống trung', 'số nhiều'])).toEqual([null, 'der', 'die', 'das', null]);
        expect(giongTheoDay(['Owner', '+ masculine / neuter', '+ feminine / plural'])).toEqual([null, null, 'die']);
    });

    it('chỉ một giống trong cả dãy, danh từ có mạo từ, câu có der thì không phải nhãn giống', () => {
        expect(giongTheoDay(['aufwertend', 'neutral', 'abwertend'])).toEqual([null, null, null]);
        expect(giongTheoDay(['der Kopf', 'die Hand', 'das Auge'])).toEqual([null, null, null]);
        expect(giongTheoDay(['after der / die / das', 'without article'])).toEqual([null, null]);
        expect(giongTheoDay(['Wie war der Urlaub?', 'Wie war das Wetter?'])).toEqual([null, null]);
        expect(giongTheoDay([])).toEqual([]);
    });
});

describe('cột động từ', () => {
    it('chia theo ngôi: mọi cột dạng động từ, trừ cột ví dụ, đuôi', () => {
        expect(
            cot('| | kommen (stem: komm-) | mögen | Ending |\n|---|---|---|---|\n| ich | komme | mag | **-e** |\n| du | kommst | magst | **-st** |').dau,
        ).toEqual([null, 'verb', 'verb', null]);
        // Tên động từ có chữ "gen", "dat" ở trong không bị nhầm với Genitiv, Dativ
        expect(
            cot('| | anfangen | Example |\n|---|---|---|\n| ich | fange … an | Ich fange um acht Uhr mit der Arbeit an. |\n| er / sie / es | fängt … an | x |')
                .than,
        ).toEqual([null, 'verb', null]);
    });

    it('đại từ theo ngôi (ich, mich) không phải động từ', () => {
        expect(cot('| Person | pronoun | Example |\n|---|---|---|\n| ich | mich | Ich freue mich. |\n| du | dich | Du freust dich. |').dau).toEqual([
            null,
            null,
            null,
        ]);
        expect(cot('| Owner | Possessive |\n|---|---|\n| ich | mein |\n| du | dein |').dau).toEqual([null, null]);
    });

    it('vị trí trong câu: vị trí 2 và cuối câu; "Verb position", "Verbalstil" không phải cột động từ', () => {
        expect(cot('| Position 1 | Position 2 | Middle | End |\n|---|---|---|---|\n| Ich | stehe | um sieben | auf. |').dau).toEqual([
            null,
            'verb',
            null,
            'verb',
        ]);
        expect(cot('| Vorfeld | linke Klammer | Mittelfeld | rechte Klammer |\n|---|---|---|---|\n| Er | hat | lange | gesprochen |').dau).toEqual([
            null,
            'verb',
            null,
            'verb',
        ]);
        expect(cot('| Position 1 (verb) | | Answer |\n|---|---|---|\n| Kommst | du? | Ja. |').dau).toEqual(['verb', null, null]);
        expect(cot('| Conjunction | Verb position | Verbalstil |\n|---|---|---|\n| weil | end | x |').dau).toEqual([null, null, null]);
        // Không có hàng vị trí thì "End" chỉ là một cột thường
        expect(cot('| Start | End |\n|---|---|\n| 8 Uhr | 9 Uhr |').dau).toEqual([null, null]);
    });

    it('mọi cột đều là động từ (ba dạng, câu dài) thì không tô vì không phân biệt được gì', () => {
        expect(cot('| Infinitiv | Präteritum | Partizip II |\n|---|---|---|\n| gehen | ging | gegangen |').dau).toEqual([null, null, null]);
        expect(cot('| werden = to become | werden = passive helper |\n|---|---|\n| Es wird kalt. | Das Haus wird gebaut. |').dau).toEqual([null, null]);
        expect(
            cot('| sein (movement) | haben |\n|---|---|\n| gehen, fahren, kommen, fliegen, laufen, reisen | machen, kaufen, lesen, schreiben, trinken |').dau,
        ).toEqual([null, null]);
    });

    it('bảng vị trí có động từ in đậm: màu theo chữ đậm của từng ô, không tô bút dạ quang', () => {
        const b = bang('| Position 1 | Position 2 | End |\n|---|---|---|\n| Ich | **stehe** | **auf**. |\n| **Stehst** | du | **auf**? |');
        expect(b.damLaVerb).toBe(true);
        expect(b.hang.map((h) => h.map((o, j) => mauO(b, o, j)))).toEqual([
            [null, 'verb', 'verb'],
            ['verb', null, 'verb'],
        ]);
        expect(b.hang.some((h) => h.some((o, j) => coBut(b, o, j)))).toBe(false);
    });
});

describe('xếp lại bảng', () => {
    it('hàng tiêu đề thật ra là dữ liệu: câu trọn vẹn, ngôi đi với động từ, số trên số; tiêu đề có chữ đậm vẫn là tiêu đề', () => {
        expect(dauLaDuLieu(['100 %', 'immer', 'Ich schlafe **immer** gut.'], [['0 %', 'nie', 'Ich esse **nie** Fisch.']])).toBe(true);
        expect(dauLaDuLieu(['ich', 'habe'], [['du', 'hast']])).toBe(true);
        expect(dauLaDuLieu(['21', 'einundzwanzig'], [['32', 'zweiunddreißig']])).toBe(true);
        expect(dauLaDuLieu(['Always **Akkusativ**', 'durch · für · gegen · ohne'], [['x', 'y']])).toBe(true);
        expect(dauLaDuLieu(['', '**sein**', '**haben**'], [['ich', 'wäre', 'hätte']])).toBe(false);
        expect(dauLaDuLieu(['Wo?', 'Wohin?'], [['x', 'y']])).toBe(false);
        expect(dauLaDuLieu(['1.', '2.'], [['erste', 'zweite']])).toBe(false);
    });

    it('nhóm cột lặp lại thì chồng xuống; bảng chữ cái 30 hàng thì để nguyên', () => {
        expect(
            xepBang(
                ['Singular', 'Plural', 'Singular', 'Plural'],
                [
                    ['der Kopf', 'die Köpfe', 'die Hand', 'die Hände'],
                    ['der Fuß', 'die Füße', '', ''],
                ],
            ),
        ).toEqual({
            dau: ['Singular', 'Plural'],
            hang: [
                ['der Kopf', 'die Köpfe'],
                ['der Fuß', 'die Füße'],
                ['die Hand', 'die Hände'],
            ],
        });
        const b = bang('| ich | habe | wir | haben |\n|---|---|---|---|\n| du | hast | ihr | habt |');
        expect(b.dau).toBeNull();
        expect(b.hang).toEqual([
            ['ich', 'habe'],
            ['du', 'hast'],
            ['wir', 'haben'],
            ['ihr', 'habt'],
        ]);
        expect(b.cot.than).toEqual([null, 'verb']);
        const cai = Array.from({ length: 10 }, () => ['A', 'ah, ein langer Name', 'J', 'jott, ein langer Name']);
        expect(xepBang(['Letter', 'Name', 'Letter', 'Name'], cai).hang).toHaveLength(10);
    });

    it('nhiều cột mà chỉ một, hai hàng thì đổi hàng thành cột', () => {
        expect(xepBang(['1.', '2.', '3.', '4.', '5.'], [['erste', 'zweite', 'dritte', 'vierte', 'fünfte']])).toEqual({
            dau: null,
            hang: [
                ['1.', 'erste'],
                ['2.', 'zweite'],
                ['3.', 'dritte'],
                ['4.', 'vierte'],
                ['5.', 'fünfte'],
            ],
        });
        const b = bang(
            '| Nominative | ich | du | er | sie | es | wir |\n|---|---|---|---|---|---|---|\n| **Accusative** | **mich** | **dich** | **ihn** | sie | es | **uns** |',
        );
        expect(b.dau).toEqual(['Nominative', '**Accusative**']);
        expect(b.hang).toHaveLength(6);
        expect(b.cot.dau).toEqual([null, null]);
        expect(
            bang('| ich | du | er/sie/es | wir | ihr | sie/Sie |\n|---|---|---|---|---|---|\n| werde | wirst | wird | werden | werdet | werden |').cot.than,
        ).toEqual([null, 'verb']);
    });

    it('bangDoc: bảng giống × hai, ba cách có bản đọc dọc; bảng vừa màn, bảng nhiều hàng, bảng vị trí thì không', () => {
        const dau = '| | masculine | feminine | neuter | plural |\n|---|---|---|---|---|\n';
        const hang = (x: string) => `| **${x}** | der rote Pullover | die rote Jacke | das rote Kleid | die roten Schuhe |\n`;
        const d = bangDoc(bang(dau + hang('Nominative') + hang('Accusative')))!;
        expect(d.dau).toEqual(['', '**Nominative**', '**Accusative**']);
        expect(d.hang[0]).toEqual(['masculine', 'der rote Pullover', 'der rote Pullover']);
        expect(d.giongHang).toEqual(['der', 'die', 'das', null]);
        expect(d.mauCaHang).toBe(true);
        expect(bangDoc(bang(dau + ['Nom', 'Akk', 'Dat', 'Gen'].map(hang).join('')))).toBeNull();
        expect(bangDoc(bang('| Abfahrt | Gleis | Ankunft | Dauer |\n|---|---|---|---|\n| 8.12 | 3 | 9.32 | 1 h |\n| 9.12 | 3 | 10.32 | 1 h |'))).toBeNull();
        expect(
            bangDoc(
                bang(
                    '| Position 1 | Position 2 | Middle | End |\n|---|---|---|---|\n| Ich | **habe** | viele schöne Fotos in Berlin | **gemacht** |\n| Wir | **sind** | mit dem Zug nach Dresden | **gefahren** |',
                ),
            ),
        ).toBeNull();
    });

    it('bảng không có hàng tiêu đề, bảng rỗng không lỗi', () => {
        expect(bang('| a | b |\n| c | d |')).toMatchObject({
            dau: null,
            hang: [
                ['a', 'b'],
                ['c', 'd'],
            ],
        });
        expect(chuanBang({ dau: null, hang: [] })).toMatchObject({ hang: [], daiCot: [], nhanHang: false });
    });
});

describe('bản dịch tiếng Việt của bài (docs/viec-moi-tieng.md)', () => {
    it('tiêu đề cột tiếng Việt giữ màu như bản tiếng Anh', () => {
        const en = chuanBang({ dau: ['Position 1', 'Position 2 (verb)', 'End'], hang: [['Ich', '**kann**', 'schwimmen'], ['Heute', '**muss** ich', 'arbeiten']] });
        const vi = chuanBang({ dau: ['Vị trí 1', 'Vị trí 2 (động từ)', 'Cuối câu'], hang: [['Ich', '**kann**', 'schwimmen'], ['Heute', '**muss** ich', 'arbeiten']] });
        expect(vi.cot).toEqual(en.cot);
        expect(vi.damLaVerb).toBe(en.damLaVerb);
        const giong = (dau: string[]) => chuanBang({ dau, hang: [['Nominativ', 'der', 'die', 'das', 'die'], ['Akkusativ', 'den', 'die', 'das', 'die']] }).cot;
        expect(giong(['', 'giống đực', 'giống cái', 'giống trung', 'số nhiều'])).toEqual(giong(['', 'masculine', 'feminine', 'neuter', 'plural']));
    });
});

describe('khối ghi chú', () => {
    it('nhãn ở nhiều dạng: bỏ nhãn, viết hoa lại đầu câu, giữ chữ nghiêng tiếng Đức', () => {
        expect(tachNhanGhiChu('**Tipp:** When you are not sure')).toEqual({ loai: 'meo', con: 'When you are not sure' });
        expect(tachNhanGhiChu('**Careful:** the scale **differs**.')).toEqual({ loai: 'chu-y', con: 'The scale **differs**.' });
        expect(tachNhanGhiChu('**Achtung!** *halb neun* = 8:30')).toEqual({ loai: 'chu-y', con: '*halb neun* = 8:30' });
        expect(tachNhanGhiChu('**Merke**: der Tisch')).toEqual({ loai: 'nho', con: 'Der Tisch' });
        expect(tachNhanGhiChu('Lưu ý: không dùng mạo từ')).toEqual({ loai: 'chu-y', con: 'Không dùng mạo từ' });
        expect(tachNhanGhiChu('**Tip: learn verbs in three steps** — *helfen*')).toEqual({ loai: 'meo', con: '**Learn verbs in three steps** — *helfen*' });
        expect(tachNhanGhiChu('**Merke:**')).toEqual({ loai: 'nho', con: '' });
    });

    it('nhãn còn mang nội dung thì đổi loại nhưng giữ chữ; không có nhãn thì để nguyên', () => {
        expect(tachNhanGhiChu('**Do not confuse:** *der* ≠ *dass*')).toEqual({ loai: 'chu-y', con: '**Do not confuse:** *der* ≠ *dass*' });
        expect(tachNhanGhiChu('**Learn two rules:** x')).toEqual({ loai: 'nho', con: '**Learn two rules:** x' });
        expect(tachNhanGhiChu('**Đừng nhầm:** *der* ≠ *dass*')).toEqual({ loai: 'chu-y', con: '**Đừng nhầm:** *der* ≠ *dass*' });
        expect(tachNhanGhiChu('**Quy tắc dễ nhớ:** x')).toEqual({ loai: 'nho', con: '**Quy tắc dễ nhớ:** x' });
        for (const d of ['Contractions: **vom** (von dem).', '*seit* + dative', '**Betreff:** Bewerbung', 'Tippfehler sind normal.', 'Noted that.', '']) {
            expect(tachNhanGhiChu(d)).toEqual({ loai: null, con: d });
        }
    });
});
