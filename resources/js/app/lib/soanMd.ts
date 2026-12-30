// Soạn Markdown của nội dung khoá học thành các khối để vẽ (giao diện L đợt 27, docs/viec-giao-dien-l-dot-27.md mục 4): điểm có số thành tiêu đề,
// câu tiếng Đức in nghiêng đứng riêng thành dòng ví dụ, khối trích thành ô Mẹo, Chú ý, Nhớ, dòng "Fachwörter" thành bảng thuật ngữ.
// Không bỏ chữ nào của nội dung, chỉ chia lại. Hàm thuần.
import { chuanBang, chuTron, coBut, hoaDau, tachNhanGhiChu, type BangMau, type Giong, type LoaiGhiChu } from './mauNguPhap';
import { manhMd, tachMd, type KhoiMd, type ManhMd } from './md';

/** Câu ví dụ: các mảnh chữ tiếng Đức, lời giải thích hay nghĩa đi sau (Markdown). */
export type ViDu = { de: ManhMd[]; nghia: string | null };
/** Chữ để đọc thành tiếng của một câu ví dụ. */
export const chuCuaViDu = (c: ViDu) =>
    c.de
        .map((m) => m.chu)
        .join('')
        .trim();
export type ThuatNgu = { mao: Giong | null; tu: string; duoi: string | null; nghia: string | null };

export type KhoiVe =
    | { kieu: 'diem'; so: number; ten: string }
    | { kieu: 'doan'; dong: string[] }
    | { kieu: 'vi-du'; cau: ViDu[] }
    | { kieu: 'ds'; so: boolean; muc: { chu: string; cau: ViDu[] | null; phu: string | null }[] }
    | { kieu: 'bang'; bang: BangMau }
    | { kieu: 'day-chu'; cac: string[] }
    | { kieu: 'ghi-chu'; loai: LoaiGhiChu | 'tom-tat' | null; con: KhoiVe[] }
    | { kieu: 'thuat-ngu'; cac: ThuatNgu[] };

/** Chữ nay đứng đầu một dòng riêng: viết hoa chữ đầu, trừ khi là một dãy từ ("abholen — abgeholt · …"). */
export const dauDong = (s: string) => (/^\S+(?:\s+\S+){0,2}\s+[–—=→·]\s/.test(s) ? s : hoaDau(s));

// ---------------------------------------------------------------- điểm có số

/** Đoạn mở đầu bằng "**1. Tên.** chữ…": số, tên (bỏ dấu chấm, hai chấm cuối) và phần chữ sau tên (viết hoa lại vì đứng dòng riêng). */
export function tachDiem(dong: string): { so: number; ten: string; con: string } | null {
    const m = /^\*\*(\d+)\. (.+?)\*\*(?!\*)\s*(.*)$/.exec(dong);
    return m ? { so: Number(m[1]), ten: m[2].trim().replace(/[.:](\*?)$/, '$1'), con: dauDong(m[3].trim()) } : null;
}

// ---------------------------------------------------------------- câu ví dụ

const chuCua = (m: ManhMd[]) => m.map((x) => x.chu).join('');
/**
 * Chữ riêng của tiếng Việt. Không kể à á è é ì í ò ó ù ú ý: tiếng Đức cũng dùng ở từ mượn (Café, à la carte). Có chữ này là bản dịch của lời
 * giảng viết bằng tiếng Anh (docs/viec-moi-tieng.md), không phải câu tiếng Đức.
 */
const CHU_VIET = /[ăâđêôơưạảãấầẩẫậắằẳẵặẹẻẽếềểễệỉĩịọỏõốồổỗộớờởỡợụủũứừửữựỳỵỷỹ]/i;
const TIENG_ANH =
    /\b(?:I|the|is|are|of|you|your|my|this|that|and|with|not|it|they|we|he|she|learn|only|see|same|than|has|have|does|goes|didn't|don't|like|would|could|should|for|there|here|what|when|where|how|why|who|which|please|yes)\b/;
const TIENG_DUC =
    /[äöüß„]|\b(?:ich|du|er|sie|es|wir|ihr|mein\w*|dein\w*|sein\w*|der|die|das|den|dem|des|ein|eine[mnrs]?|kein\w*|und|oder|ist|sind|hat|haben|habe|wird|werden|wurde|nicht|mit|auf|zu|zum|zur|im|ins|am|an|von|vom|bei|beim|wie|was|wo|wer|wann|wem|wen|bitte|guten|gute|kann|muss|soll|darf|will)\b/i;
/** Tiếng của bản dịch đi kèm câu tiếng Đức: tiếng Việt khi giao diện tiếng Việt có bản dịch, còn lại là tiếng Anh của dữ liệu gốc. */
export const tiengDich = (chu: string): 'en' | 'vi' => (CHU_VIET.test(chu) ? 'vi' : 'en');
/**
 * Tiếng chính của một đoạn chữ của bài (lời giảng tiếng Anh ở A1 đến B1, tiếng Đức từ B2, bản dịch tiếng Việt; câu ví dụ tiếng Đức), để gắn
 * lang.
 */
export function tiengCua(chu: string): 'de' | 'en' | 'vi' {
    if (CHU_VIET.test(chu)) return 'vi';
    const dem = (re: RegExp) => chu.match(new RegExp(re.source, `${re.flags.replace('g', '')}g`))?.length ?? 0;
    return dem(TIENG_ANH) > dem(TIENG_DUC) ? 'en' : 'de';
}
/** Chữ hoa đầu câu về chữ thường, để "The", "Is" đầu câu cũng khớp TIENG_ANH (chữ hoa giữa câu là danh từ tiếng Đức: "der See"). */
const thuongDauCau = (s: string) => s.replace(/(^|[.!?:…]\s+|\()\p{Lu}(?=\p{Ll})/gu, (c) => c.toLowerCase());
/**
 * Cả câu là tiếng Anh hay tiếng Việt, hay là lời giảng có kèm vài từ tiếng Đức ("Only the masculine changes (den, einen)."): không có gì để
 * nghe.
 */
export function laLoiGiang(chu: string): boolean {
    if (CHU_VIET.test(chu)) return true;
    const s = thuongDauCau(chu);
    if (TIENG_ANH.test(s) && !TIENG_DUC.test(s)) return true;
    const ngoai = s.replace(/\([^()]*\)/g, ' ');
    const t = /\p{L}/u.test(ngoai) ? ngoai : s;
    const dem = (re: RegExp) => t.match(new RegExp(re.source, `${re.flags.replace('g', '')}g`))?.length ?? 0;
    return dem(TIENG_ANH) >= 2 && dem(TIENG_ANH) >= dem(TIENG_DUC);
}

/** Một câu tiếng Đức trọn vẹn: bắt đầu bằng chữ hoa (hay ngoặc kép, …), từ hai chữ, có dấu hết câu. */
function laCau(manh: ManhMd[]): boolean {
    const s = chuCua(manh).trim();
    return /^[„"“…(]*[\p{Lu}\d]|^…/u.test(s) && /[.!?…]["“”»)]*$/.test(s) && s.split(/\s+/).length >= 2 && !laLoiGiang(s);
}

/** Cắt các mảnh tại những khoảng [tu, den) của chuỗi ghép lại (bỏ phần trong khoảng). */
function catManh(manh: ManhMd[], cat: [number, number][]): ManhMd[][] {
    const ra: ManhMd[][] = [[]];
    let o = 0;
    let c = 0;
    for (const m of manh) {
        let i = 0;
        while (i < m.chu.length) {
            const dau = o + i;
            if (c < cat.length && dau >= cat[c][0]) {
                const boQua = Math.min(m.chu.length - i, cat[c][1] - dau);
                i += Math.max(0, boQua);
                if (o + i >= cat[c][1]) {
                    c++;
                    ra.push([]);
                }
                continue;
            }
            const het = c < cat.length ? Math.min(m.chu.length, cat[c][0] - o) : m.chu.length;
            ra[ra.length - 1].push({ ...m, chu: m.chu.slice(i, het) });
            i = het;
        }
        o += m.chu.length;
    }
    return ra.filter((x) => chuCua(x).trim() !== '');
}

/** Cụm nghiêng có nhiều câu "Câu. — Câu." / "Câu. · Câu.": tách từng câu; phần nào không phải câu trọn vẹn thì để nguyên cả cụm. */
function tachCau(manh: ManhMd[]): ManhMd[][] {
    const s = chuCua(manh);
    const cat = [...s.matchAll(/(?<=[.!?…]["“”]?)\s+[–—·/]\s+/g)].map((m): [number, number] => [m.index, m.index + m[0].length]);
    const phan = catManh(manh, cat);
    return phan.length > 1 && phan.every((p) => chuCua(p).trim().length > 0 && /[.!?…]["“”)]*$/.test(chuCua(p).trim())) ? phan : [manh];
}

type Doan = { kieu: 'chu'; chu: string } | { kieu: 'cau'; cau: ViDu };

/** Vị trí các cụm in nghiêng (một dấu *) ở ngoài chữ đậm trong một dòng: [đầu, cuối) kể cả dấu *. */
function cacCumNghieng(dong: string): [number, number][] {
    const ra: [number, number][] = [];
    let i = 0;
    while (i < dong.length) {
        if (dong[i] !== '*') {
            i++;
            continue;
        }
        let sao = 0;
        while (dong[i + sao] === '*') sao++;
        if (sao === 2) {
            // Chữ đậm ở ngoài: nhảy tới dấu đóng (bên trong có thể có *nghiêng*)
            const dong2 = dong.indexOf('**', i + 2);
            i = dong2 < 0 ? dong.length : dong2 + 2;
            continue;
        }
        // Mở nghiêng (* hay ***: nghiêng rồi đậm): đi tới dấu * đóng, bỏ qua các cặp ** bên trong
        let dam = sao === 3;
        let j = i + sao;
        let dongLai = -1;
        while (j < dong.length) {
            if (dong[j] !== '*') {
                j++;
                continue;
            }
            let k = 0;
            while (dong[j + k] === '*') k++;
            if (k === 1) {
                dongLai = j + 1;
                break;
            }
            if (k === 2) {
                dam = !dam;
                j += 2;
                continue;
            }
            // *** : đóng cả đậm lẫn nghiêng
            if (dam) {
                dongLai = j + 3;
                break;
            }
            j += k;
        }
        if (dongLai < 0) break;
        ra.push([i, dongLai]);
        i = dongLai;
    }
    return ra;
}

/**
 * Chia một dòng thành lời giảng và câu ví dụ. Câu ví dụ là cụm in nghiêng trọn câu tiếng Đức đứng riêng: ở đầu dòng, sau dấu hai chấm, dấu hết câu
 * hay gạch, và sau nó là hết dòng, một câu khác, một ngoặc, một gạch hay một câu mới. Cụm nằm giữa lời giảng thì để nguyên trong dòng.
 */
export function chiaDong(dong: string): Doan[] {
    const ra: Doan[] = [];
    let tu = 0;
    const them = (chu: string) => {
        const s = chu
            .replace(/^\s*[–—·]\s+/, '')
            .replace(/\s+[–—·]\s*$/, '')
            .trim();
        if (s !== '' && !/^[–—·/.,;]+$/.test(s)) ra.push({ kieu: 'chu', chu: ra.length > 0 ? dauDong(s) : s });
    };
    const day = (chu: string) => {
        const s = chu.trim();
        const cuoi = ra[ra.length - 1];
        // Ngoặc hay lời ngắn sau gạch ngay sau câu ví dụ là nghĩa của câu đó; lời dẫn vào câu kế ("**Negative:**") thì đứng riêng
        if (cuoi?.kieu === 'cau' && cuoi.cau.nghia === null) {
            const ngoac = /^\(([^()]*(?:\([^()]*\)[^()]*)*)\)\.?\s*(.*)$/.exec(s);
            if (ngoac && ngoac[1].length <= 140 && !/^=/.test(ngoac[2])) {
                cuoi.cau.nghia = ngoac[1].replace(/^=\s*/, '');
                them(ngoac[2]);
                return;
            }
            const gach = /^[–—]\s+(.+)$/.exec(s);
            if (gach && gach[1].length <= 120 && !/:\**$/.test(gach[1]) && !/^\*\*[^*]*(?:\*[^*]+\*[^*]*)?\*\*$/.test(gach[1])) {
                cuoi.cau.nghia = gach[1];
                return;
            }
        }
        them(s);
    };

    for (const [a, b] of cacCumNghieng(dong)) {
        const manh = manhMd(dong.slice(a, b));
        if (!manh.every((m) => m.nghieng)) continue;
        // "Câu tiếng Đức. — Câu tiếng Anh." trong cùng một cụm: câu tiếng Anh (hay bản dịch) là nghĩa của câu trước nó
        const cau: ViDu[] = [];
        for (const p of tachCau(manh)) {
            const cuoi = cau[cau.length - 1];
            if (cuoi && cuoi.nghia === null && laLoiGiang(chuCua(p))) cuoi.nghia = chuCua(p).trim();
            else cau.push({ de: p, nghia: null });
        }
        if (!cau.every((c) => laCau(c.de))) continue;
        const truoc = dong.slice(tu, a);
        const sau = dong.slice(b);
        // Câu sai được dẫn ra ("Not: …", "✗ …") không thành câu ví dụ để nghe theo
        if (/(?:\b(?:not|wrong|say|nicht|falsch)|[✗✘])[:*\s]*$/i.test(truoc)) continue;
        const dungRieng = /^\s*$|[:.!?…)–—·]\s*$|[.!?:]\*\*\s*$/.test(truoc) && /^\s*$|^\s*(?:[–—·/(]|\*|\p{Lu}|„)/u.test(sau) && !/^\s*[=→]/.test(sau);
        if (!dungRieng || (truoc.trim() !== '' && /^\s*[–—·/]\s*$/.test(truoc) && ra.length === 0)) continue;
        day(truoc);
        ra.push(...cau.map((c): Doan => ({ kieu: 'cau', cau: c })));
        tu = b;
    }
    day(dong.slice(tu));
    return ra;
}

/** Dòng chỉ gồm câu ví dụ (kèm nghĩa) thì trả các câu; còn lại null. Dùng cho mục danh sách. */
export function tachViDu(dong: string): ViDu[] | null {
    const d = chiaDong(dong);
    return d.length > 0 && d.every((x) => x.kieu === 'cau') ? d.map((x) => (x as { cau: ViDu }).cau) : null;
}

// ---------------------------------------------------------------- thuật ngữ, tóm tắt

/** "*Fachwörter: das **Attribut**, -e (attribute) · …*" thành từng thuật ngữ; không phải dòng đó thì null. */
export function tachThuatNgu(dong: string): ThuatNgu[] | null {
    const m = /^\*(?:Fachwörter|Fachwort|Thuật ngữ):\s*(.+)\*$/.exec(dong.trim());
    if (!m) return null;
    return m[1].split(' · ').map((x) => {
        const s = x.trim().replace(/\.$/, '');
        const n = /^(?:(der|die|das) )?\*\*(.+?)\*\*(?:,?\s*([^(]*?))?\s*(?:\((.+)\))?$/.exec(s);
        return n
            ? { mao: (n[1] as Giong | undefined) ?? null, tu: chuTron(n[2]), duoi: n[3]?.trim() || null, nghia: n[4] ?? null }
            : { mao: null, tu: chuTron(s), duoi: null, nghia: null };
    });
}

/** "*In short: …*": tóm tắt bằng tiếng Anh ở cuối phần. */
const tachTomTat = (dong: string) => /^\*(?:In short|Tóm tắt):\s*(.+)\*$/.exec(dong.trim())?.[1] ?? null;

// ---------------------------------------------------------------- soạn

function soanDoan(dong: string[]): KhoiVe[] {
    const ra: KhoiVe[] = [];
    const chu = (s: string) => {
        const cuoi = ra[ra.length - 1];
        if (cuoi?.kieu === 'doan') cuoi.dong.push(s);
        else ra.push({ kieu: 'doan', dong: [s] });
    };
    for (const d of dong) {
        const tn = tachThuatNgu(d);
        const tt = tachTomTat(d);
        if (tn) {
            ra.push({ kieu: 'thuat-ngu', cac: tn });
            continue;
        }
        if (tt !== null) {
            ra.push({ kieu: 'ghi-chu', loai: 'tom-tat', con: [{ kieu: 'doan', dong: [tt] }] });
            continue;
        }
        const diem = tachDiem(d);
        if (diem) ra.push({ kieu: 'diem', so: diem.so, ten: diem.ten });
        for (const x of chiaDong(diem ? diem.con : d)) {
            const cuoi = ra[ra.length - 1];
            if (x.kieu === 'chu') chu(x.chu);
            else if (cuoi?.kieu === 'vi-du') cuoi.cau.push(x.cau);
            else ra.push({ kieu: 'vi-du', cau: [x.cau] });
        }
    }
    return ra;
}

function soanTrich(con: KhoiMd[]): KhoiVe[] {
    const ra: Extract<KhoiVe, { kieu: 'ghi-chu' }>[] = [];
    const o = (loai: LoaiGhiChu | null) => {
        ra.push({ kieu: 'ghi-chu', loai, con: [] });
        return ra[ra.length - 1];
    };
    for (const k of con) {
        if (k.kieu !== 'doan') {
            (ra[ra.length - 1] ?? o(null)).con.push(...soanKhoi(k, false));
            continue;
        }
        // Mỗi dòng có nhãn mở một ô mới ("> **Merke:** …" rồi "> **Achtung:** …")
        for (const d of k.dong) {
            const nhan = tachNhanGhiChu(d);
            const nay = nhan.loai || ra.length === 0 ? o(nhan.loai) : ra[ra.length - 1];
            const cuoi = nay.con[nay.con.length - 1];
            if (nhan.con === '') continue;
            if (cuoi?.kieu === 'doan') cuoi.dong.push(nhan.con);
            else nay.con.push({ kieu: 'doan', dong: [nhan.con] });
        }
    }
    return ra.filter((x) => x.con.length > 0);
}

function soanKhoi(k: KhoiMd, nguPhap: boolean): KhoiVe[] {
    if (k.kieu === 'doan') return nguPhap ? soanDoan(k.dong) : [k];
    if (k.kieu === 'trich') return soanTrich(k.con);
    if (k.kieu === 'ds') {
        return [
            {
                kieu: 'ds',
                so: k.so,
                muc: k.muc.map((chu) => {
                    // "Ich kann grüßen. — *I can greet people.*": nghĩa xuống dòng nhỏ dưới câu tiếng Đức
                    const doi = nguPhap ? null : /^(.+?[.!?…]\*?)\s+[–—]\s+\*([^*]+)\*$/.exec(chu);
                    return doi ? { chu: doi[1], cau: null, phu: doi[2] } : { chu, cau: nguPhap ? tachViDu(chu) : null, phu: null };
                }),
            },
        ];
    }
    if (k.dau && k.hang.length === 0) return [{ kieu: 'day-chu', cac: k.dau.filter((o) => o !== '') }];
    return [{ kieu: 'bang', bang: chuanBang(k) }];
}

/** nguPhap: bài ngữ pháp (chia câu ví dụ, tiêu đề có số); nội dung khác chỉ đổi khung bảng, khối trích, danh sách. */
export const soanMd = (chu: string, nguPhap = false): KhoiVe[] => tachMd(chu).flatMap((k) => soanKhoi(k, nguPhap));

// ---------------------------------------------------------------- màu nào có trong bài (dòng chú giải)

export type MauBai = 'verb' | 'nho' | Giong;
export const THU_TU_MAU: MauBai[] = ['verb', 'nho', 'der', 'die', 'das'];

/** Mảnh đậm nằm trong cụm nghiêng có cả phần không đậm: chỗ cần nhớ của một câu ví dụ. Mảng cùng thứ tự với manh. */
export function butTrongCau(manh: ManhMd[]): boolean[] {
    return manh.map((m, i) => {
        if (!m.dam || !m.nghieng) return false;
        let a = i;
        let b = i;
        while (a > 0 && manh[a - 1].nghieng) a--;
        while (b < manh.length - 1 && manh[b + 1].nghieng) b++;
        return manh.slice(a, b + 1).some((x) => !x.dam && /\p{L}/u.test(x.chu));
    });
}

const coButChu = (s: string) => butTrongCau(manhMd(s)).some(Boolean);
const coButCau = (v: ViDu) => butTrongCau(v.de).some(Boolean);

function gomMau(k: KhoiVe, co: Set<MauBai>): void {
    if (k.kieu === 'doan' && k.dong.some(coButChu)) co.add('nho');
    if (k.kieu === 'vi-du' && k.cau.some(coButCau)) co.add('nho');
    if (k.kieu === 'ds' && k.muc.some((m) => coButChu(m.chu))) co.add('nho');
    if (k.kieu === 'ghi-chu') k.con.forEach((c) => gomMau(c, co));
    if (k.kieu === 'bang') {
        [...k.bang.cot.dau, ...k.bang.cot.than, ...k.bang.giongHang].forEach((x) => x && co.add(x));
        if (k.bang.hang.some((h) => h.some((o, j) => coBut(k.bang, o, j)))) co.add('nho');
    }
}

/** Các màu mà các khối có dùng, theo thứ tự hiện ở dòng chú giải. */
export function mauCua(khoi: KhoiVe[]): MauBai[] {
    const co = new Set<MauBai>();
    khoi.forEach((k) => gomMau(k, co));
    return THU_TU_MAU.filter((x) => co.has(x));
}
