// Chế độ thi (đề thi thử đợt 26): dựng tờ đề từ dữ liệu của các API sẵn có (đề, bài đọc, bài nghe, đề viết, đề nói). Hàm thuần.
import type { DeChiTiet, KyNang, PhanDe } from '../deLuyen';
import { giongTungCau, type Giong } from '../giongDoc';
import type { BaiDocChiTiet, CauHoiDoc } from '../doc';
import type { BaiNgheChiTiet, CauNghe } from '../nghe';
import type { CheDoNoi, DeNoiChiTiet } from '../noi';
import type { CauVietLai, DeVietChiTiet, OBieuMau } from '../viet';
import { LENH_VIET_LAI, lenhDoc, lenhNghe, type KieuLuaChon } from './cauLenh';

/** Một câu chọn đáp án trên tờ đề: so là số in trên đề, kyHieu là chữ trong ô (a, b, c; R, F; chữ cái của mã; 0). */
export type CauThi = { id: number; so: number; q: string; o: string[]; kyHieu: string[]; kieu: KieuLuaChon; coMa: boolean };

/** Một khối của bài đọc: dau là tên khối (dòng "## …"), muc là khối gồm các dòng "Nhãn: nội dung" (bảng, loạt quảng cáo ngắn). */
export type KhoiDoc = { dau: string | null; chu: string[]; muc: boolean };

/**
 * Một đoạn nghe: so lấy từ dòng người nói Ansage ("Nummer 3."), loi là các câu của đoạn theo thứ tự; nguoi là số thứ tự của
 * người nói trong cả Teil, dòng Ansage là người 0; giong là giọng Lernbuch của người đó (giongDoc.ts).
 */
export type CauThoai = { chu: string; nguoi: number; giong?: Giong };
export type DoanNghe = { so: number | null; ansage: CauThoai | null; loi: CauThoai[] };

type Chung = { id: number; contentId: number; diem: number; teil: string | null; ten: string; tieuDe: string };

export type PhanNghe = Chung & { skill: 'listen'; cau: CauThi[]; doan: DoanNghe[]; lan: number; lenh: string; kieu: BaiNgheChiTiet['kind']; audio: string | null; video: string | null };
export type PhanDoc = Chung & { skill: 'read'; cau: CauThi[]; khoi: KhoiDoc[]; lenh: string };
export type PhanBieuMau = Chung & { skill: 'write'; kieu: 'form'; de: string[]; o: OBieuMau[] };
export type PhanVietTuDo = Chung & { skill: 'write'; kieu: 'free'; de: string[]; y: string[]; soTu: number; mau: string | null };
/** Viết lại câu với từ bắt buộc (đề luyện Viết C2): máy chủ kiểm từ bắt buộc, người học tự đánh dấu các ô tự kiểm theo câu mẫu. */
export type PhanVietLai = Chung & { skill: 'write'; kieu: 'rewrite'; de: string[]; cau: CauVietLai[] };
export type PhanNoi = Chung & { skill: 'speak'; kieu: 'short' | 'long'; de: string[]; y: string[]; giay: number; giayMin: number | null; mau: string | null; mode: CheDoNoi };
export type PhanThi = PhanNghe | PhanDoc | PhanBieuMau | PhanVietTuDo | PhanVietLai | PhanNoi;
/** Phần làm bài tự do: AI chấm khi có AI, không thì tự chấm theo bài mẫu. */
export type PhanTuDo = PhanVietTuDo | PhanNoi;

/** Một phần thi (Hören, Lesen, Schreiben, Sprechen): phut null khi cả đề dùng một đồng hồ; phan là chỉ số trong DeThi.phan. */
export type MoDun = { skill: KyNang; phut: number | null; phan: number[] };

export type DeThi = {
    id: number;
    ten: string;
    intro: string | null;
    phut: number;
    moDun: MoDun[];
    phan: PhanThi[];
    thang: { max: number; dat: number | null } | null;
    datPhanTram: number;
    /** Mã các phần chế độ thi chưa trình bày được (dạng câu hỏi lạ, bài nghe không có lời thoại, kiểu đề viết lạ): có thì không cho bắt đầu. */
    khongLamDuoc: number[];
};

/** Nội dung của một phần, lấy từ GET doc/{id}, nghe/{id}, viet/{id}, noi/{id}. */
export type NoiDungPhan = BaiDocChiTiet | BaiNgheChiTiet | DeVietChiTiet | DeNoiChiTiet;

const DUNG_SAI: readonly (readonly [string, string, string])[] = [
    ['Richtig', 'Falsch', 'RF'],
    ['Ja', 'Nein', 'JN'],
];
const CHU_CAI = 'abcdefghijklmnopqrstuvwxyz';
const CO_MA = /^\S+ ([A-Z])$/;

/** Lựa chọn có mã sẵn ("Anzeige A" … "Anzeige J", kèm một lựa chọn lẻ): ô chỉ in chữ cái. */
const laCoMa = (o: string[]) => o.length > 4 && o.filter((x) => CO_MA.test(x)).length >= o.length - 1;

/**
 * Tên đề thành hai dòng: dòng lớn là tên ngắn của kỳ thi, dòng nhỏ là phần còn lại. Tách ở " · " đầu tiên; tên kỳ thi có tên phụ
 * sau dấu hai chấm ("Goethe-Zertifikat C2: Großes Deutsches Sprachdiplom") thì tên phụ xuống dòng nhỏ, để dòng lớn không dài bốn dòng
 * trên điện thoại.
 */
export function tachTenDe(tieuDe: string): { ten: string; phu: string } {
    const [dau, ...sau] = tieuDe.split(' · ');
    const hai = dau.indexOf(': ');
    const [ten, tenPhu] = hai > 0 ? [dau.slice(0, hai), dau.slice(hai + 2).trim()] : [dau, ''];
    return { ten, phu: [tenPhu, ...sau].filter(Boolean).join(' · ') };
}

/** Tên đề trên một dòng (nút về đề ở trang kết quả): bỏ tên phụ sau dấu hai chấm, giữ số đề. */
export function tenDeNgan(tieuDe: string): string {
    const [dau, ...sau] = tieuDe.split(' · ');
    return [tachTenDe(dau).ten, ...sau].join(' · ');
}

/** "Hören, Teil 1: Kurze Gespräche" → Teil 1 và tên; tên phần không theo lối này thì teil null. */
export function tachTenPhan(ten: string): { teil: string | null; ten: string } {
    const m = /^[^,:]{1,30},\s*((?:Teil|Aufgabe)\s*\d+)\s*(?::\s*(.*))?$/u.exec(ten.trim());
    return m ? { teil: m[1].replace(/\s+/g, ' '), ten: (m[2] ?? '').trim() } : { teil: null, ten: ten.trim() };
}

/** Một câu hỏi của API thành câu trên tờ đề. stt: số thứ tự dùng khi câu không tự mang số ("12. …"). */
export function taoCau(c: CauHoiDoc, stt: number): CauThi {
    const m = /^(\d{1,3})\.\s+(.*)$/su.exec(c.question.trim());
    const cap = DUNG_SAI.find(([a, b]) => c.options.length === 2 && c.options.includes(a) && c.options.includes(b));
    const coMa = !cap && laCoMa(c.options);
    // "anderer Stock", "Keine Anzeige passt." luôn đứng cuối như trên đề giấy
    const le = (x: string) => (/^(andere[rs]?|keine[rs]?)\b/i.test(x) ? 1 : 0);
    const o = cap ? [cap[0], cap[1]] : [...c.options].sort((a, b) => le(a) - le(b));
    const kyHieu = o.map((x, k) => (cap ? cap[2][k] : coMa ? (CO_MA.exec(x)?.[1] ?? '0') : (CHU_CAI[k] ?? '?')));
    return { id: c.id, so: m ? Number(m[1]) : stt, q: m ? m[2] : c.question.trim(), o, kyHieu, kieu: cap ? 'rf' : coMa ? 'ma' : 'abc', coMa };
}

/** Kiểu lựa chọn chung của một Teil (để chọn câu lệnh): mọi câu cùng kiểu thì là kiểu đó, lẫn lộn thì abc với số lựa chọn 0. */
function kieuTeil(cau: CauThi[]): { kieu: KieuLuaChon; so: number } {
    const kieu = cau[0]?.kieu ?? 'abc';
    const so = cau[0]?.o.length ?? 0;
    return cau.every((c) => c.kieu === kieu && c.o.length === so) ? { kieu, so } : { kieu: 'abc', so: 0 };
}

const NHAN = /^.{1,40}?: \S/su;

/** Các đoạn của bài đọc thành khối: dòng "## Tên" mở một khối mới. */
export function tachKhoi(doan: string[]): KhoiDoc[] {
    const ra: KhoiDoc[] = [];
    for (const d of doan) {
        const dau = /^##\s+(.+)$/su.exec(d);
        if (dau) ra.push({ dau: dau[1].trim(), chu: [], muc: false });
        else if (ra.length === 0) ra.push({ dau: null, chu: [d], muc: false });
        else ra[ra.length - 1].chu.push(d);
    }
    return ra
        .filter((k) => k.dau !== null || k.chu.length > 0)
        .map((k) => {
            const coNhan = k.chu.filter((c) => NHAN.test(c)).length;
            return { ...k, muc: coNhan >= 2 && k.chu.length - coNhan <= 1 };
        });
}

/** Lời thoại thành các đoạn nghe: mỗi dòng người nói Ansage mở một đoạn; không có dòng Ansage nào thì cả bài là một đoạn. */
export function tachDoan(cau: Pick<CauNghe, 'text' | 'speaker'>[]): DoanNghe[] {
    const ra: DoanNghe[] = [];
    const thuTu = new Map<string, number>([['Ansage', 0]]);
    const giong = giongTungCau(cau);
    for (const [k, c] of cau.entries()) {
        const ten = c.speaker ?? '';
        if (!thuTu.has(ten)) thuTu.set(ten, thuTu.size);
        const dong: CauThoai = { chu: c.text, nguoi: thuTu.get(ten) ?? 0, giong: giong[k] };
        if (ten === 'Ansage') {
            const so = /(\d{1,3})/.exec(c.text);
            ra.push({ so: so ? Number(so[1]) : null, ansage: dong, loi: [] });
        } else if (ra.length === 0) ra.push({ so: null, ansage: null, loi: [dong] });
        else ra[ra.length - 1].loi.push(dong);
    }
    return ra.filter((d) => d.loi.length > 0);
}

/** Câu đang nghe của đoạn thứ i: số đoạn bằng số câu thì một câu, số câu chia hết cho số đoạn thì một nhóm câu; không thì rỗng. */
export function cauCuaDoan(p: Pick<PhanNghe, 'doan' | 'cau'>, i: number): number[] {
    const n = p.doan.length;
    if (n < 2 || p.cau.length % n !== 0) return [];
    const moi = p.cau.length / n;
    return p.cau.slice(i * moi, (i + 1) * moi).map((c) => c.id);
}

const doanDe = (chu: string) =>
    chu
        .split(/\n\s*\n/)
        .map((x) => x.trim())
        .filter(Boolean);

/** Câu lệnh của đề viết lại câu: đề gốc chép lại từng câu thành dòng đánh số ("1. … (lassen)"); các dòng đó đã thành từng câu trên tờ đề nên bỏ đi. */
export function lenhVietLai(prompt: string, cau: Pick<CauVietLai, 'sentence'>[]): string[] {
    const con = prompt
        .split('\n')
        .filter((dong) => !(/^\s*\d{1,2}[.)]\s/.test(dong) && cau.some((c) => c.sentence.trim() !== '' && dong.includes(c.sentence.trim()))))
        .join('\n');
    const ra = doanDe(con);
    return ra.length > 0 ? ra : [LENH_VIET_LAI];
}

/** Các dạng câu hỏi chế độ thi trình bày được: chọn đáp án (kể cả đúng sai). Câu mở (open) máy chủ không chấm nên bỏ qua được. */
const laCauChon = (c: CauHoiDoc) => c.type === undefined || c.type === 'tfn';
const laCauLa = (c: CauHoiDoc) => !laCauChon(c) && c.type !== 'open';

/** Phần này chế độ thi có trình bày được không (xem DeThi.khongLamDuoc). */
export function lamDuoc(p: Pick<PhanDe, 'skill'>, nd: NoiDungPhan): boolean {
    if (p.skill === 'read') {
        const cau = (nd as BaiDocChiTiet).questions;
        return cau.some(laCauChon) && !cau.some(laCauLa);
    }
    if (p.skill === 'listen') {
        const b = nd as BaiNgheChiTiet;
        const cau = b.questions ?? [];
        return cau.some(laCauChon) && !cau.some(laCauLa) && tachDoan(b.segments).length > 0;
    }
    if (p.skill === 'write') {
        const b = nd as DeVietChiTiet;
        return b.kind === 'free' || ((b.kind === 'form' || b.kind === 'rewrite') && (b.items ?? []).length > 0);
    }
    return true;
}

function taoPhan(p: PhanDe, nd: NoiDungPhan, sttDau: number, lan: number): PhanThi {
    const { teil, ten } = tachTenPhan(p.title);
    const chung: Chung = { id: p.id, contentId: p.content_id, diem: p.points, teil, ten, tieuDe: p.title };
    if (p.skill === 'read') {
        const b = nd as BaiDocChiTiet;
        // Chế độ thi chỉ có câu chọn đáp án (kể cả đúng sai); dạng khác bỏ qua ở đây, máy chủ vẫn tính là câu bỏ trống
        const cau = b.questions.filter(laCauChon).map((c, k) => taoCau(c, sttDau + k));
        const kt = kieuTeil(cau);
        return { ...chung, skill: 'read', cau, khoi: tachKhoi(b.paragraphs), lenh: lenhDoc(kt.kieu, kt.so) };
    }
    if (p.skill === 'listen') {
        const b = nd as BaiNgheChiTiet;
        const cau = (b.questions ?? []).filter(laCauChon).map((c, k) => taoCau(c, sttDau + k));
        const kt = kieuTeil(cau);
        return { ...chung, skill: 'listen', cau, doan: tachDoan(b.segments), lan, lenh: lenhNghe(kt.kieu, kt.so, lan), kieu: b.kind, audio: b.audio_url, video: b.video_id };
    }
    if (p.skill === 'write') {
        const b = nd as DeVietChiTiet;
        if (b.kind === 'form') return { ...chung, skill: 'write', kieu: 'form', de: doanDe(b.prompt), o: ((b.items ?? []) as OBieuMau[]).map((o) => ({ id: String(o.id), label: o.label })) };
        if (b.kind === 'rewrite') {
            const cau = ((b.items ?? []) as CauVietLai[]).map((c) => ({ id: String(c.id), sentence: c.sentence, keyword: c.keyword, sample: c.sample, checks: (c.checks ?? []).map((k) => ({ id: String(k.id), desc: k.desc })) }));
            return { ...chung, skill: 'write', kieu: 'rewrite', de: lenhVietLai(b.prompt, cau), cau };
        }
        return { ...chung, skill: 'write', kieu: 'free', de: doanDe(b.prompt), y: b.points, soTu: b.min_words, mau: b.sample };
    }
    const b = nd as DeNoiChiTiet;
    const dai = b.kind === 'long';
    return {
        ...chung,
        skill: 'speak',
        kieu: dai ? 'long' : 'short',
        de: doanDe(b.prompt),
        y: b.points,
        giay: dai ? (b.long_seconds ?? b.max_seconds) : b.max_seconds,
        giayMin: dai ? (b.min_seconds ?? null) : null,
        mau: b.sample ?? null,
        mode: b.mode,
    };
}

/** Dựng tờ đề. noiDung: theo mã phần; phần nào thiếu nội dung thì ném lỗi (trang bìa chỉ cho bắt đầu khi đã tải đủ). */
export function taoDeThi(de: DeChiTiet, noiDung: ReadonlyMap<number, NoiDungPhan>): DeThi {
    const theoMa = new Map(de.parts.map((p, k) => [p.id, k] as const));
    const moDunGoc = de.format?.modules ?? gomMoDun(de.parts);
    const phan: PhanThi[] = [];
    const khongLamDuoc: number[] = [];
    // Số câu chạy tiếp trong một phần thi khi câu không tự mang số
    const stt = new Map<number, number>();
    for (const m of moDunGoc) {
        let ke = 1;
        for (const id of m.parts) {
            stt.set(id, ke);
            const nd = noiDung.get(id);
            ke += nd && 'questions' in nd ? (nd.questions ?? []).filter(laCauChon).length : 0;
        }
    }
    for (const p of de.parts) {
        const nd = noiDung.get(p.id);
        if (!nd) throw new Error(`thieu noi dung phan ${p.id}`);
        if (!lamDuoc(p, nd)) khongLamDuoc.push(p.id);
        phan.push(taoPhan(p, nd, stt.get(p.id) ?? 1, de.format?.plays?.[String(p.id)] ?? 2));
    }
    return {
        id: de.id,
        ten: de.title,
        intro: de.intro,
        phut: de.minutes,
        moDun: moDunGoc.map((m) => ({ skill: m.skill, phut: m.minutes, phan: m.parts.map((id) => theoMa.get(id)).filter((k): k is number => k !== undefined) })).filter((m) => m.phan.length > 0),
        phan,
        thang: de.scoring ? { max: de.scoring.scaled_max, dat: de.scoring.pass_points } : null,
        datPhanTram: de.pass_percent,
        khongLamDuoc,
    };
}

/** Máy chủ bản cũ chưa trả format: tự gom các phần liền nhau cùng kỹ năng, cả đề một đồng hồ. */
function gomMoDun(parts: PhanDe[]): { skill: KyNang; minutes: number | null; parts: number[] }[] {
    const ra: { skill: KyNang; minutes: number | null; parts: number[] }[] = [];
    for (const p of parts) {
        const cuoi = ra[ra.length - 1];
        if (cuoi && cuoi.skill === p.skill) cuoi.parts.push(p.id);
        else ra.push({ skill: p.skill, minutes: null, parts: [p.id] });
    }
    return ra;
}

/** Đường API lấy nội dung của một phần. */
export const duongNoiDung = (p: Pick<PhanDe, 'skill' | 'content_id'>) => `/${{ read: 'doc', listen: 'nghe', write: 'viet', speak: 'noi' }[p.skill]}/${p.content_id}`;

/** Số phút của một phần thi để vẽ dải thời gian: không có đồng hồ riêng thì chia đều số phút của đề. */
export const phutVe = (de: DeThi, m: MoDun) => m.phut ?? Math.max(1, Math.round(de.phut / de.moDun.length));

/** Đề có những phần làm bài tự do nào: cả viết lẫn nói (ca), chỉ viết, chỉ nói; không có thì null. Để chọn câu nói về việc chấm. */
export type LoaiTuDo = 'ca' | 'write' | 'speak';
export function loaiTuDo(kyNang: Iterable<KyNang>): LoaiTuDo | null {
    const co = new Set(kyNang);
    return co.has('write') && co.has('speak') ? 'ca' : co.has('write') ? 'write' : co.has('speak') ? 'speak' : null;
}

/** Kỹ năng của các phần làm bài tự do trên tờ đề (viết tự do, nói). */
export const kyNangTuDo = (de: DeThi): KyNang[] => de.phan.filter((p) => p.skill === 'speak' || (p.skill === 'write' && p.kieu === 'free')).map((p) => p.skill);

/** Phần này có được AI chấm không (Viết tự do, Nói). aiSan: tài khoản dùng được AI; coMay: máy ghi âm được. */
export function aiCham(p: PhanThi, aiSan: boolean, coMay: boolean): boolean {
    if (!aiSan) return false;
    if (p.skill === 'write') return p.kieu === 'free';
    return p.skill === 'speak' && p.mode === 'azure' && coMay;
}
