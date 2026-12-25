// Đề thi thử đợt 26: một đề nhỏ đủ bốn phần thi cho test của chế độ thi (trang bìa, trình thi, kết quả), kèm máy chủ giả.
import type { DeChiTiet, KetQuaPhanNop, LuotDe, PhanNop } from '../app/lib/deLuyen';
import { taoDeThi, type DeThi, type NoiDungPhan } from '../app/lib/thi/deThi';
import type { CauVietLai } from '../app/lib/viet';
import type { Tuyen } from './fakeApi';

const cau = (id: number, question: string, options: string[]) => ({ id, kind: 'detail', question, options });

/** Đề 9: Nghe (phần 1), Đọc (2), Viết biểu mẫu (3) và viết tự do (4), Nói (5); mỗi phần thi có đồng hồ riêng. */
export const DE_THI: DeChiTiet = {
    id: 9,
    title: 'Goethe-Format A1 · Übungstest 1',
    intro: 'Übungstest von Lernbuch. Das ist keine offizielle Prüfung.',
    level: 'A1',
    minutes: 80,
    pass_percent: 60,
    max: 30,
    parts: [
        { id: 1, skill: 'listen', title: 'Hören, Teil 1: Kurze Gespräche', points: 6, content_id: 11 },
        { id: 2, skill: 'read', title: 'Lesen, Teil 1: Zwei E-Mails', points: 4, content_id: 13 },
        { id: 3, skill: 'write', title: 'Schreiben, Teil 1: Ein Formular', points: 4, content_id: 14 },
        { id: 4, skill: 'write', title: 'Schreiben, Teil 2: Eine E-Mail', points: 10, content_id: 15 },
        { id: 5, skill: 'speak', title: 'Sprechen, Teil 1: Sich vorstellen', points: 6, content_id: 16 },
    ],
    attempts: [],
    doing: null,
    quota: { limit: -1, used: 0 },
    certificate: 'Format Goethe-Zertifikat A1',
    scoring: { raw_max: 30, scaled_max: 100, pass_points: 60 },
    format: {
        modules: [
            { skill: 'listen', minutes: 20, parts: [1] },
            { skill: 'read', minutes: 25, parts: [2] },
            { skill: 'write', minutes: 20, parts: [3, 4] },
            { skill: 'speak', minutes: 15, parts: [5] },
        ],
        plays: { '1': 2 },
    },
};

export const BAI_MAU_VIET = 'Sehr geehrte Damen und Herren,\nich bin neu in der Stadt.';
export const BAI_MAU_NOI = 'Ich heiße Linh. Ich komme aus Vietnam.';

/** Nội dung từng phần theo đường API. */
export const NOI_DUNG_THI: Record<string, unknown> = {
    '/nghe/11': {
        id: 11,
        title: 'Kurze Gespräche',
        kind: 'tts',
        audio_url: null,
        video_id: null,
        questions: [cau(111, 'Wo ist das Büro?', ['Im Erdgeschoss.', 'Im zweiten Stock.', 'Im dritten Stock.']), cau(112, 'Was kauft der Mann?', ['Äpfel.', 'Birnen.', 'Bananen.'])],
        segments: [
            { id: 1, text: 'Nummer 1.', speaker: 'Ansage' },
            { id: 2, text: 'Wo ist das Büro von Frau Keller?', speaker: 'Mann' },
            { id: 3, text: 'Im zweiten Stock.', speaker: 'Frau' },
            { id: 4, text: 'Nummer 2.', speaker: 'Ansage' },
            { id: 5, text: 'Ein Kilo Äpfel, bitte.', speaker: 'Mann' },
        ],
    },
    '/doc/13': {
        id: 13,
        title: 'Zwei E-Mails',
        paragraphs: ['## Text 1', 'Hallo Anna,', 'ich wohne jetzt in Hamburg.'],
        questions: [cau(131, 'Marek wohnt jetzt in Hamburg.', ['Richtig', 'Falsch']), cau(132, 'Die Wohnung ist groß.', ['Richtig', 'Falsch'])],
    },
    '/viet/14': { id: 14, title: 'Ein Formular', kind: 'form', prompt: 'Helfen Sie Carla.', points: [], min_words: 5, sample: null, items: [{ id: 'name', label: 'Familienname' }, { id: 'ort', label: 'Wohnort' }] },
    '/viet/15': { id: 15, title: 'Eine E-Mail', kind: 'free', prompt: 'Schreiben Sie eine E-Mail an den Verein.', points: ['Warum schreiben Sie?', 'Wann haben Sie Zeit?'], min_words: 30, sample: BAI_MAU_VIET },
    '/noi/16': { id: 16, title: 'Sich vorstellen', kind: 'short', prompt: 'Stellen Sie sich vor.', points: ['Name', 'Land'], max_seconds: 30, sample: BAI_MAU_NOI, mode: 'azure' },
};

const O_TU_KIEM = [
    { id: 'meaning', desc: 'Preserve the original meaning.' },
    { id: 'form', desc: 'Keep the keyword unchanged.' },
];

/** Ba câu của đề viết lại câu (đề 12); câu tự đặt cho test, không lấy từ dữ liệu thật. */
export const CAU_VIET_LAI: CauVietLai[] = [
    { id: '1', sentence: 'Es regnete stark, aber das Spiel fand statt.', keyword: 'Obwohl', sample: 'Obwohl es stark regnete, fand das Spiel statt.', checks: O_TU_KIEM },
    { id: '2', sentence: 'Der Bericht muss bis Freitag fertig sein.', keyword: 'spätestens', sample: 'Der Bericht muss spätestens am Freitag fertig sein.', checks: O_TU_KIEM },
    { id: '3', sentence: 'Sie hat keine Zeit, deshalb kommt sie nicht.', keyword: 'weil', sample: 'Sie kommt nicht, weil sie keine Zeit hat.', checks: O_TU_KIEM },
];

/**
 * Đề 12: đề luyện Viết theo chứng chỉ, như 90 đề của dữ liệu Đức–Anh: không có format (cả đề một đồng hồ, một phần thi Viết),
 * phần 21 là viết lại câu với từ bắt buộc, phần 22 là viết tự do.
 */
export const DE_VIET_C2: DeChiTiet = {
    id: 12,
    title: 'Schreiben C2 · Übungssatz 01',
    intro: null,
    level: 'C2',
    minutes: 80,
    pass_percent: 60,
    max: 100,
    parts: [
        { id: 21, skill: 'write', title: 'Sätze umformen', points: 20, content_id: 31 },
        { id: 22, skill: 'write', title: 'Kommentar zur Arbeitswelt', points: 80, content_id: 32 },
    ],
    attempts: [],
    doing: null,
    quota: { limit: -1, used: 0 },
    certificate: 'Format C2',
    scoring: { raw_max: 100, scaled_max: 100, pass_points: 60 },
};

export const BAI_MAU_C2 = 'Viele Menschen sind auch nach der Arbeit erreichbar. Das hat Folgen.';

export const NOI_DUNG_C2: Record<string, unknown> = {
    '/viet/31': {
        id: 31,
        title: 'Sätze umformen',
        kind: 'rewrite',
        prompt: `Formulieren Sie die Sätze so um, dass ihre Bedeutung erhalten bleibt. Verwenden Sie das vorgegebene Wort unverändert.\n${CAU_VIET_LAI.map((c, k) => `${k + 1}. ${c.sentence} (${c.keyword})`).join('\n')}`,
        points: [],
        min_words: 10,
        sample: null,
        items: CAU_VIET_LAI,
    },
    '/viet/32': { id: 32, title: 'Kommentar zur Arbeitswelt', kind: 'free', prompt: 'Schreiben Sie einen Kommentar.', points: ['These', 'Beispiel', 'Fazit'], min_words: 350, sample: BAI_MAU_C2 },
};

const MOI_NOI_DUNG = () => ({ ...NOI_DUNG_THI, ...NOI_DUNG_C2 });

/** Tờ đề đã dựng của đề 9 (cho test hàm thuần); đề khác thì truyền de và noiDung. */
export function deThiMau(de: DeChiTiet = DE_THI, noiDung: Record<string, unknown> = MOI_NOI_DUNG()): DeThi {
    const DUONG = { read: 'doc', listen: 'nghe', write: 'viet', speak: 'noi' } as const;
    return taoDeThi(de, new Map(de.parts.map((p) => [p.id, noiDung[`/${DUONG[p.skill]}/${p.content_id}`] as NoiDungPhan])));
}

const DAP_AN: Record<number, Record<string, string>> = {
    1: { 111: 'Im zweiten Stock.', 112: 'Äpfel.' },
    2: { 131: 'Richtig', 132: 'Falsch' },
    3: { name: 'Rossi', ort: 'Freiburg' },
};

/** Lượt làm đề như máy chủ trả; kq: điểm đã ghi theo mã phần; de: đề của lượt (mặc định đề 9). */
export function luotThi(doi: Partial<LuotDe> = {}, kq: Record<number, { score: number; detail?: Record<string, number> }> = {}, de: DeChiTiet = DE_THI): LuotDe {
    const xong = doi.status === 'done';
    const parts = de.parts.map((p) => ({ ...p, done: kq[p.id] !== undefined, score: kq[p.id]?.score ?? null, detail: kq[p.id]?.detail ?? null }));
    const tho = parts.reduce((a, p) => a + (p.score ?? 0), 0);
    const tong = parts.reduce((a, p) => a + p.points, 0);
    const skills = (['listen', 'read', 'write', 'speak'] as const)
        .filter((skill) => parts.some((p) => p.skill === skill))
        .map((skill) => {
            const cua = parts.filter((p) => p.skill === skill);
            const score = cua.reduce((a, p) => a + (p.score ?? 0), 0);
            const max = cua.reduce((a, p) => a + p.points, 0);
            return { skill, score, max, percent: Math.round((score * 100) / max) };
        });
    const quyDoi = Math.round((tho * 100) / tong);
    return {
        id: 40,
        set_id: de.id,
        no: 1,
        status: 'doing',
        started_at: 1_800_000_000,
        deadline_at: 1_800_000_000 + de.minutes * 60 + 1800,
        finished_at: xong ? 1_800_003_000 : null,
        parts,
        skills: xong ? skills : [],
        score: xong ? tho : null,
        max: xong ? tong : null,
        percent: xong ? quyDoi : null,
        passed: xong ? quyDoi >= 60 : null,
        ...(xong ? { scaled: { score: quyDoi, max: 100, pass_points: 60 } } : {}),
        ...doi,
    };
}

/**
 * Máy chủ giả của một đề (mặc định đề 9): đề, nội dung các phần, bắt đầu, lượt, nộp theo phần thi (chấm như LamDe::nopBai). Trả
 * các tuyến cho giaApi và sổ điểm đã ghi (để test đặt sẵn điểm AI chấm). de: đề khác (đề 12); doi: sửa đề; noiDung: sửa nội dung
 * một phần.
 */
export function mayChuThi({ de = DE_THI, doi = {}, noiDung = {} }: { de?: DeChiTiet; doi?: Partial<DeChiTiet>; noiDung?: Record<string, unknown> } = {}): {
    tuyen: Record<string, Tuyen>;
    kq: Record<number, { score: number; detail?: Record<string, number> }>;
    trangThai: { xong: boolean };
} {
    const kq: Record<number, { score: number; detail?: Record<string, number> }> = {};
    const trangThai = { xong: false };
    const moiNoiDung: Record<string, unknown> = { ...MOI_NOI_DUNG(), ...noiDung };
    const luot = () => luotThi({ status: trangThai.xong ? 'done' : 'doing' }, kq, de);
    const tuyen: Record<string, Tuyen> = {
        [`GET /api/v1/de-luyen/${de.id}`]: () => ({ json: { data: { ...de, ...doi } } }),
        [`POST /api/v1/de-luyen/${de.id}/bat-dau`]: () => ({ status: 201, json: { data: luot() } }),
        'GET /api/v1/de-luyen/luot/40': () => ({ json: { data: luot() } }),
        'POST /api/v1/de-luyen/luot/40/nop': () => {
            trangThai.xong = true;
            return { json: { data: luot() } };
        },
        [`POST /api/v1/de-luyen/${de.id}/nop-bai`]: (body) => {
            const than = body as { final: boolean; parts: PhanNop[] };
            const parts: Record<string, KetQuaPhanNop> = {};
            for (const x of than.parts) {
                const p = de.parts.find((y) => y.id === x.part);
                if (!p) return { status: 422, json: { message: 'Phần này không thuộc đề đang làm.', errors: { parts: ['Phần này không thuộc đề đang làm.'] } } };
                const dapAn = DAP_AN[p.id];
                const vietLai = p.skill === 'write' ? (moiNoiDung[`/viet/${p.content_id}`] as { kind?: string; items?: CauVietLai[] } | undefined) : undefined;
                let score: number;
                let review: KetQuaPhanNop['review'] = null;
                let detail: Record<string, number>;
                if (vietLai?.kind === 'rewrite') {
                    // Như ChamBieuMau::chamVietLai: câu có từ bắt buộc mới được tính các ô tự kiểm hợp lệ; câu không gửi là bỏ trống
                    const rv = (vietLai.items ?? []).map((c) => {
                        const gui = x.items?.find((i) => i.id === c.id);
                        const answer = (gui?.answer ?? '').trim();
                        const co = answer !== '' && answer.toLowerCase().includes(c.keyword.toLowerCase());
                        const hop = c.checks.map((k) => k.id);
                        return { id: c.id, answer, keyword_ok: co, score: co ? hop.filter((k) => gui?.checks.includes(k)).length : 0, max: hop.length, sample: c.sample };
                    });
                    const duoc = rv.reduce((a, r) => a + r.score, 0);
                    const max = rv.reduce((a, r) => a + r.max, 0);
                    score = Math.round((p.points * duoc) / Math.max(1, max));
                    detail = { score: duoc, max, self: 1, done: duoc, total: max };
                    review = rv;
                } else if (p.skill === 'read' || p.skill === 'listen') {
                    const rv = Object.entries(dapAn).map(([id, answer]) => {
                        const chon = x.answers?.find((a) => a.question_id === Number(id));
                        return { question_id: Number(id), correct: chon?.choice === answer, answer, evidence: `Beleg ${id}`, ...(chon ? {} : { answered: false }) };
                    });
                    const dung = rv.filter((r) => r.correct).length;
                    score = Math.round((p.points * dung) / rv.length);
                    detail = { correct: dung, total: rv.length };
                    review = rv;
                } else if (dapAn) {
                    const rv = Object.entries(dapAn).map(([id, key]) => ({ id, label: id, value: (x.fields?.[id] ?? '').trim(), correct: (x.fields?.[id] ?? '').trim() === key, key }));
                    const dung = rv.filter((r) => r.correct).length;
                    score = Math.round((p.points * dung) / rv.length);
                    detail = { score: dung, max: rv.length };
                    review = rv;
                } else {
                    const k = x.self?.done.filter(Boolean).length ?? 0;
                    const n = Math.max(1, x.self?.done.length ?? 1);
                    score = x.self ? Math.floor((2 * p.points * k * (4 + 3 * x.self.language) + 10 * n) / (20 * n)) : 0;
                    detail = { self: 1, done: k, total: n, language: x.self?.language ?? 0 };
                }
                const ghi = kq[p.id] === undefined;
                if (ghi) kq[p.id] = { score, detail };
                parts[p.id] = { recorded: ghi, score: kq[p.id].score, points: p.points, review };
            }
            if (than.final) trangThai.xong = true;
            return { json: { data: { attempt: luot(), parts } } };
        },
    };
    for (const [duong, nd] of Object.entries(moiNoiDung)) tuyen[`GET /api/v1${duong}`] = () => ({ json: { data: nd } });
    return { tuyen, kq, trangThai };
}
