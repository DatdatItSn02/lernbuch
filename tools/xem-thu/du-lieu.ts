// API giả cho trang xem thử: đường dẫn → JSON (hoặc hàm). Sửa theo màn đang làm.
type Muc = unknown | ((url: URL, body: unknown) => unknown);

const bo = { slug: 'x', title: 'K01 · Zahlen · Telefonnummern', group: 'K01 · Hello!', note: null };
const cau = (id: number, d: object) => ({
    id, kind: 'fill', prompt: '', answers: [], options: null, hint: null, explanation: null, label: null, instr: null, case_sensitive: false,
    bank: null, tokens: null, lead: null, frag: [], set: bo, self: false, ctx: null, mode: null, example: false, grp: 'Ü1', ...d,
});

export const API: Record<string, Muc> = {
    '/api/v1/bai-tap': { data: { chapters: [], lessons: [], sets: [{ slug: 'pl-e', title: 'Thêm -e', section: 'plural', count: 5, done: 1, weak: 7 }] } },
    '/api/v1/toi': {
        data: {
            id: '01JDTEST0000000000000000AA', name: 'Lan', email: 'lan@example.com', ui_locale: 'vi', timezone: 'Asia/Ho_Chi_Minh', created_at: 1764201600,
            course: { slug: 'tieng-duc', level_min: 1, level_max: 4, goal: null, level: null },
            settings: { new_per_session: 10, daily_goal: 20, font_size: 'md', season: 'auto', meaning_langs: ['vi', 'en', 'zh'] }, ai: { state: 'ready' },
        },
    },
    '/api/v1/hom-nay': { data: { skill_tip: { skill: 'listen', reason: 'none', score: null, to: '/nghe' } } },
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
