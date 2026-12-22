// API giả cho trang xem thử: đường dẫn → JSON (hoặc hàm). Sửa theo màn đang làm.
type Muc = unknown | ((url: URL, body: unknown) => unknown);

const bo = { slug: 'x', title: 'K01 · Zahlen · Telefonnummern', group: 'K01 · Hello!', note: null };
const cau = (id: number, d: object) => ({
    id, kind: 'fill', prompt: '', answers: [], options: null, hint: null, explanation: null, label: null, instr: null, case_sensitive: false,
    bank: null, tokens: null, lead: null, frag: [], set: bo, self: false, ctx: null, mode: null, example: false, grp: 'Ü1', ...d,
});

export const API: Record<string, Muc> = {
    '/api/v1/bai-tap/phien': {
        data: [
            cau(1, { prompt: '0151 4455', answers: ['null eins fünf eins vier vier fünf fünf'], instr: 'Schreiben Sie die Nummern in Wörtern.' }),
            cau(2, { prompt: 'Ich ___ aus München.', answers: ['komme'], hint: 'kommen', instr: 'Ergänzen Sie.' }),
            cau(3, { kind: 'mc', prompt: '___ Tisch ist groß.', answers: ['Der'], options: ['Der', 'Die', 'Das'] }),
            cau(4, { kind: 'open', mode: 'write', prompt: 'Schreiben Sie über sich.', answers: ['Ich heiße Sofia.'] }),
        ],
    },
};
