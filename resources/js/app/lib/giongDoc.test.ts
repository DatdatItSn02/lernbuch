import { afterEach, describe, expect, it } from 'vitest';
import { chiaGiong, coBoGiong, datThuMucGiong, diaChiGiong, ghiThieu, gioiNguoiNoi, GIONG_CHINH, giongTungCau, maGiong, sha1 } from './giongDoc';

// Giọng đọc tạo sẵn (docs/viec-giong-lernbuch.md): tên file theo chữ, chia giọng theo người nói.
afterEach(() => {
    document.head.querySelector('meta[name="giong-doc"]')?.remove();
});

describe('mã của chữ', () => {
    // So với bản của Node ở mọi độ dài: tests/js/giongDoc.test.ts
    it('sha1 đúng các giá trị mẫu của chuẩn', () => {
        expect(sha1('')).toBe('da39a3ee5e6b4b0d3255bfef95601890afd80709');
        expect(sha1('abc')).toBe('a9993e364706816aba3e25717850c26c9cd0d89d');
        expect(sha1('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq')).toBe('84983e441c3bd26ebaae4aa1f95129e5e54670f1');
    });

    it('khớp AmThanh::hash của máy chủ: giọng|normal|chữ đã chuẩn hoá', () => {
        // Cùng giá trị ở tests/Feature/GiongDocTest.php và tools/giong/test_giong.py
        expect(maGiong('Der Hund trägt ein rundes Schild am Hals.')).toBe('cbc868b34e94a50ced1227e98d29a901370e85f1');
        expect(maGiong('  die\u00a0Tür \n')).toBe(maGiong('die Tu\u0308r'));
        expect(maGiong('die Tür', 'st3-m4')).not.toBe(maGiong('die Tür'));
    });
});

describe('địa chỉ file', () => {
    it('trang không có thẻ meta: null, app đọc bằng giọng của máy', () => {
        datThuMucGiong(undefined);
        expect(diaChiGiong('die Tür')).toBeNull();
        expect(coBoGiong()).toBe(false);
    });

    it('có thẻ meta: /audio/<giọng>/<2 ký tự>/<mã>.mp3; chữ trống thì null; chữ không có file chỉ hỏi một lần', () => {
        document.head.insertAdjacentHTML('beforeend', '<meta name="giong-doc" content="/audio">');
        datThuMucGiong(undefined);
        const ma = maGiong('die Tür');
        const url = `/audio/${GIONG_CHINH}/${ma.slice(0, 2)}/${ma}.mp3`;
        expect(diaChiGiong('die Tür')).toBe(url);
        expect(coBoGiong()).toBe(true);
        expect(diaChiGiong('  ')).toBeNull();
        ghiThieu(url);
        expect(diaChiGiong('die Tür')).toBeNull();
        expect(diaChiGiong('die Tür', 'st3-m4')).not.toBeNull();
    });
});

describe('gioiNguoiNoi', () => {
    it.each([
        ['Linh', 'nu'], ['Frau Weber', 'nu'], ['Frau Dr. Brandt', 'nu'], ['Oma Ilse', 'nu'], ['Verkäuferin', 'nu'], ['Ärztin', 'nu'], ['Kundin', 'nu'],
        ['**Gespräch 5** · Frau', 'nu'], ['Ausschnitt 3 · Forscherin', 'nu'], ['**Text 3** · Nachricht von Jana an Linh', 'nu'], ['Datenschutzbeauftragte', 'nu'],
        ['Mateus', 'nam'], ['Kofi', 'nam'], ['Herr Demir', 'nam'], ['Kellner', 'nam'], ['Moderator', 'nam'], ['Passant', 'nam'], ['Vermieter', 'nam'], ['Angestellter', 'nam'],
        ['Medienpädagoge', 'nam'], ['Text 4 · Landwirt', 'nam'], ['Martin', 'nam'], ['Robin', 'nam'], ['Gast', 'nam'], ['Hausmeister', 'nam'], ['B', 'nam'], ['A', 'nu'],
        ['Mutter', 'nu'], ['Schwester', 'nu'], ['Tochter', 'nu'], ['Kapitänin', 'nu'],
    ])('%s: %s', (ten, gioi) => expect(gioiNguoiNoi(ten)).toBe(gioi));

    it.each(['Ansage', '**Ansage 1**', 'Text 5 · Durchsage', 'Alle', 'Hotel', 'Radio', 'Dr. Berg', 'Dr. Reuter', 'Ausschnitt 2 · Dr. Brenner', 'Text 1 · Anrufbeantworter', 'Kundenservice', 'Rezeption', 'Arztpraxis', '', null, undefined])(
        '%s: không đoán',
        (ten) => expect(gioiNguoiNoi(ten)).toBeNull(),
    );
});

describe('chia giọng trong một bài', () => {
    const chia = (...ten: (string | null)[]) => [...chiaGiong(ten).values()].join(' ');

    it('người nữ đầu tiên dùng giọng chính, người nam đầu tiên dùng giọng nam đầu; người thứ hai cùng giới có giọng khác', () => {
        const g = chiaGiong(['Mateus', 'Sofia', 'Mateus', 'Omar', 'Linh']);
        expect(Object.fromEntries(g)).toEqual({ Mateus: 'st3-m4', Sofia: 'st3-f4', Omar: 'st3-m1', Linh: 'st3-f1' });
    });

    it('không ghi tên, hay một người không rõ nam nữ: giọng chính', () => {
        expect(chia(null)).toBe(GIONG_CHINH);
        expect(chia('Durchsage')).toBe(GIONG_CHINH);
    });

    it('người không rõ nam nữ nhường giọng chính cho người nữ có tên, lấy bên ít người hơn', () => {
        expect(Object.fromEntries(chiaGiong(['Ansage', 'Frau Keller']))).toEqual({ Ansage: 'st3-m4', 'Frau Keller': 'st3-f4' });
        expect(Object.fromEntries(chiaGiong(['Ansage', 'Mann', 'Frau']))).toEqual({ Ansage: 'st3-f1', Mann: 'st3-m4', Frau: 'st3-f4' });
        expect(Object.fromEntries(chiaGiong(['Hotel', 'Herr Weber']))).toEqual({ Hotel: 'st3-f4', 'Herr Weber': 'st3-m4' });
    });

    it('năm người cùng giới có năm giọng, người thứ sáu quay lại giọng đầu', () => {
        const ten = ['Anna', 'Lena', 'Linh', 'Jana', 'Sofia', 'Yuki'];
        const g = ten.map((x) => chiaGiong(ten).get(x));
        expect(new Set(g.slice(0, 5)).size).toBe(5);
        expect(g[5]).toBe(g[0]);
    });

    it('giongTungCau: theo thứ tự câu, câu không có tên dùng giọng của người không tên', () => {
        expect(giongTungCau([{ speaker: 'A' }, { speaker: 'B' }, { speaker: 'A' }])).toEqual(['st3-f4', 'st3-m4', 'st3-f4']);
        expect(giongTungCau([{}, { speaker: null }])).toEqual([GIONG_CHINH, GIONG_CHINH]);
        expect(giongTungCau([])).toEqual([]);
    });
});
