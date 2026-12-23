// API giả cho trang xem thử: đường dẫn → JSON (hoặc hàm). Sửa theo màn đang làm.
import { anhMau } from '../../resources/js/test/anhNgayGia';
import { homNayMau } from '../../resources/js/test/noiDungGia';

type Muc = unknown | ((url: URL, body: unknown) => unknown);

const bo = { slug: 'x', title: 'K01 · Zahlen · Telefonnummern', group: 'K01 · Hello!', note: null };
const cau = (id: number, d: object) => ({
    id, kind: 'fill', prompt: '', answers: [], options: null, hint: null, explanation: null, label: null, instr: null, case_sensitive: false,
    bank: null, tokens: null, lead: null, frag: [], set: bo, self: false, ctx: null, mode: null, example: false, grp: 'Ü1', ...d,
});

// Đề thi thử (đợt 21)
const DE_PHAN = [
    ['read', 'Lesen, Teil 1: Zwei E-Mails', 5, 7], ['write', 'Schreiben, Teil 2: Eine E-Mail', 10, 90], ['speak', 'Sprechen, Teil 1: Sich vorstellen', 3, 91], ['listen', 'Hören, Teil 1: Kurze Gespräche', 6, 5],
].map(([skill, title, points, content_id], i) => ({ id: i + 1, skill, title, points, content_id }));
const deLuot = (xong: number[], them: object = {}) => ({
    id: 40, set_id: 3, no: 1, status: 'doing', started_at: Date.now() / 1000 - 900, deadline_at: Date.now() / 1000 + 1421, finished_at: null,
    parts: DE_PHAN.map((p) => ({ ...p, done: xong.includes(p.id), score: xong.includes(p.id) ? (p.points as number) - 1 : null, detail: p.id === 2 ? { self: 1 } : null })),
    skills: [], score: null, max: null, percent: null, passed: null, ...them,
});
const deThu = (id: number, them: object) => ({ id, title: 'Goethe-Format A2 · Übungstest 1', level: 'A2', minutes: 105, parts: 13, skills: ['read'], attempts: 0, best: null, doing: false, ...them });
const thiThu = (id: number, no: number, them: object = {}) => deThu(id, { mock: true, family: 'Goethe-Format A2', series: `a2-${no}`, no, module: null, ...them });
const moDun = (id: number, no: number, module: string, minutes: number, them: object = {}) => thiThu(id, no, { family: 'Goethe-Format B1', level: 'B1', series: `b1-${no}`, module, minutes, ...them });
const DE_CT = { id: 3, title: 'Goethe-Format A1 · Übungstest 2', intro: 'Übungstest von Lernbuch mit eigenen Texten. Das ist keine offizielle Prüfung.', level: 'A1', minutes: 80, pass_percent: 60, max: 24, parts: DE_PHAN, attempts: [], doing: null, quota: null, scoring: { raw_max: 24, scaled_max: 100, pass_points: 60 } };

export const API: Record<string, Muc> = {
    '/api/v1/de-luyen': {
        data: [
            thiThu(1, 1, { attempts: 2, best: { percent: 72, passed: true } }), thiThu(2, 2, { doing: true }), thiThu(3, 3, { attempts: 1, best: { percent: 48, passed: false } }), thiThu(4, 4), thiThu(5, 5),
            moDun(6, 1, 'read', 65, { best: { percent: 73, passed: true } }), moDun(7, 1, 'listen', 40, { best: { percent: 51, passed: false } }), moDun(8, 1, 'write', 60, { doing: true }), moDun(9, 1, 'speak', 30),
            deThu(20, { title: 'Goethe-Zertifikat A2 · Schreiben 01', certificate: 'Goethe' }), deThu(21, { title: 'Đề tự ghép' }),
        ],
    },
    '/api/v1/de-luyen/3': { data: { ...DE_CT, doing: deLuot([1]) } },
    '/api/v1/de-luyen/4': { data: { ...DE_CT, id: 4, attempts: [{ id: 41, no: 1, finished_at: 1766400000, percent: 63, passed: false }] } },
    '/api/v1/de-luyen/luot/40': { data: deLuot([1]) },
    '/api/v1/de-luyen/luot/41': {
        data: deLuot([1, 2, 3, 4], {
            id: 41, status: 'done', finished_at: Date.now() / 1000, score: 20, max: 24, percent: 63, passed: false, scaled: { score: 63, max: 100, pass_points: 60 },
            skills: [{ skill: 'read', score: 4, max: 5, percent: 80 }, { skill: 'write', score: 9, max: 10, percent: 90 }],
            groups: [{ skills: ['read', 'listen', 'write'], percent: 71, min: 60, passed: true }, { skills: ['speak'], percent: 52, min: 60, passed: false }],
        }),
    },
    '/api/v1/viet/90': {
        data: {
            id: 90, title: 'Schreiben, Teil 2: Eine E-Mail', level: 'A1', prompt: 'Ihre Freundin Lena macht eine Party. Antworten Sie ihr mit einer E-Mail.', note: null, points: ['Warum schreiben Sie?', 'Wann?', 'Was bringen Sie mit?'],
            min_words: 30, criteria: [], max: 10, sample: 'Liebe Lena,\n\ndanke für die Einladung! Ich komme gern am Samstag um acht. Ich bringe einen Salat mit.\n\nLiebe Grüße\nMinh', submissions: [], latest: null, quota: { limit: 1, used: 0, reset_at: 0 },
        },
    },
    '/api/v1/bai-tap': { data: { chapters: [], lessons: [], sets: [{ slug: 'pl-e', title: 'Thêm -e', section: 'plural', count: 5, done: 1, weak: 7 }] } },
    '/api/v1/toi': {
        data: {
            id: '01JDTEST0000000000000000AA', name: 'Lan', email: 'lan@example.com', ui_locale: 'vi', timezone: 'Asia/Ho_Chi_Minh', created_at: 1764201600,
            course: { slug: 'tieng-duc', level_min: 1, level_max: 4, goal: null, level: null },
            settings: { new_per_session: 10, daily_goal: 20, font_size: 'md', season: 'auto', meaning_langs: ['vi', 'en', 'zh'] }, ai: { state: 'ready' }, streak: 12, streak_today: true,
        },
    },
    '/api/v1/hom-nay': {
        data: {
            ...homNayMau({ streak: 12, streak_longest: 21, freezes: 1, course: { next: { chapter: 'K03', section: 'S03', title_de: 'Das ist meine Familie', title_en: 'My family', level: 1, no: 3, lessons: [true, true, false, false, false, false, false, false] }, level: 1 } } as never),
            skill_tip: { skill: 'listen', reason: 'none', score: null, to: '/nghe' },
        },
    },
    '/api/v1/anh-hom-nay': { data: anhMau({ src: { '480': '/anh/bia/k04-600.jpg', '960': '/anh/bia/k04-1200.jpg', '1920': '/anh/bia/k04-1200.jpg' }, width: 1200, height: 800 }) },
    '/api/v1/tien-do': { data: { moved_up_today: 3 } },
    '/api/v1/thanh-tich': { data: { coins: { balance: 0, total: 0 }, streak: { current: 5, longest: 12, freezes: 1, freeze_max: 2, freeze_price: 300 }, badges: [], coin_log: [] } },
    '/api/v1/bai-tap/phien': {
        data: [
            cau(1, { prompt: '0151 4455', answers: ['null eins fünf eins vier vier fünf fünf'], instr: 'Schreiben Sie die Nummern in Wörtern.' }),
            cau(2, { prompt: 'Ich ___ aus München.', answers: ['komme'], hint: 'kommen', instr: 'Ergänzen Sie.' }),
            cau(3, { kind: 'mc', prompt: '___ Tisch ist groß.', answers: ['Der'], options: ['Der', 'Die', 'Das'] }),
            cau(4, { kind: 'open', mode: 'write', prompt: 'Schreiben Sie über sich.', answers: ['Ich heiße Sofia.'] }),
        ],
    },
    '/api/v1/doc/7': {
        data: {
            id: 7, title: 'Ein Tag am See', kind: 'story', level: 'A1', words: 140, intro: null, objective: 'Understand a day at the lake.', minutes: 10,
            glossary: [{ de: 'der See', en: 'lake', focus: true }, { de: 'treffen', en: 'to meet', def: 'jemanden sehen' }],
            paragraphs: [
                'Mia wohnt in einer Stadt. Sie ist Studentin und lernt jeden Tag viel. Am Samstag hat sie aber frei.',
                '## Am See',
                'Am Samstag fährt sie mit dem Fahrrad an den See. Dort trifft sie Tom. Tom hat einen roten Ball dabei. Sie spielen und schwimmen zusammen.',
                'Am Abend essen sie im Restaurant. Das Essen ist gut und nicht teuer. Dann fährt Mia wieder nach Hause.',
            ],
            source: null, source_url: null, read: false, quiz: null, quota: null,
            questions: [
                { id: 21, kind: 'detail', type: 'tfn', question: 'Mia hat eine Schwester.', options: ['richtig', 'falsch', 'nicht'] },
                { id: 25, kind: 'main', question: 'Was hat Tom dabei?', options: ['einen Ball', 'ein Fahrrad', 'ein Buch'] },
                { id: 26, kind: 'detail', type: 'gap', question: 'Mia fährt mit dem ____ an den See.', options: [] },
                { id: 22, kind: 'detail', type: 'match', question: 'Was passt?', left: ['Mia', 'Tom'], options: ['hat einen Ball', 'wohnt in der Stadt'] },
                { id: 24, kind: 'detail', type: 'open', question: 'Was machen Sie am Samstag?', options: [], sample: { de: 'Ich fahre Rad.', en: 'I cycle.' }, criteria: ['Aktivität'] },
            ],
        },
    },
    '/api/v1/doc/7/kiem-cau': (_: URL, b: unknown) => {
        const { question_id: id, choice } = b as { question_id: number; choice?: string };
        const dap: Record<number, object> = {
            21: { type: 'tfn', answer: 'nicht', evidence: null, note: 'No sister is mentioned.' },
            25: { answer: 'einen Ball', evidence: 'Tom hat einen roten Ball dabei.' },
            26: { type: 'gap', answer: 'Fahrrad', evidence: 'Am Samstag fährt sie mit dem Fahrrad an den See.' },
            22: { type: 'match', answer: '', evidence: null, pairs: [['Mia', 'wohnt in der Stadt'], ['Tom', 'hat einen Ball']] },
        };
        return { data: { question_id: id, correct: choice === (dap[id] as { answer: string }).answer, ...dap[id] } };
    },
    '/api/v1/doc/7/tra-loi': {
        data: { correct: 3, total: 4, saved: true, results: [{ question_id: 21, correct: false, answer: 'nicht', evidence: null, type: 'tfn', note: 'No sister is mentioned.' }] },
    },
    '/api/v1/nghe/5': {
        data: {
            id: 5, title: 'Im Café', level: 'A1', kind: 'tts', timed: true, passed: 0, own: false, audio_url: null, video_id: null, segment_count: 6, progress: {}, transcript: null,
            segments: ['Guten Morgen! Was möchten Sie?', 'Ich hätte gern einen Kaffee und ein Stück Kuchen, bitte.', 'Mit Milch und Zucker?', 'Nur mit Milch. Was kostet das zusammen?', 'Das macht sechs Euro fünfzig.', 'Hier, bitte. Stimmt so!'].map((text, i) => ({
                id: i + 1, start_ms: i * 10000, end_ms: i * 10000 + 9999, text, speaker: i % 2 ? 'Tom' : 'Frau Weber', translation: ['Good morning! What would you like?', 'I would like a coffee and a piece of cake, please.', 'With milk and sugar?', 'Just milk. How much is that together?', "That's six euros fifty.", 'Here you are. Keep the change!'][i],
            })),
            questions: [{ id: 31, kind: 'detail', question: 'Was möchte Tom?', options: ['einen Tee', 'einen Kaffee', 'ein Wasser'] }],
        },
    },
    '/api/v1/noi/bo-de/lw-sp-goe-b1-01': {
        data: {
            code: 'lw-sp-goe-b1-01', title: 'Arbeit und Freizeit', certificate: 'Goethe-Zertifikat B1', level: 'B1', time: { prep: 15, exam: 15, mode: 'pair' }, tasks: [],
            parts: [{
                part: 1, type: 'joint_planning', title: 'Gemeinsam etwas planen', instructions: 'Ein Kollege hat Geburtstag. Planen Sie zusammen eine kleine Feier im Büro.', target_minutes: null, done: false,
                blocks: [{ k: 'list', l: 'cards', i: ['Wann?', 'Wo?', 'Geschenk', 'Essen'] }],
                sample: [{ k: 'dialogue', l: 'dialogue', turns: [{ s: 'A', t: 'Wann feiern wir?' }, { s: 'B', t: 'Am Freitag nach der Arbeit. Passt dir das?' }] }],
            }],
        },
    },
    '/api/v1/tra-chu': (url: URL) => {
        const chu = url.searchParams.get('chu');
        const the = (id: number, front: string, d: object) => ({ id, collection: 'vocab', front, article: null, word: front, gender: null, pos: null, forms: null, level: null, image: null, audio: null, starred: false, ...d });
        if (chu === 'See') return { data: [the(1, 'der See', { article: 'der', word: 'See', pos: 'noun', forms: 'die Seen', meanings: { vi: 'hồ', en: 'lake' } }), the(2, 'die See', { article: 'die', word: 'See', pos: 'noun', meanings: { vi: 'biển', en: 'sea' } })], meta: { kind: 'ok', lemma: null, note: null } };
        if (chu === 'hat') return { data: [the(3, 'haben', { pos: 'verb', meanings: { vi: 'có', en: 'to have' } })], meta: { kind: 'ok', lemma: 'haben', note: null } };
        return { data: [], meta: { kind: 'name', lemma: null, note: null } };
    },
};

// Thẻ từ (đợt 27f): 1 danh từ đủ cụm từ và hai ví dụ, 2 có ảnh, 3 động từ, 4 câu giao tiếp, 5 từ ghép dài chỉ có nghĩa Anh, 6 thẻ tự viết đang tạm ngưng
const theGia = (id: number, d: object) => ({
    id, collection: 'vocab', collection_name: 'Từ vựng', front: '', article: null, word: '', gender: null, pos: 'noun', forms: null, level: 'A2', image: null, audio: null, starred: false, meanings: {}, note: null, tip: null, lektion: null,
    extra: null, examples: [], verb: null, topic: { slug: 'x', name: 'Wollen wir …? — Shall we …?' }, bookmark: { starred: false, note: null },
    nav: { index: 11 + id, total: 42, prev: { id: id === 1 ? 6 : id - 1, front: 'die Idee' }, next: { id: id === 6 ? 1 : id + 1, front: 'die Einladung' } }, ...d,
});
const VORSCHLAG = {
    front: 'der Vorschlag', article: 'der', word: 'Vorschlag', gender: 'm', forms: 'die Vorschläge', meanings: { vi: 'đề xuất, gợi ý', en: 'suggestion, proposal' },
    extra: { ipa: 'ˈfoːɐ̯ʃlaːk', ipa_source: 'wiktionary', collocations: ['einen Vorschlag machen', 'einen Vorschlag annehmen', 'auf Vorschlag von'] },
    examples: [
        { id: 11, sentence: 'Hast du einen Vorschlag für das Wochenende?', translations: { vi: 'Bạn có gợi ý gì cho cuối tuần không?', en: 'Do you have a suggestion for the weekend?' } },
        { id: 12, sentence: 'Ich finde deinen Vorschlag gut.', translations: { vi: 'Mình thấy đề xuất của bạn hay.' } },
    ],
};
Object.assign(API, Object.fromEntries([
    theGia(1, VORSCHLAG), theGia(2, { ...VORSCHLAG, image_url: '/anh/bia/lt-noi-600.jpg', bookmark: { starred: true, note: null } }),
    theGia(3, {
        front: 'warten', word: 'warten', pos: 'verb', forms: 'er wartet · hat gewartet', meanings: { vi: 'đợi, chờ', en: 'to wait' }, stems: { er: 'wartet', prat: 'wartete', perf: 'hat gewartet' },
        extra: { ipa: 'ˈvaʁtn̩', patterns: [{ pattern: 'warten auf + Akkusativ', question: 'Worauf? Auf wen?', meaning: 'to wait for', example: 'Ich warte auf den Bus.' }] },
        examples: [{ id: 13, sentence: 'Warte bitte einen Moment!', translations: { vi: 'Đợi chút nhé!' } }], tip: 'warten luôn đi với auf + Akkusativ, không phải für.',
        verb: { infinitive: 'warten', auxiliary: 'haben', is_separable: false, prefix: null, form_du: 'wartest', form_er: 'wartet', preterite: 'wartete', perfect: 'hat gewartet', conjugation: { pres: ['warte', 'wartest', 'wartet', 'warten', 'wartet', 'warten'], prat: ['wartete', 'wartetest', 'wartete', 'warteten', 'wartetet', 'warteten'], perf: ['habe gewartet', 'hast gewartet', 'hat gewartet', 'haben gewartet', 'habt gewartet', 'haben gewartet'] } },
    }),
    theGia(4, { collection: 'comm', front: 'Ich hätte gern zwei Brötchen und ein Stück Apfelkuchen, bitte.', word: '', pos: 'sentence', level: 'A1', register: 'formal', meanings: { vi: 'Cho tôi hai cái bánh mì nhỏ và một miếng bánh táo.' }, topic: { slug: 'y', name: 'Ở tiệm bánh' } }),
    theGia(5, { front: 'die Aufenthaltsgenehmigung', article: 'die', word: 'Aufenthaltsgenehmigung', forms: 'die Aufenthaltsgenehmigungen', level: 'B2', meanings: { en: 'residence permit' }, explain: 'Giấy phép cho người nước ngoài ở lại một nước trong một thời gian.', examples: [{ id: 14, sentence: 'Meine Aufenthaltsgenehmigung läuft im nächsten Frühjahr ab, deshalb muss ich rechtzeitig einen Termin bei der Ausländerbehörde vereinbaren.', translations: { en: 'My residence permit expires next spring, so I have to make an appointment in time.' } }] }),
    theGia(6, { own: true, suspended: true, front: 'die Brezel', article: 'die', word: 'Brezel', forms: 'die Brezeln', level: null, meanings: { vi: 'bánh xoắn' }, topic: null, nav: null }),
].map((x) => [`/api/v1/the/${x.id}`, { data: x }])));

// Lộ trình (đợt 27)
const TEN_CHUONG = ['Hallo!', 'Zahlen, Zeit und Kalender', 'Meine Familie', 'Essen und Trinken', 'Mein Tag', 'Freizeit und Hobbys', 'Meine Wohnung', 'In der Stadt', 'Einkaufen und Kleidung', 'Wetter und Jahreszeiten', 'Reisen und Verkehr', 'Beim Arzt'];
const chuongGia = (i: number, level: number, khoa = false) => ({
    code: `K${String(i).padStart(2, '0')}`, level, sublevel: `${['', 'A1', 'A2', 'B1'][level]}.${(i - 1) % 12 < 6 ? 1 : 2}`, title_de: level === 1 ? TEN_CHUONG[i - 1] : `Neu in der Nachbarschaft ${i}`,
    title_en: 'Title', title_vi: null, hours: 9, theme: null, routes: [], blocks: 10, ...(khoa ? { locked: true } : {}),
});
API['/api/v1/khoa-hoc'] = {
    data: { chapters: [...Array.from({ length: 12 }, (_, i) => chuongGia(i + 1, 1)), ...Array.from({ length: 12 }, (_, i) => chuongGia(i + 13, 2)), ...Array.from({ length: 12 }, (_, i) => chuongGia(i + 25, 3, true))], routes: [] },
    meta: { done: { K01: 10, K02: 10, K03: 4, K05: 3 }, next: { chapter: 'K03', section: 'S03', title_de: 'Das ist meine Familie', title_en: null }, level: 1, levels: [1, 2, 3] },
};
const phanGia = (i: number, kind: string, title_de: string, khoi: string[], ma: string | null = null) => ({
    code: `K03.S0${i}`, kind, lesson_code: ma, title_de, title_en: 'English title', blocks: khoi.map((k, j) => ({ code: `K03.S0${i}.B0${j}`, kind: k, title_de: k, title_en: null })),
});
const chuongMot = (code: string, them: object, done: string[]) => ({
    data: {
        ...chuongGia(3, 1), code, title_vi: null, title_en: 'My family', prev: 'K02', next: 'K04',
        grammar: ['Possessivartikel: mein, dein', 'haben im Präsens', 'Akkusativ', 'Negation mit kein', 'Plural der Nomen', 'Ja-/Nein-Fragen'],
        sections: [
            phanGia(0, 'overview', 'Überblick', []),
            phanGia(1, 'lesson', 'Das ist meine Familie', ['goals', 'vocab', 'dialog', 'grammar', 'exercises'], 'K03A'), phanGia(2, 'lesson', 'Hast du Geschwister?', ['goals', 'vocab', 'dialog', 'grammar', 'exercises'], 'K03B'),
            phanGia(3, 'lesson', 'Familienfeste in Deutschland', ['goals', 'exercises'], 'K03C'), phanGia(4, 'pronunciation', 'Aussprache: r und l', ['exercises']), phanGia(5, 'culture', 'Landeskunde', ['text']),
            phanGia(6, 'skills', 'Vier Fertigkeiten', ['reading', 'listening', 'writing', 'speaking']), phanGia(7, 'selftest', 'Selbsttest', ['exercises']),
        ],
        ...them,
    },
    meta: { done, position: { index: 3, total: 12, stage: 1, stages: 2 }, after: { code: 'K04', title_de: 'Essen und Trinken' }, sets: { 'K03.S07.B00': { slug: 'x', items: 10, scored: 10, answered: 0, correct: 0, wrong: 0, need: 7, passed: false } } },
});
API['/api/v1/khoa-hoc/K03'] = chuongMot('K03', {}, ['K03.S01.B00', 'K03.S01.B01', 'K03.S01.B02', 'K03.S01.B03', 'K03.S01.B04', 'K03.S02.B00', 'K03.S02.B01']);
API['/api/v1/khoa-hoc/K13'] = chuongMot('K13', {
    code: 'K13', level: 2, title_de: 'Neu in der Nachbarschaft', title_en: 'New in the neighbourhood', prev: 'K12', next: 'K14',
    grammar: ['Perfekt mit haben und sein', 'Partizip II', 'Wechselpräpositionen', 'Verben mit Dativ', 'Possessivartikel im Dativ', 'weil und denn', 'Reflexive Verben', 'Komparativ'],
}, []);

// Bài thật của khoá học, có khi đã chạy tools/xem-thu/lay_that.py (đợt 27d)
Object.values(import.meta.glob('./that/*.json', { eager: true, import: 'default' })).forEach((x) => Object.assign(API, x));

type Obj = Record<string, unknown>;
const thay = (duong: string, doi: Obj) => ({ [duong]: { data: { ...(API[duong] as { data: Obj }).data, ...doi } } });

/** Biến thể dữ liệu của một màn: cảnh trong chup.mjs đặt bt: 'tên'. */
export const BIEN_THE: Record<string, () => Record<string, Muc>> = {
    // Thẻ từ khi máy chấm phát âm đang bật (đợt 27f)
    'cham': () => ({
        ...thay('/api/v1/toi', { ai: { state: 'ready', consent_version: '2026-11', limit: 50, used: 3, reset_at: 1764262800, pron: { mode: 'azure', limit: 20, used: 2, reset_at: 1764262800, max_seconds: 15 } } }),
        '/api/v1/ai/phat-am': {
            data: {
                status: 'ok', reason: null, overall: 84, accuracy: 80, fluency: 92, completeness: 100, reference: 'der Vorschlag',
                words: [{ word: 'der', score: 95, error: 'none' }, { word: 'Vorschlag', score: 48, error: 'mispronounced', phonemes: [{ p: 'f', score: 91 }, { p: 'oːɐ̯', score: 38 }, { p: 'ʃ', score: 88 }, { p: 'l', score: 90 }, { p: 'aː', score: 72 }, { p: 'k', score: 40 }] }],
            },
            meta: { limit: 20, used: 3, remaining: 17, reset_at: 1764262800, mode: 'azure' },
        },
    }),
    // Lộ trình: người mới chưa chọn trình độ; chương đã học xong
    'nguoi-moi': () => ({ '/api/v1/khoa-hoc': { ...(API['/api/v1/khoa-hoc'] as Obj), meta: { done: {}, next: null, level: null, levels: [1, 2, 3] } } }),
    'chuong-xong': () => {
        const c = API['/api/v1/khoa-hoc/K03'] as { data: { sections: { blocks: { code: string }[] }[] }; meta: Obj };
        return { '/api/v1/khoa-hoc/K03': { ...c, meta: { ...c.meta, done: c.data.sections.flatMap((p) => p.blocks.map((k) => k.code)) } } };
    },
    // Hôm nay: chưa học, chuỗi 0, ngày nghỉ, chưa chọn trình độ, không có khối bài mới, xong hết, không có ảnh
    'chua-hoc': () => ({ ...thay('/api/v1/toi', { streak_today: false }), ...thay('/api/v1/hom-nay', { reviewed_today: 0, days: ((API['/api/v1/hom-nay'] as { data: { days: { kind: string }[] } }).data.days).map((x) => (x.kind === 'today' ? { ...x, count: 0 } : x)) }) }),
    'chuoi-0': () => ({ ...thay('/api/v1/toi', { streak: 0, streak_today: false }), ...thay('/api/v1/hom-nay', { streak: 0, streak_longest: 0, freezes: 0, reviewed_today: 0, due: 0, days: ((API['/api/v1/hom-nay'] as { data: { days: { kind: string }[] } }).data.days).map((x) => ({ ...x, count: 0 })), course: { next: null, level: null } }) }),
    'het-the': () => thay('/api/v1/hom-nay', { due: 0, new_available: 0, reviewed_today: 22, course: { next: null, level: 6 } }),
    'khong-anh': () => ({ '/api/v1/anh-hom-nay': { data: null }, ...thay('/api/v1/hom-nay', { course: { next: { chapter: 'K23', section: 'S01', title_de: 'Digitalisierung und Datenschutz im Alltag', title_en: null, level: 3, no: 1, lessons: Array(11).fill(false) }, level: 3 } }) }),
};
