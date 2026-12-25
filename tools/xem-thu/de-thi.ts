// API giả cho chế độ thi (đề thi thử đợt 26): đề 30 dựng từ đề tự soạn goethe-a1-01, đề 31 từ goethe-b1-01-p (bài nói dài), chấm ngay
// trong trình duyệt như LamDe::nopBai. Chỉ để xem thử và chụp ảnh: điểm AI là số cố định.
import a1 from '../../database/data/de-thi/goethe-a1-01.json';
import b1p from '../../database/data/de-thi/goethe-b1-01-p.json';

type Muc = unknown | ((url: URL, body: unknown) => unknown);
type Cau = { q: string; a: string; sai: string[]; ev: string };
type CauViet = { id: string; sentence: string; keyword: string; sample: string; checks: { id: string; desc: string }[] };
type Phan = { ma: string; ky_nang: string; ten: string; diem: number; cau_viet?: CauViet[]; cau?: Cau[]; doan?: string[]; loi_thoai?: [string | null, string][]; kieu_nghe?: 'file'; kieu?: string; de?: string; o?: { id: string; label: string; key: string; accept?: string[] }[]; y?: string[]; so_tu?: number; mau?: string; giay?: number; giay_min?: number; giay_max?: number };
/** thang null: đề tự ghép không theo chứng chỉ (tính phần trăm, đạt từ 60%); pass_points null: đề luyện một phần thi, không kết luận đạt. */
type De = { ten: string; phut: number; gioi_thieu: string; thang: { raw_max: number; scaled_max: number; factor: number; pass_points: number | null } | null; phan: Phan[] };

const DUONG: Record<string, string> = { read: 'doc', listen: 'nghe', write: 'viet', speak: 'noi' };
const PHUT: Record<string, Record<string, number>> = { a1: { listen: 20, read: 25, write: 20, speak: 15 } };
const LAN = [2, 1, 2];

export function taoDeGia(setId: number, luotId: number, de: De, ho: string | null): Record<string, Muc> {
    const api: Record<string, Muc> = {};
    const parts = de.phan.map((p, i) => ({ id: setId * 100 + i + 1, skill: p.ky_nang, title: p.ten, points: p.diem, content_id: setId * 100 + i + 1 }));
    const modules: { skill: string; minutes: number | null; parts: number[] }[] = [];
    for (const p of parts) {
        const cuoi = modules[modules.length - 1];
        if (cuoi?.skill === p.skill) cuoi.parts.push(p.id);
        else modules.push({ skill: p.skill, minutes: null, parts: [p.id] });
    }
    for (const m of modules) m.minutes = modules.length === 1 ? de.phut : ho ? (PHUT[ho]?.[m.skill] ?? null) : null;
    let soNghe = 0;
    const plays = Object.fromEntries(parts.filter((p) => p.skill === 'listen').map((p) => [p.id, LAN[soNghe++] ?? 2]));
    const kq = new Map<number, { score: number; detail: Record<string, number> }>();
    let xong = false;
    const luaChon = (c: Cau) => (c.sai.length > 3 ? [c.a, ...c.sai].sort((x, y) => x.localeCompare(y, 'de', { numeric: true })) : [...c.sai, c.a].sort((x, y) => (x.length % 3) - (y.length % 3) || x.localeCompare(y)));
    const maCau = (pi: number, k: number) => parts[pi].id * 100 + k + 1;

    de.phan.forEach((p, pi) => {
        const id = parts[pi].id;
        const chung = { id, title: p.ten, level: 'A1' };
        const questions = p.cau?.map((c, k) => ({ id: maCau(pi, k), kind: 'detail', question: c.q, options: luaChon(c) }));
        let data: unknown;
        if (p.ky_nang === 'read') data = { ...chung, kind: 'story', words: 120, intro: null, paragraphs: p.doan, source: null, source_url: null, read: false, quiz: null, questions };
        else if (p.ky_nang === 'listen') {
            const segments = (p.loi_thoai ?? []).map(([speaker, text], k) => ({ id: id * 100 + k, start_ms: k * 10000, end_ms: k * 10000 + 9999, text, speaker }));
            data = { ...chung, kind: p.kieu_nghe ?? 'tts', timed: true, passed: 0, own: false, audio_url: p.kieu_nghe ? '/mau/im-cafe.wav' : null, video_id: null, segment_count: segments.length, progress: {}, transcript: null, segments, questions };
        } else if (p.ky_nang === 'write') {
            const form = p.kieu === 'form';
            const vietLai = p.kieu === 'rewrite';
            data = { ...chung, prompt: p.de, note: null, points: form || vietLai ? [] : p.y, min_words: form || vietLai ? 10 : p.so_tu, kind: p.kieu, items: form ? p.o?.map((o) => ({ id: o.id, label: o.label })) : vietLai ? p.cau_viet : undefined, criteria: [], max: p.diem, sample: form || vietLai ? null : p.mau, submissions: [], latest: null, quota: { limit: 10, used: 0, reset_at: 0 } };
        } else {
            const dai = p.kieu === 'long';
            data = { ...chung, prompt: p.de, note: null, points: p.y, max_seconds: dai ? 30 : p.giay, kind: dai ? 'long' : 'short', min_seconds: dai ? p.giay_min : undefined, long_seconds: dai ? p.giay_max : undefined, min_words: dai ? p.so_tu : undefined, sample: p.mau, submissions: [], latest: null, quota: { limit: 10, used: 0, reset_at: 0 }, mode: 'azure' };
        }
        api[`/api/v1/${DUONG[p.ky_nang]}/${id}`] = { data };

        if (p.ky_nang === 'speak') {
            const cau = (p.mau ?? '').split(/(?<=[.!?])\s+/);
            api[`/api/v1/noi/${id}/nghe-tam`] = (_: URL, b: unknown) => ({ data: { seq: (b as { seq: number }).seq, text: cau[(b as { seq: number }).seq] ?? '' } });
            const luotNoi = { id: id * 10, attempt: 1, created_at: 1766600000, provider: 'azure', transcript: cau.slice(0, 3).join(' '), scores: { overall: 76, pron: 78, fluency: 72, vocab: 85, grammar: 80 }, words: [], vocab_comment: '', grammar_comment: '', content: '', errors: [{ wrong: 'Ich komme von Vietnam.', right: 'Ich komme aus Vietnam.', why: 'Herkunft: aus + Land.' }], corrected: '', versions: { simple: { de: '', vi: '' }, neutral: { de: '', vi: '' }, advanced: { de: '', vi: '' } }, tips: [] };
            const cham = () => {
                kq.set(id, { score: Math.round(p.diem * 0.75), detail: { attempt_id: id * 10, overall: 76 } });
                return { data: luotNoi, meta: { cached: false, limit: 50, used: 1, remaining: 49, reset_at: 0 }, quota: { limit: 10, used: 1, reset_at: 0 }, exam: { recorded: true } };
            };
            api[`/api/v1/noi/${id}/nop`] = cham;
            api[`/api/v1/noi/${id}/nop/dai`] = cham;
            api[`/api/v1/noi/${id}/luot/${id * 10}`] = { data: luotNoi };
        }
        if (p.ky_nang === 'write' && p.kieu === 'free') {
            const baiNop = (text: string) => ({ id: id * 10, attempt: 1, created_at: 1766600000, words: text.split(/\s+/).length, score: 8, max: 10, text, criteria: [{ code: 'task', name: 'Aufgabe', max: 9, score: 8, comment: '' }, { code: 'form', name: 'Kommunikative Gestaltung', max: 6, score: 4, comment: '' }], errors: [{ wrong: 'ich möchte Volleyball spielen', right: 'ich möchte bei Ihnen Volleyball spielen', why: '„bei Ihnen“ fehlt.' }], corrected: '', summary: '', tips: [] });
            let cuoi = '';
            api[`/api/v1/viet/${id}/nop`] = (_: URL, b: unknown) => {
                cuoi = (b as { text: string }).text;
                kq.set(id, { score: Math.round(p.diem * 0.8), detail: { submission_id: id * 10, score: 8, max: 10 } });
                return { data: baiNop(cuoi), meta: { cached: false, limit: 50, used: 1, remaining: 49, reset_at: 0 }, quota: { limit: 10, used: 1, reset_at: 0 }, exam: { recorded: true } };
            };
            api[`/api/v1/viet/${id}/bai/${id * 10}`] = () => ({ data: baiNop(cuoi || (p.mau ?? '')) });
        }
    });

    const luot = () => {
        const cacPhan = parts.map((p) => ({ ...p, done: kq.has(p.id), score: kq.get(p.id)?.score ?? null, detail: kq.get(p.id)?.detail ?? null }));
        const tho = cacPhan.reduce((a, p) => a + (p.score ?? 0), 0);
        const thang = de.thang;
        const max = thang?.raw_max ?? parts.reduce((a, p) => a + p.points, 0);
        const phanTram = Math.round((tho * 100) / max);
        const quyDoi = thang ? Math.min(thang.scaled_max, Math.round(tho * thang.factor)) : 0;
        const dat = thang ? (thang.pass_points === null ? null : quyDoi >= thang.pass_points) : phanTram >= 60;
        const skills = [...new Set(parts.map((p) => p.skill))].map((skill) => {
            const cua = cacPhan.filter((p) => p.skill === skill);
            const score = cua.reduce((a, p) => a + (p.score ?? 0), 0);
            const max = cua.reduce((a, p) => a + p.points, 0);
            return { skill, score, max, percent: Math.round((score * 100) / max) };
        });
        return {
            id: luotId, set_id: setId, no: 1, status: xong ? 'done' : 'doing', started_at: 1766600000, deadline_at: 1766600000 + de.phut * 60 + 1800, finished_at: xong ? 1766603000 : null, parts: cacPhan,
            skills: xong ? skills : [], score: xong ? tho : null, max: xong ? max : null, percent: xong ? phanTram : null, passed: xong ? dat : null,
            ...(xong && thang ? { scaled: { score: quyDoi, max: thang.scaled_max, pass_points: thang.pass_points } } : {}),
        };
    };
    const chiTiet = () => ({
        id: setId, title: de.ten, intro: de.gioi_thieu, level: 'A1', minutes: de.phut, pass_percent: 60, max: de.thang?.raw_max ?? parts.reduce((a, p) => a + p.points, 0), parts, format: { modules, plays },
        attempts: xong ? [{ id: luotId, no: 1, finished_at: 1766603000, percent: luot().percent, passed: luot().passed }] : [], doing: null, quota: null,
        certificate: de.thang ? 'Format Goethe-Zertifikat A1' : null, scoring: de.thang ? { raw_max: de.thang.raw_max, scaled_max: de.thang.scaled_max, pass_points: de.thang.pass_points } : undefined,
    });
    api[`/api/v1/de-luyen/${setId}`] = () => ({ data: chiTiet() });
    api[`/api/v1/de-luyen/${setId}/bat-dau`] = () => {
        xong = false;
        kq.clear();
        return { data: luot() };
    };
    api[`/api/v1/de-luyen/luot/${luotId}`] = () => ({ data: luot() });
    api[`/api/v1/de-luyen/luot/${luotId}/nop`] = () => {
        xong = true;
        return { data: luot() };
    };
    api[`/api/v1/de-luyen/${setId}/nop-bai`] = (_: URL, b: unknown) => {
        const than = b as { final: boolean; parts: { part: number; answers?: { question_id: number; choice: string }[]; fields?: Record<string, string>; items?: { id: string; answer: string; checks: string[] }[]; self?: { done: boolean[]; language: number } }[] };
        const ra: Record<string, unknown> = {};
        for (const x of than.parts) {
            const pi = parts.findIndex((p) => p.id === x.part);
            const p = de.phan[pi];
            let score = 0;
            let detail: Record<string, number> = {};
            let review: unknown = null;
            if (p.cau) {
                const results = p.cau.map((c, k) => {
                    const chon = x.answers?.find((a) => a.question_id === maCau(pi, k));
                    return { question_id: maCau(pi, k), correct: chon?.choice === c.a, answer: c.a, evidence: c.ev, ...(chon ? {} : { answered: false }) };
                });
                const dung = results.filter((r) => r.correct).length;
                score = Math.round((p.diem * dung) / p.cau.length);
                detail = { correct: dung, total: p.cau.length };
                review = results;
            } else if (p.kieu === 'rewrite') {
                const items = (p.cau_viet ?? []).map((c) => {
                    const gui = x.items?.find((i) => i.id === c.id);
                    const answer = (gui?.answer ?? '').trim();
                    const co = answer !== '' && answer.toLowerCase().includes(c.keyword.toLowerCase());
                    return { id: c.id, answer, keyword_ok: co, score: co ? c.checks.filter((k) => gui?.checks.includes(k.id)).length : 0, max: c.checks.length, sample: c.sample };
                });
                const duoc = items.reduce((a, r) => a + r.score, 0);
                const max = items.reduce((a, r) => a + r.max, 0);
                score = Math.round((p.diem * duoc) / Math.max(1, max));
                detail = { score: duoc, max, self: 1, done: duoc, total: max };
                review = items;
            } else if (p.kieu === 'form') {
                const fields = (p.o ?? []).map((o) => {
                    const value = (x.fields?.[o.id] ?? '').trim();
                    return { id: o.id, label: o.label, value, correct: [o.key, ...(o.accept ?? [])].some((d) => d.toLowerCase() === value.toLowerCase()), key: o.key };
                });
                const dung = fields.filter((f) => f.correct).length;
                score = Math.round((p.diem * dung) / fields.length);
                detail = { score: dung, max: fields.length };
                review = fields;
            } else {
                const n = Math.max(1, p.y?.length ?? 0);
                const k = x.self?.done.filter(Boolean).length ?? 0;
                const muc = x.self?.language ?? 0;
                score = x.self ? Math.floor((2 * p.diem * k * (4 + 3 * muc) + 10 * n) / (20 * n)) : 0;
                detail = { self: 1, done: k, total: n, language: muc };
            }
            const ghi = !kq.has(x.part);
            if (ghi) kq.set(x.part, { score, detail });
            ra[x.part] = { recorded: ghi, score: kq.get(x.part)?.score ?? null, points: p.diem, review };
        }
        if (than.final) xong = true;
        return { data: { attempt: luot(), parts: ra } };
    };
    return api;
}

// Đề 32: đề luyện Viết có viết lại câu với từ bắt buộc (như các đề C2 của dữ liệu Đức–Anh); câu tự đặt cho bản xem thử
const O_KIEM = [
    { id: 'meaning', desc: 'Preserve the original meaning, including essential nuances.' },
    { id: 'form', desc: 'Keep the keyword unchanged in a complete, grammatically correct sentence.' },
];
const CAU_VIET: [string, string, string][] = [
    ['Es regnete stark, aber das Spiel fand statt.', 'Obwohl', 'Obwohl es stark regnete, fand das Spiel statt.'],
    ['Der Bericht muss bis Freitag fertig sein.', 'spätestens', 'Der Bericht muss spätestens am Freitag fertig sein.'],
    ['Sie hat keine Zeit, deshalb kommt sie nicht zur Besprechung.', 'weil', 'Sie kommt nicht zur Besprechung, weil sie keine Zeit hat.'],
    ['Man vermutet, dass die Preise im nächsten Jahr weiter steigen.', 'Vermutung', 'Es besteht die Vermutung, dass die Preise im nächsten Jahr weiter steigen.'],
    ['Die Stadt hat entschieden, die alte Brücke zu schließen.', 'Entscheidung', 'Die Stadt hat die Entscheidung getroffen, die alte Brücke zu schließen.'],
];
const VIET_C2: De = {
    // Tên dài như 15 đề C2 trên web thật: dòng lớn của bìa chỉ lấy phần trước dấu hai chấm
    ten: 'Goethe-Zertifikat C2: Großes Deutsches Sprachdiplom · Schreiben 01',
    phut: 80,
    gioi_thieu: 'Übungssatz von Lernbuch. Das ist keine offizielle Prüfung.',
    thang: { raw_max: 100, scaled_max: 100, factor: 1, pass_points: 60 },
    phan: [
        {
            ma: 's1', ky_nang: 'write', ten: 'Sätze umformen', diem: 20, kieu: 'rewrite',
            de: `Formulieren Sie die Sätze so um, dass ihre Bedeutung erhalten bleibt. Verwenden Sie das vorgegebene Wort unverändert. Schreiben Sie vollständige Sätze.\n${CAU_VIET.map(([s, k], i) => `${i + 1}. ${s} (${k})`).join('\n')}`,
            cau_viet: CAU_VIET.map(([sentence, keyword, sample], i) => ({ id: String(i + 1), sentence, keyword, sample, checks: O_KIEM })),
        },
        {
            ma: 's2', ky_nang: 'write', ten: 'Kommentar zur Arbeitswelt', diem: 80, kieu: 'free',
            de: 'In vielen Betrieben wird diskutiert, ob Beschäftigte nach Feierabend erreichbar sein müssen.\n\nSchreiben Sie einen Kommentar für eine Zeitung.',
            y: ['Ihre Position', 'Ein Beispiel aus dem Alltag', 'Ein Vorschlag für Betriebe'], so_tu: 350,
            mau: 'Wer abends noch dienstliche Nachrichten liest, kommt nicht zur Ruhe. Deshalb brauchen Betriebe klare Regeln.',
        },
    ],
};

// Đề 33: đề tự ghép bốn kỹ năng, cả đề một đồng hồ, bài nghe kiểu file chỉ có lời thoại: như đề mẫu "Übungstest A1" của test
// trình duyệt (NoiDungThuSeeder::deLuyenMau). Đề 34: đề luyện Viết A1 theo chứng chỉ (biểu mẫu và tin nhắn), không có ngưỡng đạt.
const DE_MAU: De = {
    ten: 'Übungstest A1',
    phut: 20,
    gioi_thieu: 'Đề mẫu bốn kỹ năng.',
    thang: null,
    phan: [
        {
            ma: 'l', ky_nang: 'read', ten: 'Im Supermarkt', diem: 25,
            doan: ['Heute ist Samstag. Anna geht in den Supermarkt. Sie braucht Brot, Milch und Äpfel.', 'Das Brot ist frisch und kostet zwei Euro. Die Milch findet Anna nicht. Sie fragt eine Verkäuferin: „Entschuldigung, wo ist die Milch?“ Die Verkäuferin sagt: „Die Milch steht neben dem Käse.“', 'Anna kauft auch sechs Äpfel. An der Kasse bezahlt sie mit Karte. Dann geht sie nach Hause und frühstückt mit ihrem Bruder.'],
            cau: [
                { q: 'Worum geht es im Text?', a: 'Anna kauft im Supermarkt ein.', sai: ['Anna arbeitet im Supermarkt.', 'Anna kocht mit ihrem Bruder.'], ev: 'Anna geht in den Supermarkt.' },
                { q: 'Was findet Anna nicht?', a: 'die Milch', sai: ['das Brot', 'die Äpfel'], ev: 'Die Milch findet Anna nicht.' },
                { q: 'Wie bezahlt Anna?', a: 'mit Karte', sai: ['bar', 'gar nicht'], ev: 'An der Kasse bezahlt sie mit Karte.' },
            ],
        },
        {
            ma: 'h', ky_nang: 'listen', ten: 'Im Café', diem: 25, kieu_nghe: 'file',
            loi_thoai: [[null, 'Guten Morgen.'], [null, 'Ich hätte gern einen Kaffee.'], [null, 'Danke schön.']],
            cau: [
                { q: 'Was möchte die Person?', a: 'einen Kaffee', sai: ['einen Tee', 'ein Wasser'], ev: 'Ich hätte gern einen Kaffee.' },
                { q: 'Welche Tageszeit ist es?', a: 'Morgen', sai: ['Abend', 'Nacht'], ev: 'Guten Morgen.' },
            ],
        },
        {
            ma: 's', ky_nang: 'write', kieu: 'free', ten: 'E-Mail: Einladung zum Geburtstag', diem: 25, so_tu: 30,
            de: 'Sie haben am Samstag Geburtstag und machen eine Party. Schreiben Sie eine E-Mail an Ihre Freundin Lena.',
            y: ['Warum schreiben Sie?', 'Wann und wo ist die Party?', 'Was soll Lena mitbringen?'],
            mau: 'Liebe Lena,\n\nich habe am Samstag Geburtstag und mache eine Party. Ich lade dich herzlich ein. Die Party beginnt um 18 Uhr bei mir zu Hause. Kannst du bitte einen Salat mitbringen?\n\nViele Grüße\nAnna',
        },
        { ma: 'p', ky_nang: 'speak', ten: 'Sich vorstellen', diem: 25, giay: 30, de: 'Stellen Sie sich vor.', y: ['Wie heißen Sie?', 'Woher kommen Sie?', 'Wo wohnen Sie?', 'Was machen Sie beruflich?'], mau: 'Ich heiße Anna und ich komme aus Vietnam. Ich lerne Deutsch, weil ich in Deutschland arbeiten möchte.' },
    ],
};
const VIET_A1: De = {
    ten: 'Goethe-Zertifikat A1 · Schreiben 01',
    phut: 20,
    gioi_thieu: 'Übungssatz von Lernbuch. Das ist keine offizielle Prüfung.',
    thang: { raw_max: 15, scaled_max: 25, factor: 1.66, pass_points: null },
    phan: [
        {
            ma: 's1', ky_nang: 'write', kieu: 'form', ten: 'Anmeldung Sprachkurs', diem: 5, de: 'Herr Lang meldet sich zum Kurs an. Füllen Sie das Formular aus.',
            o: [{ id: '1', label: 'Vorname', key: 'Peter' }, { id: '2', label: 'Familienname', key: 'Lang' }, { id: '3', label: 'Geburtsdatum', key: '5.3.1990', accept: ['05.03.1990'] }, { id: '4', label: 'Telefonnummer', key: '030 12345' }, { id: '5', label: 'Wohnort', key: 'Bonn' }],
        },
        { ma: 's2', ky_nang: 'write', kieu: 'free', ten: 'Nachricht an Tom', diem: 10, so_tu: 30, de: 'Sie wollen mit Tom ins Kino gehen.\nSchreiben Sie eine kurze Nachricht.', y: ['Wann?', 'Welcher Film?', 'Wo treffen?'], mau: 'Musterantwort für Nachricht an Tom.' },
    ],
};

export const API_THI: Record<string, Muc> = {
    ...taoDeGia(30, 300, a1 as unknown as De, 'a1'),
    ...taoDeGia(31, 310, b1p as unknown as De, null),
    ...taoDeGia(32, 320, VIET_C2, null),
    ...taoDeGia(33, 330, DE_MAU, null),
    ...taoDeGia(34, 340, VIET_A1, null),
};
