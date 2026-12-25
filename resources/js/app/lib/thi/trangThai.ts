// Chế độ thi (đề thi thử đợt 26): trạng thái của một bài đang làm, lưu tạm ở máy người học, đồng hồ theo phần thi, thân các lượt
// nộp. Bài làm nằm ở máy tới lúc nộp từng phần thi, như tờ đề trên bàn. Mọi hàm ở đây là hàm thuần (trừ đọc, ghi localStorage).
import { diemTuCham, type KetQuaPhanNop, type LuotDe, type MucDuc, type PhanNop } from '../deLuyen';
import { demTu } from '../viet';
import type { DeThi, PhanThi } from './deThi';

/** Bài nghe của một Teil: i là đoạn đang nghe (đã nghe xong i đoạn), l là lần phát của đoạn đó (từ 1). */
export type NgheTT = { tt: 'cho' | 'dang' | 'xong'; i: number; l: number };
export type TuChamTT = { y: boolean[]; nn: MucDuc };
/** AI chấm một phần Viết tự do hay Nói: cho là đang chờ, xong là máy chủ đã ghi điểm, loi là không chấm được (sang tự chấm). */
export type AiTT = 'cho' | 'xong' | 'loi';
/** vao: tấm đầu phần thi (quãng nghỉ); lam: đang làm; ai: chờ AI chấm; cham: tự chấm. */
export type ManThi = 'vao' | 'lam' | 'ai' | 'cham';

export type BaiThi = {
    v: 1;
    de: number;
    luot: number;
    man: ManThi;
    /** Phần thi và phần đang ở (chỉ số trong DeThi.moDun, DeThi.phan). */
    mo: number;
    pi: number;
    /** Bài làm theo mã phần: mã câu → lựa chọn; mã ô biểu mẫu → chữ; khoá text → bài viết. */
    tl: Record<string, Record<string, string>>;
    nghe: Record<string, NgheTT>;
    /** Lúc hết giờ (ms từ 1970) của từng phần thi đã bắt đầu; hetDe: của cả đề khi các phần thi không có đồng hồ riêng. */
    het: Record<string, number>;
    hetDe: number | null;
    /** Các phần thi đã nộp (không quay lại được). */
    nop: number[];
    /** Mã các phần chấm máy đã nộp ở máy này nhưng chưa tới được máy chủ (mất mạng, "làm tiếp, gửi sau"). */
    choGui: number[];
    /** Kết quả máy chủ trả theo mã phần (để xem lại). */
    kq: Record<string, KetQuaPhanNop>;
    /** Nói: số giây đã ghi, chữ app nghe được, dải sóng của lượt ghi, theo mã phần. */
    ghi: Record<string, number>;
    chu: Record<string, string>;
    song: Record<string, number[]>;
    /** Nói khi không có micro: các phần người học bấm "Tôi đã nói xong". */
    noiXong: number[];
    /** Nói: các phần app không nghe được chữ nào (được ghi lại). */
    im: number[];
    ai: Record<string, AiTT>;
    tc: Record<string, TuChamTT>;
    /** Viết lại câu: các ô tự kiểm đã đánh dấu, theo mã phần rồi mã câu. */
    vl: Record<string, Record<string, string[]>>;
    /** Đang tự chấm phần thứ mấy trong danh sách cần tự chấm. */
    ci: number;
    /** Máy không có giọng Đức và người học chọn làm đề, bỏ phần Nghe. */
    boNghe: boolean;
    /** Các phần thi đã báo "còn 5 phút". */
    bao5: number[];
};

const GIAY_BAO = 300;

export function baiMoi(de: DeThi, luot: number, boNghe = false): BaiThi {
    const b: BaiThi = {
        v: 1, de: de.id, luot, man: 'vao', mo: 0, pi: 0, tl: {}, nghe: {}, het: {}, hetDe: null, nop: [], choGui: [], kq: {}, ghi: {}, chu: {}, song: {},
        noiXong: [], im: [], ai: {}, tc: {}, vl: {}, ci: 0, boNghe, bao5: [],
    };
    if (boNghe) {
        de.moDun.forEach((m, k) => {
            if (m.skill !== 'listen') return;
            b.nop.push(k);
            b.choGui.push(...m.phan.map((pi) => de.phan[pi].id));
        });
    }
    return toiPhanThiKe(b, de);
}

/** Đưa bài tới phần thi chưa nộp đầu tiên (tấm đầu phần thi); hết phần thi thì giữ nguyên chỗ. */
export function toiPhanThiKe(b: BaiThi, de: DeThi): BaiThi {
    const ke = de.moDun.findIndex((_, k) => !b.nop.includes(k));
    if (ke < 0) return b;
    return { ...b, mo: ke, pi: de.moDun[ke].phan[0], man: 'vao' };
}

export const hetPhanThi = (b: BaiThi, de: DeThi) => de.moDun.every((_, k) => b.nop.includes(k));

/** Bấm "Bắt đầu phần …": đồng hồ của phần thi (hoặc của cả đề) bắt đầu chạy từ lúc này, nếu chưa chạy. */
export function batDauPhanThi(b: BaiThi, de: DeThi, bay: number): BaiThi {
    const phut = de.moDun[b.mo]?.phut ?? null;
    return {
        ...b,
        man: 'lam',
        pi: de.moDun[b.mo].phan[0],
        het: phut !== null && b.het[b.mo] === undefined ? { ...b.het, [b.mo]: bay + phut * 60_000 } : b.het,
        hetDe: phut === null && b.hetDe === null ? bay + de.phut * 60_000 : b.hetDe,
    };
}

/** Giây còn lại của phần thi đang làm; null khi đồng hồ chưa chạy. */
export function conLai(b: BaiThi, de: DeThi, bay: number): number | null {
    const het = de.moDun[b.mo]?.phut != null ? b.het[b.mo] : b.hetDe;
    return het == null ? null : Math.max(0, Math.ceil((het - bay) / 1000));
}

/** Có phải báo "còn 5 phút" lúc này không (mỗi phần thi một lần). */
export const canBao5 = (b: BaiThi, con: number | null) => con !== null && con <= GIAY_BAO && con > 0 && !b.bao5.includes(b.mo);

/** Mở lại sau khi rời phòng thi hay tải lại trang: bài nghe đang phát dở quay về đầu đoạn đang nghe, chờ bấm nghe tiếp. */
export function moLai(b: BaiThi): BaiThi {
    // vl: bài lưu từ bản app chưa có đề viết lại câu thì thiếu khoá này
    return { ...b, vl: b.vl ?? {}, nghe: Object.fromEntries(Object.entries(b.nghe).map(([k, v]) => [k, v.tt === 'dang' ? { ...v, tt: 'cho' as const } : v])) };
}

const coChu = (s: string | undefined) => (s ?? '').trim() !== '';

/** Phần này đã làm xong chưa (để đếm ở phiếu trả lời): với Đọc, Nghe thì đếm theo câu ở daLam. */
export function daLamPhan(b: BaiThi, p: PhanThi): boolean {
    const tl = b.tl[p.id] ?? {};
    if (p.skill === 'read' || p.skill === 'listen') return p.cau.every((c) => coChu(tl[c.id]));
    if (p.skill === 'write') return p.kieu === 'form' ? p.o.every((o) => coChu(tl[o.id])) : p.kieu === 'rewrite' ? p.cau.every((c) => coChu(tl[c.id])) : demTu(tl.text ?? '') > 0;
    return ((b.ghi[p.id] ?? 0) > 0 && !b.im.includes(p.id)) || b.noiXong.includes(p.id);
}

/** Số việc đã làm trên tổng số của một phần thi: mỗi câu Đọc, Nghe là một việc; mỗi Teil Viết, Nói là một việc. */
export function daLam(b: BaiThi, de: DeThi, mo: number): { xong: number; tong: number } {
    let xong = 0;
    let tong = 0;
    for (const pi of de.moDun[mo].phan) {
        const p = de.phan[pi];
        if (p.skill === 'read' || p.skill === 'listen') {
            tong += p.cau.length;
            xong += p.cau.filter((c) => coChu(b.tl[p.id]?.[c.id])).length;
        } else {
            tong += 1;
            xong += daLamPhan(b, p) ? 1 : 0;
        }
    }
    return { xong, tong };
}

/** Những gì chưa làm của một phần thi: số các câu chưa trả lời, tên các Teil Viết, Nói chưa làm. */
export function chuaLam(b: BaiThi, de: DeThi, mo: number): { cau: number[]; teil: string[] } {
    const cau: number[] = [];
    const teil: string[] = [];
    de.moDun[mo].phan.forEach((pi, k) => {
        const p = de.phan[pi];
        if (p.skill === 'read' || p.skill === 'listen') cau.push(...p.cau.filter((c) => !coChu(b.tl[p.id]?.[c.id])).map((c) => c.so));
        else if (!daLamPhan(b, p)) teil.push(p.teil ?? String(k + 1));
    });
    return { cau, teil };
}

/** Thân của một phần chấm máy (Đọc, Nghe, biểu mẫu); phần Viết tự do, Nói thì null. */
export function thanPhanMay(b: BaiThi, p: PhanThi): PhanNop | null {
    const tl = b.tl[p.id] ?? {};
    if (p.skill === 'read' || p.skill === 'listen') {
        return { part: p.id, answers: p.cau.filter((c) => coChu(tl[c.id])).map((c) => ({ question_id: c.id, choice: tl[c.id] })) };
    }
    if (p.skill === 'write' && p.kieu === 'form') {
        return { part: p.id, fields: Object.fromEntries(p.o.filter((o) => coChu(tl[o.id])).map((o) => [o.id, tl[o.id].trim().slice(0, 200)])) };
    }
    return null;
}

const phanTheoMa = (de: DeThi, id: number) => de.phan.find((p) => p.id === id);

/** Các phần gửi đi khi nộp một phần thi: phần chấm máy của nó, kèm các phần còn chờ gửi từ trước. */
export function thanNopPhanThi(b: BaiThi, de: DeThi, mo: number): PhanNop[] {
    const ma = new Set([...b.choGui, ...de.moDun[mo].phan.map((pi) => de.phan[pi].id)]);
    return [...ma].map((id) => phanTheoMa(de, id)).flatMap((p) => (p && !b.kq[p.id] ? [thanPhanMay(b, p)].filter((x): x is PhanNop => x !== null) : []));
}

/** Phần Viết tự do, viết lại câu, Nói có bài để chấm không (có chữ, có câu đã viết, có bản ghi, hoặc đã bấm "Tôi đã nói xong"). */
export function coBai(b: BaiThi, p: PhanThi): boolean {
    if (p.skill === 'speak') return daLamPhan(b, p);
    if (p.skill !== 'write') return false;
    if (p.kieu === 'free') return demTu(b.tl[p.id]?.text ?? '') > 0;
    return p.kieu === 'rewrite' && p.cau.some((c) => coChu(b.tl[p.id]?.[c.id]));
}

const laTuDo = (p: PhanThi) => (p.skill === 'write' && p.kieu === 'free') || p.skill === 'speak';
const laVietLai = (p: PhanThi) => p.skill === 'write' && p.kieu === 'rewrite';

/**
 * Các phần (chỉ số) phải tự chấm: Viết tự do, Nói có bài mà AI không chấm được (phần còn chờ AI chưa tính), và viết lại câu có
 * câu đã viết (luôn tự kiểm theo câu mẫu).
 */
export function canTuCham(b: BaiThi, de: DeThi): number[] {
    return de.phan
        .map((_, k) => k)
        .filter((k) => {
            const p = de.phan[k];
            if (b.kq[p.id] || !coBai(b, p)) return false;
            return laVietLai(p) || (laTuDo(p) && b.ai[p.id] !== 'xong' && b.ai[p.id] !== 'cho');
        });
}

/** Câu viết lại có chứa từ bắt buộc không (không kể hoa thường), như máy chủ kiểm. */
export const coTuKhoa = (cau: string, tuKhoa: string) => cau.trim() !== '' && cau.normalize('NFC').toLowerCase().includes(tuKhoa.normalize('NFC').toLowerCase());

/** Số ô tự kiểm được tính và tổng số ô của một đề viết lại câu: chỉ câu có từ bắt buộc mới được tính ô đã đánh dấu. */
export function oVietLai(b: BaiThi, p: PhanThi): { duoc: number; tong: number } {
    if (p.skill !== 'write' || p.kieu !== 'rewrite') return { duoc: 0, tong: 0 };
    let duoc = 0;
    let tong = 0;
    for (const c of p.cau) {
        const hop = c.checks.map((k) => k.id);
        tong += hop.length;
        if (coTuKhoa(b.tl[p.id]?.[c.id] ?? '', c.keyword)) duoc += hop.filter((k) => (b.vl?.[p.id]?.[c.id] ?? []).includes(k)).length;
    }
    return { duoc, tong };
}

/** Điểm xem trước của một đề viết lại câu (máy chủ làm tròn tỉ lệ ô được tính nhân điểm của phần). */
export function diemVietLai(b: BaiThi, p: PhanThi): number {
    const { duoc, tong } = oVietLai(b, p);
    return tong > 0 ? Math.round((p.diem * duoc) / tong) : 0;
}

/** Các phần (mã) còn chờ AI trả kết quả. */
export const dangChoAi = (b: BaiThi) => Object.entries(b.ai).filter(([, v]) => v === 'cho').map(([k]) => Number(k));

/** Điểm xem trước của một phần tự chấm (cùng công thức với máy chủ). */
export function diemXemTruoc(p: PhanThi, tc: TuChamTT | undefined): number {
    if (!tc) return 0;
    return diemTuCham(p.diem, tc.y.filter(Boolean).length, Math.max(1, tc.y.length), tc.nn);
}

/** Số ô tự chấm của một phần Viết tự do hay Nói: mỗi ý của đề một ô, đề không có ý nào thì một ô "đã làm bài". */
export const soOTuCham = (p: PhanThi) => (laTuDo(p) && 'y' in p ? Math.max(1, p.y.length) : 0);

/**
 * Lượt nộp cuối: phần Viết tự do, Nói mà AI chưa ghi điểm (có tự chấm thì kèm, không thì 0 điểm), đề viết lại câu (các câu đã
 * viết kèm ô tự kiểm đã đánh dấu), cùng các phần còn chờ gửi.
 */
export function thanNopCuoi(b: BaiThi, de: DeThi): PhanNop[] {
    const ra: PhanNop[] = [];
    for (const p of de.phan) {
        if (b.kq[p.id]) continue;
        if (p.skill === 'write' && p.kieu === 'rewrite') {
            const tl = b.tl[p.id] ?? {};
            const items = p.cau.filter((c) => coChu(tl[c.id])).map((c) => ({ id: c.id, answer: tl[c.id].trim().slice(0, 400), checks: (b.vl?.[p.id]?.[c.id] ?? []).filter((k) => c.checks.some((x) => x.id === k)) }));
            ra.push(items.length > 0 ? { part: p.id, items } : { part: p.id });
        } else if (laTuDo(p)) {
            if (b.ai[p.id] === 'xong') continue;
            const tc = b.tc[p.id];
            ra.push(tc && coBai(b, p) && tc.y.length === soOTuCham(p) ? { part: p.id, self: { done: tc.y, language: tc.nn } } : { part: p.id });
        } else {
            const than = thanPhanMay(b, p);
            if (than) ra.push(than);
        }
    }
    return ra;
}

/** Nhận kết quả một lượt nộp: ghi kết quả từng phần, bỏ chúng khỏi hàng chờ gửi. */
export function nhanKetQua(b: BaiThi, parts: Record<string, KetQuaPhanNop>): BaiThi {
    const ma = Object.keys(parts).map(Number);
    return { ...b, kq: { ...b.kq, ...parts }, choGui: b.choGui.filter((id) => !ma.includes(id)) };
}

/* ---------- Lưu tạm ở máy ---------- */

const khoaBai = (de: number) => `lb.thi.${de}`;
const khoaKq = (de: number) => `lb.thi.kq.${de}`;

function doc<T>(khoa: string): T | null {
    try {
        const s = window.localStorage.getItem(khoa);
        return s === null ? null : (JSON.parse(s) as T);
    } catch {
        return null;
    }
}

function ghi(khoa: string, v: unknown): void {
    try {
        window.localStorage.setItem(khoa, JSON.stringify(v));
    } catch {
        /* không lưu được thì vẫn làm được, chỉ mất khả năng làm tiếp sau khi tải lại */
    }
}

function xoa(khoa: string): void {
    try {
        window.localStorage.removeItem(khoa);
    } catch {
        /* như trên */
    }
}

const laBai = (b: BaiThi | null, de: number): b is BaiThi =>
    b !== null && typeof b === 'object' && b.v === 1 && b.de === de && typeof b.luot === 'number' && Array.isArray(b.nop) && Array.isArray(b.im) && typeof b.tl === 'object' && b.tl !== null;

// Bài đang làm nằm trong bộ nhớ (để máy không có localStorage vẫn làm được) và được chép ra localStorage sau mỗi thay đổi.
// Kết quả AI chấm về sau khi người học đã rời phòng thi vẫn ghi được vào đúng bài, vì mọi thay đổi đi qua suaBai.
const boNho = new Map<number, BaiThi>();
const nguoiNghe = new Set<(b: BaiThi) => void>();

/** Bài đang làm dở của đề này ở máy này; không có hay hỏng thì null. Lần đầu đọc từ localStorage (bài nghe đang phát về trạng thái chờ). */
export function layBai(de: number): BaiThi | null {
    const co = boNho.get(de);
    if (co) return co;
    const b = doc<BaiThi>(khoaBai(de));
    if (!laBai(b, de)) return null;
    const moi = moLai(b);
    boNho.set(de, moi);
    return moi;
}

export function datBai(b: BaiThi): BaiThi {
    boNho.set(b.de, b);
    ghi(khoaBai(b.de), b);
    nguoiNghe.forEach((f) => f(b));
    return b;
}

/** Sửa bài đang làm của đúng lượt này; bài đã đổi lượt hay đã xong thì thôi (null). */
export function suaBai(de: number, luot: number, sua: (b: BaiThi) => BaiThi): BaiThi | null {
    const cu = layBai(de);
    return cu && cu.luot === luot ? datBai(sua(cu)) : null;
}

export function boBai(de: number): void {
    boNho.delete(de);
    xoa(khoaBai(de));
    boBanGhi(de);
}

/** Theo dõi mọi thay đổi của bài đang làm (trình thi vẽ lại). Trả hàm thôi theo dõi. */
export function ngheBai(f: (b: BaiThi) => void): () => void {
    nguoiNghe.add(f);
    return () => void nguoiNghe.delete(f);
}

/* ---------- Bản ghi âm: chỉ ở trong bộ nhớ, tải lại trang là mất ---------- */

const banGhi = new Map<string, { blob: Blob; url: string }>();

export function giuBanGhi(de: number, phan: number, blob: Blob): string {
    const khoa = `${de}:${phan}`;
    const cu = banGhi.get(khoa);
    if (cu) URL.revokeObjectURL(cu.url);
    const url = URL.createObjectURL(blob);
    banGhi.set(khoa, { blob, url });
    return url;
}

export const layBanGhi = (de: number, phan: number) => banGhi.get(`${de}:${phan}`) ?? null;

function boBanGhi(de: number): void {
    for (const [khoa, v] of banGhi) {
        if (!khoa.startsWith(`${de}:`)) continue;
        URL.revokeObjectURL(v.url);
        banGhi.delete(khoa);
    }
}

/** Chỉ dùng trong test: quên hết bài và bản ghi đang giữ trong bộ nhớ. */
export function quenHetChoTest(): void {
    boNho.clear();
    banGhi.clear();
    nguoiNghe.clear();
    daVao.clear();
}

/** Kết quả gần nhất giữ ở máy để xem lại bài: lượt của máy chủ, kết quả từng phần, bài làm, tự chấm, chữ app nghe được. */
export type KetQuaLuu = { luot: LuotDe; kq: BaiThi['kq']; tl: BaiThi['tl']; tc: BaiThi['tc']; chu: BaiThi['chu']; boNghe: boolean };

export const luuKetQua = (de: number, b: BaiThi, luot: LuotDe) =>
    ghi(khoaKq(de), { luot, kq: b.kq, tl: b.tl, tc: b.tc, chu: b.chu, boNghe: b.boNghe } satisfies KetQuaLuu);

/** Kết quả gần nhất của đề này đang giữ ở máy (bất kể lượt nào); không có hay hỏng thì null. */
export function ketQuaGanNhat(de: number): KetQuaLuu | null {
    const k = doc<KetQuaLuu>(khoaKq(de));
    return k !== null && typeof k === 'object' && typeof k.luot?.id === 'number' && typeof k.kq === 'object' && k.kq !== null ? k : null;
}

/** Kết quả của đúng lượt này, nếu máy này còn giữ. */
export function docKetQua(de: number, luot: number): KetQuaLuu | null {
    const k = ketQuaGanNhat(de);
    return k !== null && k.luot.id === luot ? k : null;
}

/** Trình thi chỉ mở khi vừa bấm Bắt đầu hay Làm tiếp ở trang bìa: tải lại trang giữa chừng thì về bìa (cờ nằm trong bộ nhớ). */
const daVao = new Set<number>();
export const choVao = (de: number) => void daVao.add(de);
export const duocVao = (de: number) => daVao.has(de);
export const thoiVao = (de: number) => void daVao.delete(de);
