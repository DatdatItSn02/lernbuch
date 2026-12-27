// API giả cho trang xem thử: đường dẫn → JSON (hoặc hàm). Sửa theo màn đang làm.
import { anhMau } from '../../resources/js/test/anhNgayGia';
import { donCho, donXong, MA_DON } from '../../resources/js/test/donGia';
import { bangGoi, toiBeta } from '../../resources/js/test/goiGia';
import { homNayMau } from '../../resources/js/test/noiDungGia';
import { API_THI } from './de-thi';

type Muc = unknown | ((url: URL, body: unknown) => unknown);

const bo = { slug: 'x', title: 'K01 · Zahlen · Telefonnummern', group: 'K01 · Hello!', note: null };
const cau = (id: number, d: object) => ({
    id, kind: 'fill', prompt: '', answers: [], options: null, hint: null, explanation: null, label: null, instr: null, case_sensitive: false,
    bank: null, tokens: null, lead: null, frag: [], set: bo, self: false, ctx: null, mode: null, example: false, grp: 'Ü1', ...d,
});

// Đề thi thử (đợt 21)
const DE_PHAN = [
    ['read', 'Lesen, Teil 1: Zwei E-Mails', 5, 7], ['write', 'Schreiben, Teil 2: Eine E-Mail', 10, 90], ['speak', 'Sprechen, Teil 1: Sich vorstellen', 3, 91], ['listen', 'Hören, Teil 1: Kurze Gespräche', 6, 5],
    // Hai tên dài: trước 25/12 điểm và nút của các dòng này rơi xuống dưới tên phần
    ['listen', 'Hören, Teil 3: Nachrichten am Telefon', 5, 5], ['speak', 'Sprechen, Teil 2: Fragen und antworten', 6, 13],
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

// Bảng động từ (đợt 27i)
const dongTu = (infinitive: string, prefix: string | null, en: string, form_du: string, form_er: string, preterite: string, perfect: string, d: object = {}) => ({
    id: infinitive.length * 7 + form_er.length, infinitive, level: 'A1', is_separable: prefix !== null, prefix, auxiliary: perfect.split(' ')[0] === 'ist' ? 'sein' : 'haben', form_du, form_er, preterite, perfect,
    meanings: { en }, conjugation: null, card_id: 12, example: { de: 'Sie bauen das alte Gartenhaus ab.', en: "They're taking down the old garden shed." }, note: 'Separable prefix: ab; separates in main clauses in the present and simple past.', patterns: [], ...d,
});
const DONG_TU = [
    dongTu('abbauen', 'ab', 'to take down, reduce', 'baust ab', 'baut ab', 'baute ab', 'hat abgebaut'),
    dongTu('abfahren', 'ab', 'to depart, leave', 'fährst ab', 'fährt ab', 'fuhr ab', 'ist abgefahren'),
    dongTu('abschließen', 'ab', 'to lock; to complete, finish', 'schließt ab', 'schließt ab', 'schloss ab', 'hat abgeschlossen'),
    dongTu('aktualisieren', null, 'to update', 'aktualisierst', 'aktualisiert', 'aktualisierte', 'hat aktualisiert'),
    dongTu('anfangen', 'an', 'to begin, start', 'fängst an', 'fängt an', 'fing an', 'hat angefangen', { patterns: [{ pattern: 'anfangen mit + Dat.', meaning: 'to start with', example: 'Wir fangen mit Lektion 3 an.' }] }),
    dongTu('antworten', null, 'to answer', 'antwortest', 'antwortet', 'antwortete', 'hat geantwortet', { card_id: null }),
    dongTu('arbeiten', null, 'to work', 'arbeitest', 'arbeitet', 'arbeitete', 'hat gearbeitet'),
    dongTu('auseinandersetzen', 'auseinander', 'to deal with, to look into something closely', 'setzt auseinander', 'setzt auseinander', 'setzte auseinander', 'hat auseinandergesetzt'),
    dongTu('bleiben', null, 'to stay, remain', 'bleibst', 'bleibt', 'blieb', 'ist geblieben'),
    dongTu('bringen', null, 'to bring', 'bringst', 'bringt', 'brachte', 'hat gebracht'),
    dongTu('denken', null, 'to think', 'denkst', 'denkt', 'dachte', 'hat gedacht'),
    dongTu('einkaufen', 'ein', 'to shop, go shopping', 'kaufst ein', 'kauft ein', 'kaufte ein', 'hat eingekauft'),
];

export const API: Record<string, Muc> = {
    '/api/v1/dong-tu': (u) => {
        const q = u.searchParams.get('q')?.toLowerCase();
        const data = q ? DONG_TU.filter((v) => `${v.infinitive} ${v.meanings.en}`.toLowerCase().includes(q)) : u.searchParams.get('tach') ? DONG_TU.filter((v) => v.is_separable) : DONG_TU;
        return { data, meta: { page: 1, per_page: 80, total: q ? data.length : 276, pages: q ? 1 : 4, open: 1, current: { level: 1, chapter: 'K02' }, levels: [276, 353, 181, 121, 4].map((total, i) => ({ level: i + 1, total })) } };
    },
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
            cau(1, { prompt: '0151 4455', answers: ['null eins fünf eins vier vier fünf fünf'], instr: 'Schreiben Sie die Nummern *in Wörtern*. — Write the numbers in words.' }),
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

// Lời giải thích AI (26/12): bấm "Giải thích từ này" thì máy chủ trả bản này rồi lưu. Biến thể 'da-giai-thich': thẻ 1, 2, 3, 5 đã có sẵn
const TIENG_ANH = new URLSearchParams(location.search).get('tieng') === 'en';
export const LOI_GIAI: Record<string, unknown> = TIENG_ANH
    ? {
          id: 71, reviewed: false, meaning: "A suggestion or proposal that you put forward so that other people can think about it and decide.",
          usage: "Very common with the verb 'machen': 'einen Vorschlag machen' means to make a suggestion. In offices and meetings you also hear 'einen Vorschlag annehmen' (to accept) and 'einen Vorschlag ablehnen' (to turn down).",
          examples: [{ de: 'Ich habe einen Vorschlag für heute Abend.', vi: 'I have a suggestion for tonight.' }, { de: 'Ich finde deinen Vorschlag gut.', vi: 'I like your suggestion.' }, { de: 'Der Chef hat unseren Vorschlag leider abgelehnt.', vi: 'Unfortunately the boss turned down our proposal.' }],
          common_mistakes: ["Saying 'einen Vorschlag geben'. German uses 'machen', not 'geben'.", "Mixing it up with 'der Rat' (advice): a 'Vorschlag' is an idea, a 'Rat' tells someone what is best for them."],
      }
    : {
          id: 71, reviewed: false, meaning: 'Ý kiến hay đề xuất bạn đưa ra để người khác cân nhắc rồi quyết định.',
          usage: 'Hay đi với động từ "machen": "einen Vorschlag machen" là đưa ra đề xuất. Ở chỗ làm còn gặp "einen Vorschlag annehmen" (chấp nhận) và "einen Vorschlag ablehnen" (từ chối).',
          examples: [{ de: 'Ich habe einen Vorschlag für heute Abend.', vi: 'Mình có một gợi ý cho tối nay.' }, { de: 'Ich finde deinen Vorschlag gut.', vi: 'Mình thấy đề xuất của bạn hay.' }, { de: 'Der Chef hat unseren Vorschlag leider abgelehnt.', vi: 'Tiếc là sếp đã từ chối đề xuất của chúng tôi.' }],
          common_mistakes: ['Nói "einen Vorschlag geben" theo tiếng Việt "đưa ra đề xuất". Tiếng Đức dùng "machen", không dùng "geben".', 'Nhầm với "der Rat" (lời khuyên): "Vorschlag" là một ý để bàn, "Rat" là điều nên làm.'],
      };
API['/api/v1/ai/giai-thich-tu'] = () => ({ data: LOI_GIAI, meta: { cached: false, limit: 50, used: 4, remaining: 46, reset_at: 1764262800 } });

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

// Danh sách của từng kỹ năng (đợt 27i): tên bài như trên web thật; bài nghe và ngữ pháp lấy bằng lay_that.py
const DANG_HOC = { current: { level: 1, chapter: 'K03' } };
const TEN_DOC = ['Was ist eigentlich typisch deutsch?', 'Pizza, Döner und viele Sprachen', 'Eine Klasse aus aller Welt', 'Chaos im Wohnzimmer', 'Ein Abend im Kino', 'Badespaß im Regen', 'Viel Zeit, wenig Geld', 'Heizen mit Kohle', 'Hunde im ganzen Haus', 'Abschied im Winter', 'Wo ist mein Koffer?', 'Im Loft meines Bruders', 'Eine Woche allein in der Stadt', 'Eine Frau im Wohnzimmer', 'Ein Zettel mit einer Telefonnummer', 'Eine Entschuldigung zum Abendessen', 'Ein Abend in der Bar mit der Cousine', 'Frühstück um elf', 'Der neue Nachbar', 'Post für Oma'];
const TEN_VIET = ['Anmeldung im Sportverein', 'Bibliotheksausweis', 'Anmeldung zur Stadtführung', 'Anmeldung zur Musikschule', 'Reservierung im Hostel', 'Anmeldung zum Kochkurs', 'Informationen über Dresden', 'Deutschkurse', 'Einladung', 'Arzttermin', 'Wohnungssuche', 'Besuch', 'Verlorene Tasche', 'Abendessen', 'Öffentliche Verkehrsmittel auf dem Land', 'Umzug'];
const TEN_NOI = ['Mein Alltag', 'Mein Einkauf', 'Mein Weg zur Arbeit', 'Meine Wohnung', 'Meine Freizeit', 'Meine Arbeit', 'Beim Arzt', 'Mein Urlaub', 'Mein Deutschkurs', 'Ein Besuch'];
const theoCap = <T,>(ten: string[], caps: string[], mot: (title: string, id: number, level: string, i: number) => T) => caps.flatMap((level, c) => ten.map((x, i) => mot(x, c * 100 + i + 1, level, i)));
Object.assign(API, {
    '/api/v1/doc': { data: theoCap(TEN_DOC, ['A1', 'A2', 'B1', 'B2'], (title, id, level, i) => ({ id, title, kind: 'story', level, words: 120, questions: 5, read: id <= 3, quiz: id === 1 ? { correct: 4, total: 5 } : id === 2 ? { correct: 5, total: 5 } : null, ...(level !== 'A1' && i > 1 ? { locked: true } : {}) })), meta: DANG_HOC },
    '/api/v1/viet': { data: theoCap(TEN_VIET, ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], (title, id, level, i) => ({ id, title, level, min_words: 30, max_words: 40, kind: i < 6 && level === 'A1' ? 'form' : 'free', attempts: id <= 2 ? 1 : 0, last: id === 1 ? { score: 8, max: 10 } : id === 2 ? { score: 16, max: 20 } : null })), meta: DANG_HOC },
    '/api/v1/noi': { data: theoCap(TEN_NOI, ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'], (title, id, level) => ({ id, title, level, max_seconds: 60, kind: 'long', seconds: [60, 120], attempts: 0, last: null })), extra: { sentences: true, sets: true }, meta: DANG_HOC },
    '/api/v1/noi/bo-de': { data: theoCap(['Alltag', 'Einkaufen', 'Verkehr', 'Wohnen', 'Freizeit', 'Arbeit', 'Gesundheit', 'Reisen', 'Lernen', 'Feste'], ['A1', 'A2', 'B1'], (title, id, level) => ({ code: `lw-sp-goe-${level.toLowerCase()}-${id}`, title, certificate: `Goethe-Zertifikat ${level}`, level, parts: 3, done: id === 1 ? 3 : id === 2 ? 1 : 0 })), meta: DANG_HOC },
    '/api/v1/noi/doc-theo': { data: { groups: theoCap(['Daily life', 'Food', 'Health', 'Home', 'Learning', 'Leisure', 'Shopping', 'Social life', 'Travel', 'Work'], ['A1', 'A2', 'B1'], (topic, id, level) => ({ key: `${level.toLowerCase()}-${topic.toLowerCase().replace(' ', '-')}`, level, topic, total: 100, passed: id === 1 ? 100 : id === 2 ? 42 : 0 })), total: 3000, passed: 142 }, meta: DANG_HOC },
});

// Bài thật của khoá học, có khi đã chạy tools/xem-thu/lay_that.py (đợt 27d)
Object.values(import.meta.glob('./that/*.json', { eager: true, import: 'default' })).forEach((x) => Object.assign(API, x));

type Obj = Record<string, unknown>;
const thay = (duong: string, doi: Obj) => ({ [duong]: { data: { ...(API[duong] as { data: Obj }).data, ...doi } } });

/** Tài khoản dùng được AI, mặc định đã dùng 3 trong 50 lượt. */
const toiAi = (doi: Obj) => thay('/api/v1/toi', { ai: { state: 'ready', consent_version: '2026-11', limit: 50, used: 3, reset_at: 1764262800, ...doi } });

/** Biến thể dữ liệu của một màn: cảnh trong chup.mjs đặt bt: 'tên'. */
// Trang Chủ đề (đợt 27g): A1 có bìa (đang học chương 3), A2 chưa có bìa, B1 trở lên cần gói, hai nhóm theo chủ đề, Giao tiếp
const cdGia = (slug: string, name: string, hoc = 0, n = 42, khoa = false) => ({ slug, name, icon: null, card_count: n, learned_count: hoc, ...(khoa ? { locked: true } : {}) });
type MucGia = { slug: string; name: string; topics: ReturnType<typeof cdGia>[] };
const nhomGia = (slug: string, name: string, parents: MucGia[]) => {
    const cd = parents.flatMap((p) => p.topics);
    return { slug, name, topic_count: cd.length, card_count: cd.reduce((a, c) => a + c.card_count, 0), learned_count: cd.reduce((a, c) => a + c.learned_count, 0), parents };
};
const CHU_DE_A1: [string, string, [string, number, number][]][] = [
    ['hallo', 'Hallo! · Hello!', [['Guten Tag! — Greeting', 40, 40], ['Woher kommst du? — Where are you from?', 38, 38], ['Sprachen — Languages', 40, 40]]],
    ['ich-und-meine-familie', 'Meine Familie · My family', [['Familie — Family', 41, 41], ['Alter und Zahlen — Age and numbers', 36, 36], ['Berufe in der Familie — Jobs in the family', 19, 40]]],
    ['im-buero', 'Im Büro · In the office', [['Berufe — Jobs', 16, 42], ['Am Arbeitsplatz — At the workplace', 12, 42], ['Termine und Zeiten — Appointments and times', 0, 42]]],
    ['guten-appetit', 'Guten Appetit! · Enjoy your meal!', [['Lebensmittel — Food', 0, 46], ['Im Restaurant — At the restaurant', 0, 43], ['Einkaufen — Shopping', 0, 42]]],
    ['wie-spaet-ist-es', 'Wie spät ist es? · What time is it?', [['Uhrzeiten — Times', 0, 34], ['Tagesablauf — Daily routine', 0, 36], ['Wochentage — Days of the week', 0, 34]]],
    ['am-wochenende', 'Am Wochenende · At the weekend', [['Hobbys — Hobbies', 0, 42], ['Verabredungen — Dates', 0, 40], ['Ausflüge — Trips', 0, 40]]],
    ['meine-wohnung', 'Meine Wohnung · My flat', [['Zimmer — Rooms', 0, 44], ['Möbel — Furniture', 0, 48], ['Wohnungssuche — Finding a flat', 0, 46]]],
    ['in-der-stadt', 'In der Stadt · In the city', [['Orte in der Stadt — Places', 0, 43], ['Wegbeschreibung — Directions', 0, 42], ['Verkehrsmittel — Transport', 0, 42]]],
    ['kleidung', 'Kleidung und Einkaufen · Clothes and shopping', [['Kleidung — Clothes', 0, 41], ['Farben — Colours', 0, 36], ['Im Geschäft — In the shop', 0, 42]]],
    ['sport', 'Sport und Gesundheit · Sport and health', [['Sportarten — Sports', 0, 45], ['Der Körper — The body', 0, 44], ['Beim Arzt — At the doctor', 0, 44]]],
    ['urlaub', 'Urlaub und Reisen · Holidays and travel', [['Reiseziele — Destinations', 0, 42], ['Am Bahnhof — At the station', 0, 42], ['Im Hotel — At the hotel', 0, 41]]],
    ['arbeit', 'Arbeit und Zukunft · Work and future', [['Ausbildung — Training', 0, 39], ['Bewerbung — Application', 0, 39], ['Pläne — Plans', 0, 38]]],
];
const A2_GIA = ['Neu in der Nachbarschaft', 'Mein Tag, dein Tag', 'Unterwegs in Deutschland', 'Gesund bleiben', 'Feste und Feiern', 'Medien im Alltag', 'Schule früher und heute', 'Beim Einkaufen', 'Natur und Wetter', 'Ausbildung und Beruf', 'Zusammenleben', 'Pläne und Träume'];
const THEMEN = [
    'Kommunikation', 'Persönliche Angaben', 'Familie und Beziehungen', 'Alltag und Zeit', 'Wohnen und Haushalt', 'Essen und Trinken', 'Einkaufen und Konsum', 'Kleidung und Mode', 'Körper und Gesundheit', 'Reisen und Tourismus', 'Verkehr und Mobilität',
    'Schule und Bildung', 'Arbeit und Beruf', 'Geld und Finanzen', 'Freizeit und Hobbys', 'Sport und Fitness', 'Kultur und Kunst', 'Medien und Nachrichten', 'Technik und Digitalisierung', 'Natur und Umwelt', 'Wissenschaft und Forschung', 'Staat und Gesellschaft', 'Zahlen und Maße', 'Öffentliche Dienste',
];
const SO_THEMEN = [1, 2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 29, 30];
const slugHoa = (x: string) => x.toLowerCase().normalize('NFD').replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
const hai = (n: number) => String(n).padStart(2, '0');
const capGia = (cap: string, tu: number, khoa: boolean) =>
    nhomGia(`lw-${cap.toLowerCase()}`, cap, A2_GIA.map((ten, i) => ({
        slug: `lw-k${hai(tu + i)}-${slugHoa(ten)}`, name: `${ten} · In English`, topics: ['Erster Teil', 'Zweiter Teil', 'Dritter Teil'].map((x, j) => cdGia(`lw-k${hai(tu + i)}${'abc'[j]}-x`, `${x} — Part ${j + 1}`, 0, 38 + j, khoa)),
    })));
Object.assign(API, {
    '/api/v1/bo-the': { data: [{ code: 'vocab', name: 'Từ vựng', card_count: 14983 }, { code: 'comm', name: 'Giao tiếp', card_count: 856 }] },
    '/api/v1/chu-de': (url: URL) => {
        const cau = url.searchParams.get('bo') === 'comm';
        const groups = cau
            ? [nhomGia('lw-redemittel', 'Redemittel · Phrases', [
                { slug: 'lw-p1-alltag-und-themen', name: 'Alltag und Themen · Everyday topics', topics: ['Greetings', 'People & Family', 'Time & Numbers', 'Shopping & Money', 'Weather & Nature', 'Animals', 'Food & Drink', 'Clothes & Colours', 'Home & Furniture', 'City & Places', 'Transport & Travel', 'Jobs & Work', 'School & Learning', 'Body & Health', 'Hobbies & Sports', 'Media & Technology', 'Feelings & Character'].map((x, i) => cdGia(`lw-p-${i}`, x, i === 0 ? 8 : 0, 12 + i)) },
                { slug: 'lw-p2-feste-wendungen', name: 'Feste Wendungen · Fixed expressions', topics: ['Fixed expressions', 'Greetings & letters', 'Verb phrases', 'Set sentences'].map((x, i) => cdGia(`lw-p-2${i}`, x, 0, 230 - i * 50)) },
                { slug: 'lw-p3-diskutieren', name: 'Diskutieren und Schreiben · Discussion and writing', topics: ['Advice & suggestions', 'Opinions & agreeing', 'Formal messages & letters'].map((x, i) => cdGia(`lw-p-3${i}`, x, 0, 20)) },
            ])]
            : [
                nhomGia('lw-a1', 'A1', [
                    ...CHU_DE_A1.map(([s, name, ds], i) => ({ slug: `lw-k${hai(i + 1)}-${s}`, name, topics: ds.map(([ten, hoc, n], j) => cdGia(`lw-k${hai(i + 1)}${'abc'[j]}-x`, ten, hoc, n)) })),
                    { slug: 'lw-x-a1', name: 'Extra vocabulary A1', topics: ['Haus und Stadt', 'Kleidung', 'Körper', 'Essen', 'Tiere', 'Wetter', 'Verben', 'Adjektive'].map((x, i) => cdGia(`lw-x-a1-${i}`, x, 0, 20 + i)) },
                ]),
                capGia('A2', 13, false), capGia('B1', 25, true), capGia('B2', 37, true), capGia('C1', 49, true), capGia('C2', 61, true),
                nhomGia('lw-wortschatz-nach-themen', 'Wortschatz nach Themen · Vocabulary by topic', THEMEN.map((ten, i) => ({
                    slug: `lw-t${hai(SO_THEMEN[i])}-${slugHoa(ten)}`, name: `${ten} · In English`, topics: ['Grundwörter', 'Verben', 'Im Gespräch', 'Eigenschaften', 'Redewendungen', 'Fachwörter', 'Orte', 'Personen'].slice(0, 3 + (i % 6)).map((x, j) => cdGia(`lw-t${i}-${j}`, x, 0, 20 + j * 7)),
                }))),
                nhomGia('lw-woerter-mit-praepositionen', 'Wörter mit Präpositionen · Words with prepositions', [['verben', 'Verben mit Präpositionen · Verbs'], ['adjektive', 'Adjektive mit Präpositionen · Adjectives'], ['nomen', 'Nomen mit Präpositionen · Nouns']].map(([s, name]) => ({ slug: `lw-g-${s}`, name, topics: ['A1', 'A2', 'B1', 'B2'].map((c, j) => cdGia(`lw-g-${s}-${j}`, c, 0, 14 + j)) }))),
            ];
        return { data: { collection: { code: cau ? 'comm' : 'vocab', name: '' }, topic_count: 0, card_count: 0, levels: [], pos: [], groups, current: cau ? null : { group: 'lw-a1', parent: 'lw-k03-im-buero' } } };
    },
});

// Màn Gói (/goi), đơn chờ tiền (/don/01JF0000000000000000000ABC), đơn đã trả (/don/01JF0000000000000000000ABD)
Object.assign(API, { '/api/v1/goi': { data: bangGoi() }, [`/api/v1/don/${MA_DON}`]: { data: donCho() }, '/api/v1/don/01JF0000000000000000000ABD': { data: donXong() } });

// Trang một chủ đề (đợt 27g): từ vựng có đủ mức thuộc và ảnh; Giao tiếp là câu; lọc bằng ?tien_do=, ?tim=
const tuGia = (id: number, front: string, vi: string, d: object = {}) => {
    const article = ['der', 'die', 'das'].find((a) => front.startsWith(`${a} `)) ?? null;
    return { id, collection: 'vocab', front, article, word: article ? front.slice(4) : front, gender: null, pos: article ? 'noun' : 'verb', forms: null, level: 'A1', image: null, meanings: { vi, en: 'in English' }, audio: null, starred: false, box: 0, ...d };
};
const TU_BUERO = [
    tuGia(1, 'der Schreibtisch', 'bàn làm việc', { box: 4, image_thumb: '/anh/bia/ch-03-600.jpg' }), tuGia(2, 'der Computer', 'máy tính', { box: 5, image_thumb: '/anh/bia/ch-12-600.jpg' }), tuGia(3, 'die Besprechung', 'cuộc họp', { box: 2 }),
    tuGia(4, 'das Büro', 'văn phòng', { box: 3 }), tuGia(5, 'schreiben', 'viết', { box: 1, image_thumb: '/anh/bia/lt-viet-600.jpg' }), tuGia(6, 'der Kollege', 'đồng nghiệp (nam)'), tuGia(7, 'die Kollegin', 'đồng nghiệp (nữ)'), tuGia(8, 'anrufen', 'gọi điện'),
    tuGia(9, 'der Termin', 'cuộc hẹn'), tuGia(10, 'die Geschäftsführungsbesprechung', 'cuộc họp ban giám đốc, có từ ghép dài để thử chỗ xuống dòng'), tuGia(11, 'das Papier', 'giấy'), tuGia(12, 'drucken', 'in ấn'),
];
const trangGia = (name: string, bo: string, cards: ReturnType<typeof tuGia>[], tong: number, levels: number[], due: number, nhom: object, cha: object) => (url: URL) => {
    const tim = url.searchParams.get('tim') ?? '';
    const loc = cards.filter((c) => c.front.toLowerCase().includes(tim.toLowerCase()));
    return {
        data: {
            topic: { slug: 'x', name, name_en: null, icon: null, collection: { code: bo, name: '' }, card_count: tong }, parent: cha, group: nhom,
            levels: [{ level: 1, count: 30 }, { level: 2, count: 12 }], pos: [{ pos: 'noun', count: 30 }, { pos: 'verb', count: 12 }], progress: { due, new: levels[0], levels }, cards: loc,
            grammar: bo === 'vocab' ? [{ slug: 'x', title: 'Artikel im Akkusativ', title_de: 'Artikel im Akkusativ', title_local: null, level: 'A1' }] : [],
        },
        meta: { page: Number(url.searchParams.get('trang') ?? 1), per_page: 20, total: tim ? loc.length : tong, pages: tim ? 1 : Math.ceil(tong / 20) },
    };
};
Object.assign(API, {
    '/api/v1/chu-de/lw-k03b-x': trangGia('Am Arbeitsplatz — At the workplace', 'vocab', TU_BUERO, 42, [30, 2, 3, 3, 2, 2], 0, { slug: 'lw-a1', name: 'A1' }, { slug: 'lw-k03-im-buero', name: 'Im Büro · In the office' }),
    '/api/v1/chu-de/lw-k03a-x': trangGia('Berufe — Jobs', 'vocab', TU_BUERO.slice(0, 5), 42, [26, 4, 6, 3, 2, 1], 7, { slug: 'lw-a1', name: 'A1' }, { slug: 'lw-k03-im-buero', name: 'Im Büro · In the office' }),
    '/api/v1/chu-de/lw-p-0': trangGia('Greetings', 'comm', ['Guten Morgen, wie geht es Ihnen?', 'Schön, dich zu sehen!', 'Darf ich mich vorstellen? Ich bin Anna Weber.', 'Bis morgen!'].map((x, i) => tuGia(20 + i, x, ['Chào buổi sáng, ông bà có khoẻ không?', 'Rất vui được gặp bạn!', 'Cho phép tôi tự giới thiệu. Tôi là Anna Weber.', 'Hẹn mai gặp!'][i], { collection: 'comm', pos: 'phrase', box: i })), 24, [20, 1, 1, 1, 1, 0], 2, { slug: 'lw-redemittel', name: 'Redemittel · Phrases' }, { slug: 'lw-p1-alltag-und-themen', name: 'Alltag und Themen · Everyday topics' }),
});

// Tra từ, Sổ tay, Câu sai, Bộ thẻ, phiên học thẻ (đợt 27i)
const KHO_TRA = [
    tuGia(1, 'der Tisch', 'cái bàn', { forms: 'die Tische', image_url: '/anh/bia/ch-07-600.jpg', image_thumb: '/anh/bia/ch-07-600.jpg', box: 3, starred: true, gender: 'm' }), tuGia(2, 'der Schreibtisch', 'bàn làm việc', { box: 4, image_thumb: '/anh/bia/ch-03-600.jpg' }),
    tuGia(3, 'den Tisch decken', 'dọn bàn ăn', { pos: 'phrase', article: null, word: 'den Tisch decken' }), tuGia(4, 'der Nachttisch', 'tủ đầu giường'), tuGia(5, 'die Tischdecke', 'khăn trải bàn', { box: 1 }), tuGia(6, 'tischlern', 'làm nghề mộc'),
    tuGia(7, 'Könnten wir bitte einen Tisch für vier Personen am Fenster bekommen?', 'Cho chúng tôi một bàn bốn người cạnh cửa sổ được không?', { pos: 'sentence', register: 'formal', article: null }), tuGia(8, 'die Tischreservierungsbestätigung', 'giấy xác nhận đặt bàn'),
];
const phienGia = (_u: URL, than: unknown) => ({
    data: {
        id: 77, mode: (than as { mode?: string } | undefined)?.mode ?? 'flashcard', started_at: 1766400000, topic: null, new_topic: { slug: 'lw-k03b-x', name: 'Am Arbeitsplatz — At the workplace' }, counts: { review: 2, new: 4 },
        cards: [
            { ...TU_BUERO[10], forms: 'die Papiere', gender: 'n', ipa: 'paˈpiːɐ̯', example: { sentence: 'Das Papier liegt auf dem Tisch.', translations: { vi: 'Giấy nằm trên bàn.' } }, topic: { slug: 'x', name: 'Am Arbeitsplatz — At the workplace' }, box: 0, due_at: null },
            { ...TU_BUERO[0], forms: 'die Schreibtische', gender: 'm', image_url: '/anh/bia/lt-viet-600.jpg', example: { sentence: 'Mein Schreibtisch steht am Fenster.', translations: { vi: 'Bàn làm việc của tôi kê cạnh cửa sổ.' } }, topic: { slug: 'x', name: 'Am Arbeitsplatz — At the workplace' }, box: 3, due_at: 1766000000 },
            { ...TU_BUERO[9], forms: 'die Geschäftsführungsbesprechungen', gender: 'f', example: null, topic: { slug: 'x', name: 'Am Arbeitsplatz — At the workplace' }, box: 0, due_at: null },
            { ...tuGia(30, 'Könnten Sie das bitte noch einmal wiederholen? Ich habe Sie leider nicht verstanden.', 'Ông bà nhắc lại được không? Tôi chưa hiểu.', { pos: 'sentence', collection: 'comm', register: 'formal' }), example: null, topic: { slug: 'y', name: 'Nachfragen' }, box: 1, due_at: 1766000000 },
        ].map((x) => ({ ...x, options: [TU_BUERO[2], TU_BUERO[5], TU_BUERO[8]] })),
    },
});
const cauSaiGia = (id: number, prompt: string, last_answer: string, answer: string, wrong_count: number, them: object = {}) => ({ id, kind: 'fill', prompt, answer, last_answer, wrong_count, last_at: 1766400000, explanation: null, set: { slug: 'x', title: 'K03 · Artikel' }, lesson: { slug: 'x', title: 'Artikel' }, ...them });
const boGia = (id: number, name: string, count: number, due: number, moi: number, description: string | null = null) => ({ id, slug: `bo-${id}`, name, description, count, due, new: moi, updated_at: 1766400000 });
const DEM_SO = { all: 7, starred: 5, noted: 3, suspended: 1, mistakes: 4 };
Object.assign(API, {
    '/api/v1/tra-tu': (url: URL) => {
        const q = (url.searchParams.get('q') ?? '').toLowerCase();
        const tienDo = url.searchParams.get('tien_do');
        const ds = KHO_TRA.filter((x) => x.front.toLowerCase().includes(q) && (!tienDo || (tienDo === 'chua-hoc' ? x.box === 0 : x.box > 0)));
        return { data: ds.map((x) => ({ ...x, match: x.word.toLowerCase() === q ? 'exact' : 'contains' })), meta: { total: ds.length, limit: 30, ...(ds.length === 0 ? { suggestions: ['Tisch', 'Fisch', 'frisch'] } : {}) } };
    },
    '/api/v1/tra-tu/lich-su': { data: [{ id: 4, term: 'tisch', card: { id: 1, front: 'der Tisch' }, searched_at: 1 }, { id: 3, term: 'cà phê', card: { id: 2, front: 'der Kaffee' }, searched_at: 1 }, { id: 2, term: 'zahlen', card: null, searched_at: 1 }, { id: 1, term: 'aufenthaltsgenehmigung', card: { id: 5, front: 'die Aufenthaltsgenehmigung' }, searched_at: 1 }] },
    '/api/v1/so-tay': (url: URL) => {
        const loc = url.searchParams.get('loc') ?? '';
        const ds = [0, 1, 2, 3, 6].map((i, n) => ({ ...KHO_TRA[i], starred: n !== 3, bookmark: { starred: n !== 3, note: n === 0 ? 'Akkusativ: den Tisch. Đừng nhầm với die Tasche.' : n === 3 ? 'cạnh giường' : null, updated_at: 1 } }));
        return { data: loc === 'tam-ngung' ? [{ ...ds[1], suspended: true }] : ds, meta: { page: Number(url.searchParams.get('trang') ?? 1), per_page: 20, total: 7, pages: loc ? 1 : 3, counts: DEM_SO } };
    },
    '/api/v1/so-tay/cau-sai': {
        data: [
            cauSaiGia(1, '____ Tisch ist neu.', 'Die', 'Der', 3, { explanation: 'Tisch là giống đực: der Tisch.' }), cauSaiGia(2, 'Ich habe gestern ein Buch ____. (lesen)', 'gelest', 'gelesen', 1, { lesson: null, set: { slug: 'x', title: 'K09 · Perfekt mit haben und sein' } }),
            cauSaiGia(3, 'Er gehen heute mit seiner kleinen Schwester ins Kino.', 'Er gehst heute mit seiner kleinen Schwester ins Kino.', 'Er geht heute mit seiner kleinen Schwester ins Kino.', 2), cauSaiGia(4, 'Wie heißt du?', '', 'Ich heiße …', 1),
        ],
        meta: { page: 1, pages: 1, total: 4 },
    },
    '/api/v1/bo-cua-toi': { data: [boGia(7, 'Ở tiệm bánh', 14, 3, 5, 'Từ nghe được ở tiệm'), boGia(8, 'Từ hay nhầm giống', 26, 0, 0), boGia(9, 'Phỏng vấn xin việc ngành nhà hàng khách sạn', 40, 0, 40)], meta: { limit: 50, can_create: true, own_cards: 3 } },
    '/api/v1/bo-cua-toi/7': {
        data: { deck: boGia(7, 'Ở tiệm bánh', 14, 3, 5, 'Từ nghe được ở tiệm'), progress: { due: 3, new: 5, levels: [5, 2, 3, 1, 2, 1] }, cards: [{ ...KHO_TRA[0], front: 'das Brot', article: 'das', word: 'Brot', meanings: { vi: 'bánh mì' } }, { ...tuGia(90, 'die Brezel', 'bánh xoắn', { box: 1 }), own: true }, { ...tuGia(91, 'der Pfannkuchen', 'bánh rán', {}), own: true, ai: true }, KHO_TRA[4], KHO_TRA[7]] },
        meta: { page: 1, per_page: 20, total: 14, pages: 1 },
    },
    '/api/v1/hoc/phien': phienGia,
    '/api/v1/noi/12': {
        data: {
            id: 12, title: 'Mein Tag', level: 'A1', prompt: 'Erzählen Sie von Ihrem Tag.', note: null, points: ['Wann stehen Sie auf?', 'Was machen Sie am Vormittag?', 'Was machen Sie am Abend?'], max_seconds: 60,
            submissions: [], latest: null, quota: { limit: 3, used: 0, reset_at: 0 }, mode: 'browser',
        },
    },
    // Bài nói chấm bằng ghi âm (dải sóng khi đang ghi); không có đường nộp: cảnh chỉ chụp lúc đang ghi
    '/api/v1/noi/13': {
        data: {
            id: 13, title: 'Sprechen, Teil 2: Fragen und antworten', level: 'A1', prompt: 'Thema: Wohnen. Stellen Sie zu jedem Wort eine Frage und antworten Sie selbst.', note: null, points: ['Zimmer', 'Stadt', 'Nachbarn'], max_seconds: 30,
            submissions: [], latest: null, quota: { limit: 10, used: 2, reset_at: 0 }, mode: 'azure',
        },
    },
    '/api/v1/lien-he': { data: [{ id: 3, subject: 'Không nghe được bài K03', category: 'bug', status: 'answered', last_reply_at: 1766300000, created_at: 1766200000 }] },
    '/api/v1/tro-giup/faq': {
        data: {
            title: 'Câu hỏi thường gặp', updated_at: null,
            items: [
                { q: 'Tôi nên bắt đầu từ đâu?', a: 'Mở Lộ trình, chọn trình độ rồi bấm nút Học bài ở Hôm nay.' },
                { q: 'Gói Free có những gì?', a: 'Các chương đã mở và 20 thẻ mới mỗi ngày.' },
                { q: 'Làm sao để học khi không có mạng?', a: 'Mở một chương rồi bấm tải về máy.' },
            ],
        },
    },
    '/api/v1/bai-tap/viet-cau': { data: TU_BUERO.slice(0, 5) },
    '/api/v1/ai/tro-chuyen': { data: [{ id: '01JA', scenario: 'restaurant', level: 'A1', title: 'Im Restaurant', message_count: 8, last_message_at: 1766300000, created_at: 1766200000 }] },
    '/api/v1/ai/bai-hoc': { data: [] },
    '/api/v1/dong-tu/luyen': {
        data: ['gehen', 'fahren', 'essen', 'sehen'].map((verb, i) => ({
            sig: `v${i}`, kind: 'fill', prompt: `er/sie/es ____ (${verb}, Präsens)`, answers: [['geht'], ['fährt'], ['isst'], ['sieht']][i], explanation: '', meanings: { vi: ['đi', 'đi (xe)', 'ăn', 'nhìn'][i], en: ['to go', 'to drive', 'to eat', 'to see'][i] }, verb, audio: null,
        })),
    },
    '/api/v1/tien-do/chang/1': { data: { level: 1, total: 20, due: 4, cards: [...TU_BUERO] } },
    '/api/v1/bai-tap/cau/1/da-hieu': (_u: URL, b: unknown) => ({ data: b }),
});

// Cài đặt (đợt 27h): nhắc học, máy đang đăng nhập; lưu cài đặt thì trả lại đúng thứ vừa gửi
Object.assign(API, {
    '/api/v1/nhac-hoc': { data: { time: '20:00', email: true, devices: 0, push_key: 'BAk', timezone: 'Asia/Ho_Chi_Minh' } },
    '/api/v1/toi/phien': {
        data: [
            { browser: 'Chrome', os: 'Windows', device_type: 'desktop', ip: '203.0.113.5', last_active_at: 1764201600, is_current: true },
            { browser: 'Safari', os: 'iOS', device_type: 'phone', ip: '198.51.100.7', last_active_at: 1764100000, is_current: false },
        ],
        supported: true,
    },
    '/api/v1/toi/cai-dat': (_u: URL, b: unknown) => ({ data: { ...(API['/api/v1/toi'] as { data: { settings: object } }).data.settings, ...(b as object) } }),
    '/api/v1/toi/ho-so': (_u: URL, b: unknown) => {
        const toi = (API['/api/v1/toi'] as { data: { course: object } }).data;
        return { data: { ...toi, course: { ...toi.course, ...(b as object) } } };
    },
});

// Đợt 26: đề 30 (A1 đủ bốn phần thi), đề 31 (B1 Sprechen, bài nói dài) cho chế độ thi
Object.assign(API, API_THI);

const ELTERN = {
    front: 'die Eltern', article: 'die', word: 'Eltern', gender: null, level: 'A1', meanings: { vi: 'bố mẹ', en: 'parents' }, image_url: '/anh/bia/ch-02-600.jpg',
    topic: { slug: 'x', name: 'Meine Familie — My family' }, extra: { ipa: 'ˈɛltɐn', ipa_source: 'wiktionary', collocations: ['bei den Eltern wohnen'] },
    examples: [
        { id: 31, sentence: 'Meine Eltern leben in Vietnam.', translations: { en: 'My parents live in Vietnam.' } }, { id: 32, sentence: 'Meine Eltern wohnen nicht weit weg.', translations: { en: "My parents don't live far away." } },
        { id: 33, sentence: 'Meine Eltern kommen am Sonntag zum Essen.', translations: { vi: 'Chủ nhật bố mẹ mình đến ăn cơm.' } },
    ],
    nav: { index: 2, total: 27, prev: { id: 6, front: 'die Familie' }, next: { id: 2, front: 'der Vater' } },
};
const ELTERN_AI = {
    id: 72, reviewed: false, meaning: 'The parents (father and mother).', usage: "It is a plural noun in German, always used with the article 'die'. It does not have a singular form.",
    examples: [{ de: 'Meine Eltern wohnen in Berlin.', vi: 'My parents live in Berlin.' }, { de: 'Ich liebe meine Eltern.', vi: 'I love my parents.' }],
    common_mistakes: ["Using it as a singular noun (e.g., 'Mein Eltern' is wrong, it must be 'Meine Eltern').", "Trying to find a singular form like 'der Elternteil' (which means 'parent' as a single person, but is rarely used in daily conversation)."],
};

export const BIEN_THE: Record<string, () => Record<string, Muc>> = {
    // Bài nghe của khoá học: tên có mã và loại, ảnh là bìa chương
    'nghe-k03': () => thay('/api/v1/nghe/5', { title: 'K03A · Was ist das? · Dialog', questions: undefined }),
    // Danh sách đọc: làm hết A1; tài khoản Free hết bài mở được; có cả tin và truyện, chưa học lộ trình
    'doc-het': () => ({ '/api/v1/doc': { ...(API['/api/v1/doc'] as { data: Obj[] }), data: (API['/api/v1/doc'] as { data: Obj[] }).data.map((b) => ({ ...b, read: b.level === 'A1' })) } }),
    'doc-khoa': () => ({ '/api/v1/doc': { data: (API['/api/v1/doc'] as { data: Obj[] }).data.map((b) => ({ ...b, read: !b.locked })), meta: { current: { level: 2, chapter: null } } } }),
    'doc-kieu': () => ({ '/api/v1/doc': { data: (API['/api/v1/doc'] as { data: Obj[] }).data.map((b, i) => ({ ...b, kind: i % 3 === 1 ? 'news' : 'story' })), meta: { current: null } } }),
    // Thẻ das Brot như dữ liệu mẫu của test e2e: một câu ví dụ, bảng tra có thẻ
    'brot': () => {
        const brot = { front: 'das Brot', article: 'das', word: 'Brot', gender: 'n', forms: 'die Brote', level: 'A1', meanings: { vi: 'bánh mì', en: 'bread', zh: '面包' } };
        return {
            '/api/v1/the/2': { data: theGia(2, { ...brot, topic: { slug: 'banh-mi-tu-vung', name: 'Bánh mì · bánh ngọt' }, examples: [{ id: 21, sentence: 'Das Brot ist noch frisch.', translations: { vi: 'Bánh mì vẫn còn tươi.' } }] }) },
            '/api/v1/tra-chu': { data: [{ id: 2, collection: 'vocab', pos: 'noun', image: null, audio: null, starred: false, ...brot }], meta: { kind: 'ok', lemma: null, note: null } },
        };
    },
    // Bước Bài tập của trình học có bộ câu hỏi (dữ liệu của lay_that.py không có bộ)
    'co-bo': () => {
        const p = API['/api/v1/khoa-hoc/K05/S02'] as { data: { blocks: Obj[] } };
        return { '/api/v1/khoa-hoc/K05/S02': { ...p, data: { ...p.data, blocks: p.data.blocks.map((k) => (k.kind === 'exercises' ? { ...k, set: { slug: 'x', title: 'K05B · Übungen', items: 4 } } : k)) } } };
    },
    // Thẻ đã có lời giải thích AI lưu sẵn; bản đã duyệt; sắp hết lượt; hết lượt; đang viết (không trả lời); lỗi
    'da-giai-thich': () => ({ ...toiAi({}), ...Object.fromEntries([1, 2, 3, 5].map((i) => Object.entries(thay(`/api/v1/the/${i}`, { ai_explain: LOI_GIAI }))[0])) }),
    'da-duyet': () => thay('/api/v1/the/1', { ai_explain: { ...LOI_GIAI, reviewed: true } }),
    // Thẻ die Eltern trong ảnh người dùng gửi 26/12 (giao diện tiếng Anh): chưa bấm, và đã có lời giải thích (chữ AI đã viết trên web thật)
    'eltern': () => ({ ...toiAi({}), '/api/v1/the/1': { data: theGia(1, ELTERN) }, '/api/v1/ai/giai-thich-tu': () => ({ data: ELTERN_AI, meta: { cached: false, limit: 50, used: 4, remaining: 46, reset_at: 1764262800 } }) }),
    'eltern-co': () => ({ '/api/v1/the/1': { data: theGia(1, { ...ELTERN, ai_explain: ELTERN_AI }) } }),
    'sap-het': () => toiAi({ limit: 5, used: 2 }),
    'het-luot-ai': () => toiAi({ limit: 5, used: 5 }),
    'moi-giai-thich': () => toiAi({}),
    'phien-giai-thich': () => ({
        ...toiAi({}),
        '/api/v1/hoc/phien': (u: URL, than: unknown) => {
            const p = phienGia(u, than);
            return { data: { ...p.data, cards: [{ ...tuGia(1, 'der Vorschlag', 'đề xuất, gợi ý', { forms: 'die Vorschläge', ai_explained: true }), example: { sentence: 'Ich finde deinen Vorschlag gut.', translations: { vi: 'Mình thấy đề xuất của bạn hay.' } }, topic: null, due_at: null }, ...p.data.cards] } };
        },
    }),
    // Bộ thẻ chưa có bộ nào; sổ tay trống
    'trong': () => ({ '/api/v1/bo-cua-toi': { data: [], meta: { limit: 50, can_create: true, own_cards: 0 } }, '/api/v1/tra-tu/lich-su': { data: [] }, '/api/v1/so-tay': { data: [], meta: { page: 1, per_page: 20, total: 0, pages: 1, counts: { all: 0, starred: 0, noted: 0, suspended: 0, mistakes: 0 } } } }),
    // Cài đặt: AI dùng được, gói Premium thật; khách xem thử; lưu lên máy chủ hỏng
    'cd-ai': () => thay('/api/v1/toi', { ai: { state: 'ready', consent_version: '2026-11', limit: 50, used: 3, reset_at: 1764262800 }, google: true, plan: { ...toiBeta().plan, name: 'Premium', open_access: false } }),
    'cd-khach': () => thay('/api/v1/toi', { guest: true }),
    // Khách đủ tính năng chưa qua cổng AI (như web thật): khai ngày sinh, đồng ý, rồi dùng được AI. Dùng với ?ai=1
    'khach-ai': () => {
        const sang = (ai: Obj) => {
            Object.assign(API, thay('/api/v1/toi', { ai }));
            return { data: (API['/api/v1/toi'] as { data: Obj }).data };
        };
        return {
            ...thay('/api/v1/toi', { shared: true, ai: { state: 'need_birth_date', min_age: 18 } }),
            '/api/v1/toi/ngay-sinh': () => sang({ state: 'need_consent', min_age: 18, consent_version: '2026-11', tier: 'free' }),
            '/api/v1/toi/dong-y-ai': () => sang({ state: 'ready', consent_version: '2026-11', tier: 'free', limit: 50, used: 0, reset_at: 1764262800 }),
        };
    },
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
    // Nghĩa Việt, câu ví dụ, mẹo giống từ của gói tu-vi (hoàn thiện A1, A2 chặng 3): thẻ thật, đủ các dạng mẹo, có thẻ chỉ có nghĩa Anh
    'meo-giong': () => {
        const chuDe = { slug: 'x', name: 'Persönliche Angaben — Personal details' };
        const the = (id: number, front: string, vi: string | undefined, en: string, forms: string, de: string, dich: string, gender_tip?: Obj, d: Obj = {}) => ({
            ...tuGia(id, front, vi ?? '', { forms }), meanings: { ...(vi ? { vi } : {}), en }, example: { sentence: de, translations: vi ? { vi: dich } : { en: dich } }, topic: chuDe, due_at: null, ...(gender_tip ? { gender_tip } : {}), ...d,
        });
        const cards = [
            the(1, 'die Hausnummer', 'số nhà', 'house number', 'die Hausnummern', 'Welche Hausnummer hat das Restaurant?', 'Nhà hàng ở số nhà bao nhiêu?', { kind: 'compound', first: 'Haus', last: 'Nummer' }, { ipa: 'ˈhaʊ̯sˌnʊmɐ', image_url: '/anh/bia/ch-07-600.jpg' }),
            the(2, 'der Name', 'tên', 'name', 'die Namen', 'Mein Name ist Linh.', 'Tên mình là Linh.', { kind: 'exception', ending: '-e', usual: 'die' }, { ipa: 'ˈnaːmə' }),
            the(3, 'das Vorstellungsgespräch', 'buổi phỏng vấn', 'job interview', 'die Vorstellungsgespräche', 'Morgen habe ich ein Vorstellungsgespräch.', 'Mai mình có buổi phỏng vấn.', { kind: 'compound', first: 'Vorstellungs', last: 'Gespräch' }),
            the(4, 'der Montag', 'thứ Hai', 'Monday', 'die Montage', 'Am Montag beginnt der Kurs.', 'Thứ Hai khóa học bắt đầu.', { kind: 'group', group: 'time' }),
            the(5, 'sprechen', 'nói (tiếng), nói chuyện', 'to speak', 'er spricht · hat gesprochen', 'Ich spreche ein bisschen Deutsch.', 'Mình nói được chút tiếng Đức.'),
            the(6, 'der Akzent', undefined, 'accent', 'die Akzente', 'Sie spricht mit einem leichten Akzent.', 'She speaks with a slight accent.'),
        ];
        const nhieu = [the(11, 'die Straße', 'đường phố', 'street', '', '', ''), the(12, 'die Stadt', 'thành phố', 'city', '', '', ''), the(13, 'die Adresse', 'địa chỉ', 'address', '', '', ''), the(14, 'das Formular', undefined, 'form', '', '', '')];
        const phien = (u: URL, than: unknown) => {
            const p = phienGia(u, than);
            return { data: { ...p.data, new_topic: chuDe, counts: { review: 0, new: 6 }, cards: cards.map((c) => ({ ...c, options: nhieu })) } };
        };
        const trang = { ...theGia(1, {}), ...cards[0], examples: [{ id: 21, ...cards[0].example }, { id: 22, sentence: 'Die Hausnummer ist 12.', translations: { en: 'The house number is 12.' } }], extra: { ipa: 'ˈhaʊ̯sˌnʊmɐ', ipa_source: 'wiktionary' }, topic: chuDe };
        // Bước Từ vựng của trình học: khối từ vựng gắn chủ đề thì dùng thẻ thật (dữ liệu của lay_that.py không gắn)
        const bai = API['/api/v1/khoa-hoc/K05/S02'] as { data: { blocks: Obj[] } } | undefined;
        const buoc = bai ? { '/api/v1/khoa-hoc/K05/S02': { ...bai, data: { ...bai.data, blocks: bai.data.blocks.map((k) => (k.kind === 'vocab' ? { ...k, topic: chuDe } : k)) } } } : {};
        return { '/api/v1/hoc/phien': phien, '/api/v1/the/1': { data: trang }, '/api/v1/khoa-hoc/K05/S02/the': { data: { cards } }, ...buoc };
    },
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
    // Ảnh hôm nay nhiều từ, vật sát mép và nằm gần nhau
    'anh-6-tu': () => ({
        '/api/v1/anh-hom-nay': {
            data: anhMau({
                src: { '480': '/anh/bia/k04-600.jpg', '960': '/anh/bia/k04-1200.jpg', '1920': '/anh/bia/k04-1200.jpg' }, width: 1200, height: 800,
                words: [
                    ...anhMau().words,
                    { front: 'die Zimtschnecke', meaning: 'bánh cuộn quế', x: 46, y: 62, main: false, card: null },
                    { front: 'der Frühstückstisch', meaning: 'bàn ăn sáng', x: 97, y: 96, main: false, card: null },
                    { front: 'das Fenster', meaning: 'cửa sổ', x: 2, y: 5, main: false, card: null },
                ],
            }),
        },
    }),
    'khong-anh': () => ({ '/api/v1/anh-hom-nay': { data: null }, ...thay('/api/v1/hom-nay', { course: { next: { chapter: 'K23', section: 'S01', title_de: 'Digitalisierung und Datenschutz im Alltag', title_en: null, level: 3, no: 1, lessons: Array(11).fill(false) }, level: 3 } }) }),
};
