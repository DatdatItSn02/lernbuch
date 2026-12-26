// Đề thi thử đợt 26: dựng tờ đề của chế độ thi từ dữ liệu các API sẵn có.
import { describe, expect, it } from 'vitest';
import { CAU_VIET_LAI, DE_VIET_C2, deThiMau, NOI_DUNG_C2 } from '../../../test/deThiGia';
import type { DeChiTiet } from '../deLuyen';
import { LENH_VIET_LAI } from './cauLenh';
import { aiCham, cauCuaDoan, duongNoiDung, lamDuoc, lenhVietLai, phutVe, tachDoan, tachKhoi, tachTenPhan, taoCau, taoDeThi, type NoiDungPhan, type PhanNghe, type PhanNoi, type PhanThi } from './deThi';

const cau = (id: number, question: string, options: string[]) => ({ id, kind: 'detail' as const, question, options });

describe('tachTenPhan', () => {
    it('tách "Kỹ năng, Teil N: tên"; tên không theo lối này thì giữ nguyên', () => {
        expect(tachTenPhan('Hören, Teil 1: Kurze Gespräche')).toEqual({ teil: 'Teil 1', ten: 'Kurze Gespräche' });
        expect(tachTenPhan('  Schreiben,  Teil  2 :  Eine E-Mail ')).toEqual({ teil: 'Teil 2', ten: 'Eine E-Mail' });
        expect(tachTenPhan('Sprechen, Aufgabe 3')).toEqual({ teil: 'Aufgabe 3', ten: '' });
        expect(tachTenPhan('Im Supermarkt')).toEqual({ teil: null, ten: 'Im Supermarkt' });
        expect(tachTenPhan('Brief: Teil 1, kurz')).toEqual({ teil: null, ten: 'Brief: Teil 1, kurz' });
    });
});

describe('taoCau', () => {
    it('lấy số in sẵn trong câu ("12. …"); không có thì dùng số thứ tự', () => {
        expect(taoCau(cau(5, '12. Wo ist das Büro?', ['x', 'y', 'z']), 3)).toMatchObject({ id: 5, so: 12, q: 'Wo ist das Büro?' });
        expect(taoCau(cau(5, ' Wo ist das Büro? ', ['x', 'y', 'z']), 3)).toMatchObject({ so: 3, q: 'Wo ist das Büro?' });
    });

    it('đúng sai: luôn Richtig trước Falsch, ký hiệu R F; Ja, Nein cũng vậy', () => {
        expect(taoCau(cau(1, 'a', ['Falsch', 'Richtig']), 1)).toMatchObject({ o: ['Richtig', 'Falsch'], kyHieu: ['R', 'F'], kieu: 'rf', coMa: false });
        expect(taoCau(cau(1, 'a', ['Nein', 'Ja']), 1)).toMatchObject({ o: ['Ja', 'Nein'], kyHieu: ['J', 'N'], kieu: 'rf' });
    });

    it('ba lựa chọn: a b c theo thứ tự máy chủ trả; lựa chọn "anderer…", "keine…" luôn đứng cuối', () => {
        expect(taoCau(cau(1, 'a', ['Im Café.', 'Am Kino.', 'Bei Jonas.']), 1)).toMatchObject({ o: ['Im Café.', 'Am Kino.', 'Bei Jonas.'], kyHieu: ['a', 'b', 'c'], kieu: 'abc' });
        expect(taoCau(cau(1, 'a', ['anderer Stock', '1. Stock', '2. Stock']), 1).o).toEqual(['1. Stock', '2. Stock', 'anderer Stock']);
    });

    it('lựa chọn có mã (Anzeige A …): ô chỉ in chữ cái, lựa chọn lẻ là ô 0 đứng cuối', () => {
        const c = taoCau(cau(1, 'a', ['Keine Anzeige passt.', 'Anzeige A', 'Anzeige B', 'Anzeige C', 'Anzeige D', 'Anzeige E']), 1);
        expect(c).toMatchObject({ kieu: 'ma', coMa: true });
        expect(c.o).toEqual(['Anzeige A', 'Anzeige B', 'Anzeige C', 'Anzeige D', 'Anzeige E', 'Keine Anzeige passt.']);
        expect(c.kyHieu).toEqual(['A', 'B', 'C', 'D', 'E', '0']);
        // Bốn lựa chọn có chữ cái ở cuối vẫn là a b c d: chưa đủ dài để là bảng quảng cáo
        expect(taoCau(cau(1, 'a', ['Bild A', 'Bild B', 'Bild C', 'Bild D']), 1)).toMatchObject({ kieu: 'abc', kyHieu: ['a', 'b', 'c', 'd'] });
    });
});

describe('tachKhoi', () => {
    it('dòng "## Tên" mở một khối; đoạn trước khối đầu thành khối không tên; khối rỗng bỏ', () => {
        expect(tachKhoi(['Vorwort', '## Text 1', 'Hallo Anna,', 'wie geht es dir?', '## Text 2', 'Liebe Frau Roth,'])).toEqual([
            { dau: null, chu: ['Vorwort'], muc: false },
            { dau: 'Text 1', chu: ['Hallo Anna,', 'wie geht es dir?'], muc: false },
            { dau: 'Text 2', chu: ['Liebe Frau Roth,'], muc: false },
        ]);
        expect(tachKhoi([])).toEqual([]);
    });

    it('khối gồm các dòng "Nhãn: nội dung" (bảng tầng, loạt quảng cáo) là khối mục; một dòng dẫn không làm mất', () => {
        expect(tachKhoi(['## Anzeigen', 'Sprachschule am Park: Deutsch A1.', 'Abendschule Nord: Dienstag.'])[0].muc).toBe(true);
        expect(tachKhoi(['## Wegweiser', 'Kaufhaus Lindner', '1. Stock: Kleidung', '2. Stock: Möbel'])[0].muc).toBe(true);
        expect(tachKhoi(['## Brief', 'Liebe Anna: eine Frage.', 'Wie geht es dir?', 'Bis bald.'])[0].muc).toBe(false);
    });
});

describe('tachDoan, cauCuaDoan', () => {
    const loi = (speaker: string | undefined, text: string) => ({ speaker, text });

    it('mỗi dòng Ansage mở một đoạn, số lấy từ dòng đó; mỗi người nói một số thứ tự, Ansage là 0', () => {
        const d = tachDoan([loi('Ansage', 'Nummer 1.'), loi('Frau', 'Guten Tag.'), loi('Mann', 'Hallo.'), loi('Ansage', 'Nummer 2.'), loi('Mann', 'Tschüs.')]);
        expect(d).toEqual([
            { so: 1, ansage: { chu: 'Nummer 1.', nguoi: 0, giong: 'st3-f1' }, loi: [{ chu: 'Guten Tag.', nguoi: 1, giong: 'st3-f4' }, { chu: 'Hallo.', nguoi: 2, giong: 'st3-m4' }] },
            { so: 2, ansage: { chu: 'Nummer 2.', nguoi: 0, giong: 'st3-f1' }, loi: [{ chu: 'Tschüs.', nguoi: 2, giong: 'st3-m4' }] },
        ]);
    });

    it('không có dòng Ansage nào: cả bài là một đoạn; đoạn Ansage không có lời thì bỏ', () => {
        expect(tachDoan([loi('Sprecher', 'Achtung!'), loi(undefined, 'Der Zug fährt ab.')])).toEqual([
            { so: null, ansage: null, loi: [{ chu: 'Achtung!', nguoi: 1, giong: 'st3-m4' }, { chu: 'Der Zug fährt ab.', nguoi: 2, giong: 'st3-f4' }] },
        ]);
        expect(tachDoan([loi('Ansage', 'Nummer 1.'), loi('Ansage', 'Nummer 2.'), loi('Frau', 'Ja.')])).toHaveLength(1);
        expect(tachDoan([])).toEqual([]);
    });

    it('câu đang nghe: số đoạn bằng số câu thì một câu, chia hết thì một nhóm, không thì không tô câu nào', () => {
        const p = (soDoan: number, soCau: number) => ({ doan: Array.from({ length: soDoan }, () => ({ so: null, ansage: null, loi: [] })), cau: Array.from({ length: soCau }, (_, k) => ({ id: 10 + k })) }) as unknown as PhanNghe;
        expect(cauCuaDoan(p(3, 3), 1)).toEqual([11]);
        expect(cauCuaDoan(p(2, 4), 1)).toEqual([12, 13]);
        expect(cauCuaDoan(p(2, 3), 0)).toEqual([]);
        expect(cauCuaDoan(p(1, 4), 0)).toEqual([]);
    });
});

const DE: DeChiTiet = {
    id: 9,
    title: 'Goethe-Format A1 · Übungstest 1',
    intro: 'Das ist keine offizielle Prüfung.',
    level: 'A1',
    minutes: 80,
    pass_percent: 60,
    max: 60,
    parts: [
        { id: 1, skill: 'listen', title: 'Hören, Teil 1: Kurze Gespräche', points: 6, content_id: 11 },
        { id: 2, skill: 'listen', title: 'Hören, Teil 2: Durchsagen', points: 4, content_id: 12 },
        { id: 3, skill: 'read', title: 'Lesen, Teil 1: Zwei E-Mails', points: 5, content_id: 13 },
        { id: 4, skill: 'write', title: 'Schreiben, Teil 1: Ein Formular', points: 5, content_id: 14 },
        { id: 5, skill: 'write', title: 'Schreiben, Teil 2: Eine E-Mail', points: 10, content_id: 15 },
        { id: 6, skill: 'speak', title: 'Sprechen, Teil 1: Sich vorstellen', points: 3, content_id: 16 },
        { id: 7, skill: 'speak', title: 'Vortrag', points: 12, content_id: 17 },
    ],
    attempts: [],
    doing: null,
    quota: null,
    scoring: { raw_max: 60, scaled_max: 100, pass_points: 60 },
    format: {
        modules: [
            { skill: 'listen', minutes: 20, parts: [1, 2] },
            { skill: 'read', minutes: 25, parts: [3] },
            { skill: 'write', minutes: 20, parts: [4, 5] },
            { skill: 'speak', minutes: 15, parts: [6, 7] },
        ],
        plays: { '1': 2, '2': 1 },
    },
};

const baiNghe = (questions: ReturnType<typeof cau>[], segments: { text: string; speaker: string | null }[]) => ({ kind: 'tts', audio_url: null, video_id: null, questions, segments }) as unknown as NoiDungPhan;
const ND = new Map<number, NoiDungPhan>([
    [1, baiNghe([cau(101, 'Wo?', ['a1', 'a2', 'a3']), cau(102, 'Was?', ['b1', 'b2', 'b3'])], [{ speaker: 'Ansage', text: 'Nummer 1.' }, { speaker: 'Frau', text: 'Hier.' }, { speaker: 'Ansage', text: 'Nummer 2.' }, { speaker: 'Mann', text: 'Da.' }])],
    [2, baiNghe([cau(201, 'Der Zug ist da.', ['Falsch', 'Richtig'])], [{ speaker: 'Sprecher', text: 'Achtung.' }])],
    [3, { questions: [cau(301, '7. Marek wohnt in Hamburg.', ['Richtig', 'Falsch']), { ...cau(302, 'offen', []), type: 'open' }], paragraphs: ['## Text 1', 'Hallo Anna,'] } as unknown as NoiDungPhan],
    [4, { kind: 'form', prompt: 'Helfen Sie Carla.\n\nSchreiben Sie.', items: [{ id: 1, label: 'Familienname' }, { id: 'ort', label: 'Wohnort' }], points: [], min_words: 10, sample: null } as unknown as NoiDungPhan],
    [5, { kind: 'free', prompt: 'Schreiben Sie eine E-Mail.', points: ['Warum?', 'Wann?'], min_words: 30, sample: 'Sehr geehrte …' } as unknown as NoiDungPhan],
    [6, { kind: 'short', prompt: 'Stellen Sie sich vor.', points: ['Name', 'Alter'], max_seconds: 30, sample: 'Ich heiße …', mode: 'azure' } as unknown as NoiDungPhan],
    [7, { kind: 'long', prompt: 'Halten Sie einen Vortrag.', points: [], max_seconds: 30, long_seconds: 210, min_seconds: 150, mode: 'browser' } as unknown as NoiDungPhan],
]);

describe('taoDeThi', () => {
    const thi = taoDeThi(DE, ND);

    it('phần thi theo format của máy chủ, chỉ số trỏ vào danh sách phần; thang điểm và ngưỡng', () => {
        expect(thi.moDun).toEqual([
            { skill: 'listen', phut: 20, phan: [0, 1] },
            { skill: 'read', phut: 25, phan: [2] },
            { skill: 'write', phut: 20, phan: [3, 4] },
            { skill: 'speak', phut: 15, phan: [5, 6] },
        ]);
        expect(thi).toMatchObject({ id: 9, ten: DE.title, phut: 80, thang: { max: 100, dat: 60 }, datPhanTram: 60 });
    });

    it('Nghe: số lần theo plays, đoạn theo Ansage, số câu chạy tiếp trong phần thi, câu lệnh đúng số lần', () => {
        const [n1, n2] = thi.phan as PhanNghe[];
        expect(n1).toMatchObject({ id: 1, contentId: 11, diem: 6, teil: 'Teil 1', ten: 'Kurze Gespräche', lan: 2 });
        expect(n1.doan.map((d) => d.so)).toEqual([1, 2]);
        expect(n1.cau.map((c) => c.so)).toEqual([1, 2]);
        expect(n1.lenh).toBe('Was ist richtig? Kreuzen Sie an: a, b oder c. Sie hören jeden Text zweimal.');
        expect(n2.lan).toBe(1);
        expect(n2.cau.map((c) => c.so)).toEqual([3]);
        expect(n2.lenh).toBe('Richtig oder falsch? Kreuzen Sie an. Sie hören jeden Text einmal.');
    });

    it('số câu chạy tiếp chỉ đếm câu chọn đáp án: câu mở đứng trước không làm nhảy số', () => {
        const de: DeChiTiet = { ...DE, parts: DE.parts.slice(2, 3).concat({ id: 8, skill: 'read', title: 'Lesen, Teil 2: Anzeigen', points: 5, content_id: 18 }), format: { modules: [{ skill: 'read', minutes: 25, parts: [3, 8] }], plays: {} } };
        const nd = new Map<number, NoiDungPhan>([
            [3, { questions: [cau(301, 'Marek wohnt in Hamburg.', ['Richtig', 'Falsch']), { ...cau(302, 'offen', []), type: 'open' }], paragraphs: ['Hallo'] } as unknown as NoiDungPhan],
            [8, { questions: [cau(801, 'Was passt?', ['x', 'y', 'z'])], paragraphs: ['Anzeige'] } as unknown as NoiDungPhan],
        ]);
        const t2 = taoDeThi(de, nd);
        expect(t2.phan.map((p) => (p.skill === 'read' ? p.cau.map((c) => c.so) : []))).toEqual([[1], [2]]);
    });

    it('Đọc: khối theo "##", câu mang số in sẵn, bỏ dạng câu không phải chọn đáp án', () => {
        const d = thi.phan[2];
        expect(d).toMatchObject({ skill: 'read', khoi: [{ dau: 'Text 1', chu: ['Hallo Anna,'], muc: false }], lenh: 'Lesen Sie die Texte und die Aufgaben. Kreuzen Sie an: richtig oder falsch.' });
        expect(d.skill === 'read' && d.cau.map((c) => [c.id, c.so])).toEqual([[301, 7]]);
    });

    it('Viết: biểu mẫu có các ô (mã thành chuỗi), đề tách đoạn; viết tự do có các ý, số từ, bài mẫu', () => {
        expect(thi.phan[3]).toMatchObject({ skill: 'write', kieu: 'form', de: ['Helfen Sie Carla.', 'Schreiben Sie.'], o: [{ id: '1', label: 'Familienname' }, { id: 'ort', label: 'Wohnort' }] });
        expect(thi.phan[4]).toMatchObject({ skill: 'write', kieu: 'free', y: ['Warum?', 'Wann?'], soTu: 30, mau: 'Sehr geehrte …' });
    });

    it('Nói: đề ngắn lấy max_seconds; đề dài lấy giới hạn trên và mốc tối thiểu; tên không theo lối Teil thì giữ nguyên', () => {
        expect(thi.phan[5]).toMatchObject({ skill: 'speak', kieu: 'short', giay: 30, giayMin: null, mau: 'Ich heiße …', mode: 'azure' });
        expect(thi.phan[6]).toMatchObject({ skill: 'speak', kieu: 'long', giay: 210, giayMin: 150, mau: null, mode: 'browser', teil: null, ten: 'Vortrag' });
    });

    it('thiếu nội dung một phần thì ném lỗi; máy chủ cũ không có format thì gom phần liền nhau, cả đề một đồng hồ, nghe hai lần', () => {
        expect(() => taoDeThi(DE, new Map([...ND].filter(([k]) => k !== 3)))).toThrow();
        const cu = taoDeThi({ ...DE, format: undefined }, ND);
        expect(cu.moDun.map((m) => [m.skill, m.phut, m.phan])).toEqual([['listen', null, [0, 1]], ['read', null, [2]], ['write', null, [3, 4]], ['speak', null, [5, 6]]]);
        expect((cu.phan[1] as PhanNghe).lan).toBe(2);
        expect(phutVe(cu, cu.moDun[0])).toBe(20);
        expect(phutVe(thi, thi.moDun[1])).toBe(25);
    });
});

describe('đề viết lại câu', () => {
    const c2 = deThiMau(DE_VIET_C2);

    it('đề luyện Viết theo chứng chỉ: không có format nên một phần thi Viết, cả đề một đồng hồ; phần viết lại câu mang từng câu, từ bắt buộc, câu mẫu, ô tự kiểm', () => {
        expect(c2.moDun).toEqual([{ skill: 'write', phut: null, phan: [0, 1] }]);
        expect(c2.khongLamDuoc).toEqual([]);
        expect(c2.phan[0]).toMatchObject({ id: 21, skill: 'write', kieu: 'rewrite', diem: 20, teil: null, ten: 'Sätze umformen' });
        expect(c2.phan[0].skill === 'write' && c2.phan[0].kieu === 'rewrite' && c2.phan[0].cau).toEqual(CAU_VIET_LAI);
        expect(c2.phan[1]).toMatchObject({ kieu: 'free', soTu: 350 });
    });

    it('câu lệnh: bỏ các dòng đánh số chép lại từng câu (đã thành từng câu trên tờ đề); dòng đánh số khác thì giữ; không còn gì thì dùng câu lệnh chung', () => {
        const de = c2.phan[0].skill === 'write' ? c2.phan[0].de : [];
        expect(de).toEqual(['Formulieren Sie die Sätze so um, dass ihre Bedeutung erhalten bleibt. Verwenden Sie das vorgegebene Wort unverändert.']);
        expect(lenhVietLai('Lesen Sie.\n1. Schreiben Sie ganze Sätze.\n2. Ich komme. (weil)', [{ sentence: 'Ich komme.' }])).toEqual(['Lesen Sie.\n1. Schreiben Sie ganze Sätze.']);
        expect(lenhVietLai('1. Ich komme. (weil)', [{ sentence: 'Ich komme.' }])).toEqual([LENH_VIET_LAI]);
        expect(lenhVietLai('', [])).toEqual([LENH_VIET_LAI]);
        // Câu rỗng trong dữ liệu không làm mất mọi dòng đánh số
        expect(lenhVietLai('1. Erster Hinweis', [{ sentence: '' }])).toEqual(['1. Erster Hinweis']);
    });

    it('AI không chấm đề viết lại câu (tự kiểm theo câu mẫu); viết tự do thì có', () => {
        expect(c2.phan.map((p) => aiCham(p, true, true))).toEqual([false, true]);
    });
});

describe('lamDuoc: phần chế độ thi trình bày được', () => {
    const q = (type?: string, options: string[] = ['a', 'b']) => ({ id: 1, kind: 'detail', question: 'x', options, ...(type ? { type } : {}) });
    const doc = (questions: unknown[]) => ({ questions, paragraphs: ['x'] }) as unknown as NoiDungPhan;
    const nghe = (questions: unknown[], segments: unknown[]) => ({ kind: 'tts', audio_url: null, video_id: null, questions, segments }) as unknown as NoiDungPhan;
    const LOI = [{ text: 'Hallo.', speaker: 'Frau' }];

    it('Đọc: câu chọn đáp án và đúng sai thì được, câu mở bỏ qua được; có câu ghép cặp, sắp thứ tự, điền từ, hoặc không có câu chọn nào thì không', () => {
        expect(lamDuoc({ skill: 'read' }, doc([q(), q('tfn', ['Richtig', 'Falsch']), q('open', [])]))).toBe(true);
        for (const loai of ['match', 'order', 'gap']) expect(lamDuoc({ skill: 'read' }, doc([q(), q(loai)]))).toBe(false);
        expect(lamDuoc({ skill: 'read' }, doc([q('open', [])]))).toBe(false);
        expect(lamDuoc({ skill: 'read' }, doc([]))).toBe(false);
    });

    it('Nghe: như Đọc, và phải có lời thoại để giọng của máy đọc', () => {
        expect(lamDuoc({ skill: 'listen' }, nghe([q()], LOI))).toBe(true);
        expect(lamDuoc({ skill: 'listen' }, nghe([q()], []))).toBe(false);
        expect(lamDuoc({ skill: 'listen' }, nghe([q()], [{ text: 'Nummer 1.', speaker: 'Ansage' }]))).toBe(false);
        expect(lamDuoc({ skill: 'listen' }, nghe([q('gap')], LOI))).toBe(false);
        expect(lamDuoc({ skill: 'listen' }, { kind: 'tts', segments: LOI } as unknown as NoiDungPhan)).toBe(false);
    });

    it('Viết: tự do, biểu mẫu có ô, viết lại câu có câu thì được; kiểu lạ hay không có ô nào thì không. Nói luôn được', () => {
        const viet = (kind: string, items?: unknown[]) => ({ kind, prompt: 'x', points: [], min_words: 1, sample: null, items }) as unknown as NoiDungPhan;
        expect(lamDuoc({ skill: 'write' }, viet('free'))).toBe(true);
        expect(lamDuoc({ skill: 'write' }, viet('form', [{ id: '1', label: 'Name' }]))).toBe(true);
        expect(lamDuoc({ skill: 'write' }, viet('rewrite', CAU_VIET_LAI))).toBe(true);
        expect(lamDuoc({ skill: 'write' }, viet('form', []))).toBe(false);
        expect(lamDuoc({ skill: 'write' }, viet('rewrite'))).toBe(false);
        expect(lamDuoc({ skill: 'write' }, viet('la'))).toBe(false);
        expect(lamDuoc({ skill: 'speak' }, { kind: 'short' } as unknown as NoiDungPhan)).toBe(true);
    });

    it('tờ đề ghi mã các phần chưa trình bày được; đề 9 và đề 12 thì không có phần nào', () => {
        expect(deThiMau().khongLamDuoc).toEqual([]);
        const hong = deThiMau(DE_VIET_C2, { ...NOI_DUNG_C2, '/viet/31': { kind: 'la', prompt: 'x', points: [], min_words: 1, sample: null } });
        expect(hong.khongLamDuoc).toEqual([21]);
    });
});

describe('duongNoiDung, aiCham', () => {
    it('đường API của từng kỹ năng', () => {
        expect((['read', 'listen', 'write', 'speak'] as const).map((skill) => duongNoiDung({ skill, content_id: 7 }))).toEqual(['/doc/7', '/nghe/7', '/viet/7', '/noi/7']);
    });

    it('AI chỉ chấm Viết tự do, và Nói khi đề ở chế độ Azure và máy ghi âm được; tài khoản không dùng được AI thì không', () => {
        const thi = taoDeThi(DE, ND);
        const co = (p: PhanThi, ai = true, may = true) => aiCham(p, ai, may);
        expect(thi.phan.map((p) => co(p))).toEqual([false, false, false, false, true, true, false]);
        expect(co(thi.phan[5], true, false)).toBe(false);
        expect(co(thi.phan[4], false)).toBe(false);
        expect(co({ ...(thi.phan[5] as PhanNoi), mode: 'off' })).toBe(false);
    });
});
