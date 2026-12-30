// Màu của bài ngữ pháp (giao diện L đợt 27, docs/viec-giao-dien-l-dot-27.md mục 4). Nội dung là Markdown, không có ngữ nghĩa, nên màu suy ra
// từ cấu trúc: tiêu đề cột, ngôi ở đầu hàng, chữ đầu khối ghi chú. Hàm thuần; lib/soanMd.ts dùng để soạn, components/nguPhap/ vẽ.
import { manhMd } from './md';

export type Giong = 'der' | 'die' | 'das';
/** Cột động từ, hay cột theo giống. */
export type LoaiCot = 'verb' | Giong | null;

/** Chữ trơn của một ô: bỏ dấu *, gộp khoảng trắng. */
export const chuTron = (o: string) => o.replace(/\*/g, '').replace(/\s+/g, ' ').trim();

// ---------------------------------------------------------------- giống

const TU_GIONG: [Giong, RegExp][] = [
    ['der', /^(?:der(?:-wort)?|mask\p{L}*|masc\p{L}*|giống đực)\.?$/iu],
    ['die', /^(?:die(?:-wort)?|fem\p{L}*|giống cái)\.?$/iu],
    ['das', /^(?:das(?:-wort)?|neut\p{L}*|giống trung)\.?$/iu],
];

/** Ô là nhãn giống ("masculine", "der-Wort (m)", "+ feminine / plural"): các giống được nhắc; không phải nhãn thì rỗng. */
function cacGiong(o: string): Giong[] {
    const phan = chuTron(o)
        .replace(/\([^)]*\)/g, '')
        .replace(/^\+\s*/, '')
        .split(/\s*(?:\/|,|&|\bund\b|\band\b)\s*/)
        .map((x) => x.trim())
        .filter(Boolean);
    const ra: Giong[] = [];
    for (const p of phan) {
        const g = TU_GIONG.find(([, re]) => re.test(p));
        if (g) ra.push(g[0]);
        else if (!/^(?:plural|số nhiều)$/i.test(p)) return [];
    }
    return ra;
}

/** Giống của từng ô khi cả dãy nói về giống (nhắc ít nhất hai giống); ô nhắc nhiều giống, hay giống kèm số nhiều thì theo giống duy nhất nếu có. */
export function giongTheoDay(day: string[]): (Giong | null)[] {
    const g = day.map(cacGiong);
    if (new Set(g.flat()).size < 2) return day.map(() => null);
    return g.map((x) => (x.length === 1 ? x[0] : null));
}

// ---------------------------------------------------------------- cột động từ

const NGOI = /^(?:ich|du|er|sie|es|man|wir|ihr)(?:\s*\/\s*(?:ich|du|er|sie|es|man|wir|ihr))*$/i;
export const laNgoi = (o: string) => NGOI.test(chuTron(o));

/** Tiêu đề cột nói thẳng là động từ. */
const COT_DONG_TU =
    /^(?:verb(?:en|s|form(?:en)?)?(?!\s+(?:position|type|takes))(?!\p{L})|(?:position|pos\.|vị trí) ?2(?!\d)|haben(?!\p{L})|sein(?!\p{L})|werden(?!\p{L}|\s*[+=])|hilfsverb|partizip(?!\p{L})|konjugation|linke klammer|rechte klammer|động từ|position 1 \(verb\))/iu;
/** Cột cuối câu của bảng vị trí: phần sau của động từ. */
const COT_CUOI_CAU = /^(?:end|ende|cuối câu|infinitiv\p{L}*)(?!\p{L})/iu;
/** Cột không phải dạng của động từ trong bảng chia theo ngôi. */
const KHONG_CHIA =
    /beispiel|example|ví dụ|bedeutung|meaning|nghĩa|satz|sentence|ending|endung|đuôi|pronom|pronoun|possess|reflexiv|akkusativ|accusative|dativ|genitiv|^\+/i;
const BANG_DAI_TU = /nominativ|akkusativ|accusative|dativ|genitiv|kasus|(?:^| )case(?: |$)|pronom|pronoun/i;
const BANG_VI_TRI = /^(?:(?:position|pos\.|vị trí) ?[12]|vorfeld|main clause|hauptsatz|mệnh đề chính)(?!\p{L})/iu;

const dai = (hang: string[][], j: number) => Math.max(0, ...hang.map((h) => chuTron(h[j] ?? '').length));

/** Màu của từng cột: dau cho ô tiêu đề, than cho các ô bên dưới. */
export function mauCot(dau: string[] | null, hang: string[][]): { dau: LoaiCot[]; than: LoaiCot[] } {
    const n = Math.max(dau?.length ?? 0, ...hang.map((h) => h.length), 0);
    const trong = () => Array.from({ length: n }, (): LoaiCot => null);
    const ra = { dau: trong(), than: trong() };
    const ten = Array.from({ length: n }, (_, j) => chuTron(dau?.[j] ?? ''));

    if (dau) {
        const g = giongTheoDay(dau);
        if (g.some((x) => x !== null)) return { dau: g, than: g };
    }

    // Bảng chia theo ngôi: ngôi ở đầu hàng, mỗi cột sau là một động từ
    const theoNgoi = hang.length >= 2 && hang.filter((h) => laNgoi(h[0] ?? '')).length >= hang.length * 0.6;
    // Ngôi nằm ngang ở hàng tiêu đề (ich | du | er…): ô bên dưới là dạng của động từ, trừ bảng đại từ (Akkusativ: mich, dich…)
    const ngang = ten.filter(laNgoi).length >= 2 && !BANG_DAI_TU.test([ten[0], ...hang.map((h) => chuTron(h[0] ?? ''))].join(' '));
    // Ba dạng của động từ (Infinitiv, Präteritum, Partizip II): cột nào cũng là động từ, tô thì không giúp phân biệt
    const baDang = !ngang && ten.some((x) => /^infinitiv(?:e)?$/i.test(x));
    const coViTri = ten.some((x) => BANG_VI_TRI.test(x));

    for (let j = 0; j < n; j++) {
        // Ô dài là câu, không phải dạng của động từ
        if (dai(hang, j) > 34) continue;
        if (ngang) {
            if (laNgoi(ten[j])) ra.than[j] = 'verb';
        } else if (theoNgoi) {
            const cungLaNgoi = hang.every((h) => laNgoi(h[j] ?? ''));
            if (j > 0 && !cungLaNgoi && !KHONG_CHIA.test(ten[j])) ra.dau[j] = ra.than[j] = 'verb';
        } else if (!baDang && (COT_DONG_TU.test(ten[j]) || (coViTri && COT_CUOI_CAU.test(ten[j])))) {
            ra.dau[j] = ra.than[j] = 'verb';
        }
    }
    // Cột nào cũng tô thì màu không phân biệt được gì
    return !ngang && ra.than.every((x) => x === 'verb') ? { dau: trong(), than: trong() } : ra;
}

// ---------------------------------------------------------------- bảng

/** Bảng đã chuẩn bị để vẽ. */
export type BangMau = {
    dau: string[] | null;
    hang: string[][];
    cot: { dau: LoaiCot[]; than: LoaiCot[] };
    /** Giống của ô đầu mỗi hàng khi cột đầu là nhãn giống ("masculine", "die"…). */
    giongHang: (Giong | null)[];
    /** Ô đầu mỗi hàng là nhãn ngắn (ngôi, cách, tên loại): vẽ đậm. */
    nhanHang: boolean;
    /** Cột mà ô nào cũng in đậm cả ô: đậm thường, không tô bút dạ quang. */
    damCaCot: boolean[];
    /** Độ dài chữ lớn nhất của từng cột, để chia bề ngang. */
    daiCot: number[];
    /** Bảng đã đổi hàng thành cột (bangDoc): giống nằm ở hàng nên cả hàng mang màu của giống. */
    mauCaHang?: boolean;
    /** Bảng vị trí trong câu có động từ in đậm: ô đậm nào cũng là động từ ("**Stehst** | du"), ô không đậm ở cột động từ thì không. */
    damLaVerb: boolean;
};

const LA_SO = /^\d[\d.,]*(?: ?[%.])?$/;
const laSo = (o: string | undefined) => LA_SO.test(chuTron(o ?? ''));
const soChu = (o: string) => chuTron(o).split(' ').filter(Boolean).length;

/** Hàng tiêu đề thật ra là dữ liệu: có câu trọn vẹn, có ngôi đi với động từ (ich | habe), số trên số, hay một dãy dài ngăn bằng "·". */
export function dauLaDuLieu(dau: string[], hang: string[][]): boolean {
    return (
        dau.some((o) => /[^.…][.!]$/.test(chuTron(o)) && soChu(o) >= 3) ||
        dau.some((o) => o.split(' · ').length >= 3) ||
        (dau.length > 1 && laNgoi(dau[0]) && !laNgoi(dau[1])) ||
        dau.some((o, j) => laSo(o) && hang.length > 0 && hang.every((h) => laSo(h[j])))
    );
}

/** Ô in đậm cả ô; phần trong ngoặc là chú thích, không tính. */
export function damCaO(o: string): boolean {
    const con = o.replace(/\([^)]*\)/g, '').trim();
    return con.includes('**') && manhMd(con).every((m) => m.dam || !/[\p{L}\d]/u.test(m.chu));
}

const coChu = (o: string | undefined) => !!o && !/^[–—-]?$/.test(chuTron(o));

/** Cỡ của nhóm cột lặp lại theo bề ngang (Letter | Name | Letter | Name…, 21 | einundzwanzig | 35 | …, ich | habe | wir | haben); không lặp thì 0. */
function nhomCot(dau: string[] | null, hang: string[][], n: number): number {
    for (const g of [2, 3]) {
        if (n < g * 2 || n % g !== 0) continue;
        if (dau ? dau.every((o, j) => chuTron(o) !== '' && chuTron(o) === chuTron(dau[j % g])) : false) return g;
        const loai = (o: string | undefined) => (laSo(o) ? 'so' : laNgoi(o ?? '') ? 'ngoi' : 'chu');
        if (
            !dau &&
            g === 2 &&
            hang.every((h) => h.every((o, j) => loai(o) === loai(h[j % 2]))) &&
            hang.every((h) => loai(h[0]) !== 'chu' && loai(h[1]) === 'chu')
        )
            return g;
    }
    return 0;
}

/**
 * Xếp lại bảng rộng cho dễ đọc trên điện thoại: nhóm cột lặp thì chồng xuống dưới nhau; bảng nhiều cột mà chỉ một, hai hàng (1. | 2. | 3. …,
 * ich | du | er…) thì đổi hàng thành cột.
 */
export function xepBang(dau: string[] | null, hang: string[][]): { dau: string[] | null; hang: string[][] } {
    const n = Math.max(dau?.length ?? 0, ...hang.map((h) => h.length), 0);
    const rong = Array.from({ length: n }, (_, j) => dai(hang, j)).reduce((a, b) => a + b, 0);
    const g = nhomCot(dau, hang, n);
    if (g > 0 && (rong > 30 || (!dau && laNgoi(hang[0]?.[0] ?? '')))) {
        const moi: string[][] = [];
        for (let k = 0; k < n; k += g) for (const h of hang) if (h.slice(k, k + g).some(coChu)) moi.push(h.slice(k, k + g));
        // Bảng chữ cái 30 hàng thì để ba cặp cột cạnh nhau, xếp dọc sẽ quá dài
        if (moi.length <= 14) return { dau: dau ? dau.slice(0, g) : null, hang: moi };
    }
    if (dau && ((n >= 5 && hang.length === 1) || (n >= 7 && hang.length <= 3 && hang.length > 0))) {
        const coNhan = !coChu(dau[0]) || /nominativ|kasus|case/i.test(dau[0]);
        const cot = Array.from({ length: n }, (_, j) => [dau[j] ?? '', ...hang.map((h) => h[j] ?? '')]);
        return coNhan ? { dau: cot[0], hang: cot.slice(1) } : { dau: null, hang: cot };
    }
    return { dau, hang };
}

export function chuanBang(k: { dau: string[] | null; hang: string[][] }): BangMau {
    const laDuLieu = k.dau !== null && k.hang.length > 0 && dauLaDuLieu(k.dau, k.hang);
    const { dau, hang } = xepBang(laDuLieu ? null : k.dau, laDuLieu && k.dau ? [k.dau, ...k.hang] : k.hang);
    const n = Math.max(dau?.length ?? 0, ...hang.map((h) => h.length), 0);
    const cot = Array.from({ length: n }, (_, j) => j);
    const mau = mauCot(dau, hang);
    const oVerb = hang.flatMap((h) => h.filter((o, j) => mau.than[j] === 'verb' && coChu(o)));
    return {
        dau,
        hang,
        cot: mau,
        damLaVerb: (dau ?? []).some((o) => BANG_VI_TRI.test(chuTron(o))) && oVerb.length > 0 && oVerb.filter(damCaO).length >= oVerb.length * 0.6,
        giongHang: giongTheoDay(hang.map((h) => h[0] ?? '')),
        nhanHang: n > 1 && hang.length > 0 && dai(hang, 0) <= 26 && !hang.some((h) => /[^.…][.!?]$/.test(chuTron(h[0] ?? '')) && soChu(h[0] ?? '') >= 3),
        damCaCot: cot.map((j) => {
            const co = hang.filter((h) => coChu(h[j]));
            return co.length > 0 && co.filter((h) => damCaO(h[j])).length >= co.length * 0.75;
        }),
        daiCot: cot.map((j) => Math.max(dai(hang, j), chuTron(dau?.[j] ?? '').length)),
    };
}

/** Ô ngắn (n), ô vừa (v: một câu ngắn), ô dài (d: lời giảng, được xuống dòng trước); KhungVua dựa vào đó để xếp bảng cho vừa. */
export const loaiDai = (n: number): 'n' | 'v' | 'd' => (n <= 14 ? 'n' : n <= 30 ? 'v' : 'd');

/** Bề ngang (px) bảng cần để ô ngắn và ô vừa nằm trên một dòng. */
export const rongBang = (daiCot: number[]): number => daiCot.reduce((x, n) => x + (n > 30 ? 22 : n) * 7.8 + 28, 0);

/**
 * Bảng rộng mà ít hàng ("| masculine | feminine | neuter | plural" với hai, ba cách): bản đổi hàng thành cột cho điện thoại, không phải cuộn ngang.
 * Bảng vừa màn, bảng nhiều hàng, bảng vị trí trong câu (đọc theo hàng ngang) thì null.
 */
export function bangDoc(b: BangMau): BangMau | null {
    const n = b.daiCot.length;
    const { dau, hang } = b;
    if (!dau || !b.nhanHang || n < 4 || hang.length < 2 || hang.length > n - 2 || b.cot.dau.includes('verb') || b.cot.than.includes('verb')) return null;
    if (b.daiCot.reduce((x, y) => x + Math.max(y, 4), 0) + n * 2 < 44) return null;
    const cot = Array.from({ length: n }, (_, j) => [dau[j] ?? '', ...hang.map((h) => h[j] ?? '')]);
    const moi = { dau: cot[0], hang: cot.slice(1) };
    const giong = b.cot.dau.slice(1).map((x) => (x === 'verb' ? null : x));
    return {
        ...moi,
        cot: { dau: moi.dau.map(() => null), than: moi.dau.map(() => null) },
        giongHang: giong,
        nhanHang: true,
        damCaCot: moi.dau.map((_, j) => j === 0),
        daiCot: moi.dau.map((o, j) => Math.max(dai(moi.hang, j), chuTron(o).length)),
        mauCaHang: true,
        damLaVerb: false,
    };
}

/** Màu của một ô thân bảng theo cột; bảng vị trí có động từ in đậm thì theo chữ đậm của từng ô. */
export const mauO = (b: BangMau, o: string, j: number): LoaiCot =>
    b.damLaVerb ? (damCaO(o) ? 'verb' : b.cot.than[j] === 'verb' ? null : b.cot.than[j]) : b.cot.than[j];

/** Ô có chỗ tô bút dạ quang: có chữ đậm mà không phải đậm cả ô của một cột đậm. */
export const coBut = (b: BangMau, o: string, j: number) => o.includes('**') && !(damCaO(o) && (j === 0 || b.damCaCot[j] || b.damLaVerb));

// ---------------------------------------------------------------- khối ghi chú

export type LoaiGhiChu = 'meo' | 'chu-y' | 'nho';

/** Nhãn được thay bằng nhãn theo tiếng giao diện (bỏ khỏi nội dung). */
const NHAN_BO: [LoaiGhiChu, RegExp][] = [
    ['meo', /^(?:tipp?|mẹo)$/i],
    ['chu-y', /^(?:achtung|vorsicht|careful|warning|note|hinweis|lưu ý|chú ý)$/i],
    ['nho', /^(?:merke|merkhilfe|merksatz|regel|remember|rule|nhớ)$/i],
];
/** Nhãn còn mang nội dung: đổi màu khối nhưng giữ chữ. */
const NHAN_GIU: [LoaiGhiChu, RegExp][] = [
    ['meo', /^(?:a simple test|test|reading tip|cách thử.*|mẹo đọc)$/i],
    ['chu-y', /^(?:do not |nicht verwechseln|not the same|đừng |không giống nhau)/i],
    ['nho', /^(?:simple rule|memory rule|rule of |learn |learn$|pattern|quy tắc|học thuộc)/i],
];

/** Viết hoa chữ cái đầu khi câu mất nhãn ở trước ("the scale differs"); chữ nghiêng (thường là tiếng Đức) để nguyên. */
export const hoaDau = (s: string) =>
    /^\*(?!\*)/.test(s) ? s : s.replace(/^(\*\*)?(\p{Ll})/u, (_, d: string | undefined, c: string) => `${d ?? ''}${c.toUpperCase()}`);

/** Loại ghi chú theo chữ đầu của một dòng ("**Tipp:** …", "Merke: …"), và dòng còn lại sau khi bỏ nhãn. */
export function tachNhanGhiChu(dong: string): { loai: LoaiGhiChu | null; con: string } {
    // **Nhãn:** chữ | **Nhãn**: chữ | **Nhãn: phần còn lại** chữ | Nhãn: chữ
    const m = /^(\*\*)?(\p{L}[\p{L} ]{1,30}?)(?:\s*[:!.]\s*(\*\*)?|(\*\*)\s*[:!.]?)\s*(.*)$/u.exec(dong);
    if (!m) return { loai: null, con: dong };
    const nhan = m[2].trim();
    const giu = m[1] ? NHAN_GIU.find(([, re]) => re.test(nhan)) : undefined;
    if (giu) return { loai: giu[0], con: dong };
    const bo = NHAN_BO.find(([, re]) => re.test(nhan));
    if (!bo) return { loai: null, con: dong };
    // Nhãn nằm chung khối đậm với phần sau ("**Tip: learn verbs…** — …"): mở lại dấu đậm
    const moDam = m[1] && !m[3] && !m[4] && m[5] !== '' ? '**' : '';
    return { loai: bo[0], con: hoaDau(moDam + m[5]) };
}
