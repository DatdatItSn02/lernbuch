// Bài nói theo đề (G5 tuần 7): kiểu dữ liệu và lời gọi API /noi. Ghi âm chỉ gửi đi, không lưu ở đâu.
import type { LoiSua, MetaAi } from './ai';
import { api } from './api';
import type { KetQuaGhiDe, ThanDe } from './deLuyen';
import type { LoiTu } from './phatAm';
import { quenDaTai } from './useApi';
import { t } from '../i18n';

export type CheDoNoi = 'azure' | 'browser' | 'off';

export type DeNoiTomTat = {
    /** G4 tuần 2: thuộc gói Premium (chỉ có khi khoá). */
    locked?: true; id: number; title: string; level: string | null; max_seconds: number; kind?: 'short' | 'long'; seconds?: [number, number] | null; attempts: number; last: { overall: number } | null;
    /** 27/12: các gợi ý của đề. */
    points?: string[] };

export type LuotNoiTomTat = { id: number; attempt: number; created_at: number; overall: number };

export type CachTraLoi = { de: string; vi: string };

export type LuotNoi = {
    id: number;
    attempt: number;
    created_at: number;
    provider: 'azure' | 'browser';
    transcript: string;
    scores: { overall: number; pron: number | null; fluency: number | null; vocab: number; grammar: number };
    words: { word: string; score: number | null; error: LoiTu }[];
    vocab_comment: string;
    grammar_comment: string;
    content: string;
    errors: LoiSua[];
    corrected: string;
    versions: { simple: CachTraLoi; neutral: CachTraLoi; advanced: CachTraLoi };
    tips: string[];
    /** Đức–Anh đợt 6: lượt nói dài (chép lời, chấm theo bảng tiêu chí). */
    kind?: 'long';
    summary?: string;
    cut?: boolean;
    seconds?: number | null;
    word_count?: number;
    criteria?: { code: string; name: string; max: number; score: number; comment: string }[];
};

export type TieuChiNoi = { code: string; name: string; max: number; desc: string };

export type LuotNoiNgay = { limit: number; used: number; reset_at: number };

export type DeNoiChiTiet = {
    id: number;
    title: string;
    level: string | null;
    prompt: string;
    note: string | null;
    points: string[];
    max_seconds: number;
    submissions: LuotNoiTomTat[];
    latest: LuotNoi | null;
    quota: LuotNoiNgay;
    mode: CheDoNoi;
    kind?: 'short' | 'long';
    min_seconds?: number;
    long_seconds?: number;
    min_words?: number;
    sample?: string | null;
    criteria?: TieuChiNoi[];
    set?: { code: string; title: string } | null;
};

/** Đức–Anh đợt 6: bộ đề nói tự luyện. */
export type Khoi =
    | { k: 'text'; l: string; t: string }
    | { k: 'list'; l: string; i: string[] }
    | { k: 'qa'; l: string; i: { q: string; a: string }[] }
    | { k: 'dialogue'; l: string; title?: string; turns: { s: string; t: string }[] }
    | { k: 'group'; l: string; title: string; b: Khoi[] };

/** Chữ tiếng Đức của bài mẫu để đọc thành tiếng: lời nói, câu trả lời; bỏ tên người nói và khối ghi chú. */
export function chuBaiMau(ds: Khoi[]): string {
    return ds
        .filter((k) => !['feedback', 'length_note', 'note'].includes(k.l))
        .map((k) =>
            k.k === 'text'
                ? k.t
                : k.k === 'dialogue'
                  ? k.turns.map((x) => x.t).join('\n')
                  : k.k === 'group'
                    ? chuBaiMau(k.b)
                    : k.k === 'qa'
                      ? k.i.map((x) => `${x.q}\n${x.a}`).join('\n')
                      : '',
        )
        .filter(Boolean)
        .join('\n');
}

/** Chia bài mẫu thành câu: đọc từng câu một (đoạn dài bị giọng của một số trình duyệt cắt giữa chừng; mỗi câu một file giọng Lernbuch). */
export const tachCauMau = (chu: string) =>
    chu
        .split(/(?<=[.!?…])\s+|\n+/)
        .map((x) => x.trim())
        .filter(Boolean);

export type BoDeTomTat = {
    code: string;
    title: string;
    certificate: string;
    level: string | null;
    parts: number;
    done: number;
    locked?: true;
    /** Đức–Anh đợt 8: có khi đã tự chấm đủ mọi nhóm. */
    score?: { scaled: number; max: number };
};

export type PhanBoDe = { part: number; type: string; title: string; instructions: string; target_minutes: number | null; blocks: Khoi[]; sample: Khoi[]; done: boolean ; rating?: Record<string, number> | null; self_score?: number | null };

export type BoDeChiTiet = {
    code: string;
    title: string;
    certificate: string;
    level: string | null;
    time: { prep: number | null; exam: number | null; mode: string | null };
    parts: PhanBoDe[];
    tasks: { id: number; title: string; level: string | null }[];
    rubric?: BangThiNoi;
    self?: TongTuCham;
};

/** Đức–Anh đợt 8: bảng điểm thi nói để tự chấm; nhóm part null là nhóm "cả bài" (gửi part 0). */
export type TieuChiThi = { code: string; name: string; levels: { band: string; points: number }[] };
export type BangThiNoi = {
    code: string;
    guide: string | null;
    pass_rule: string | null;
    raw_max: number;
    scaled_max: number;
    groups: { part: number | null; criteria: TieuChiThi[] }[];
};
export type TongTuCham = {
    all: { rating: Record<string, number>; score: number } | null;
    raw: number;
    raw_max: number;
    scaled: number;
    scaled_max: number;
    rated: number;
    groups: number;
    complete: boolean;
};
export type KetQuaTuCham = { part: number; rating: Record<string, number>; score: number; self: TongTuCham };

/** "20–45 giây" hoặc "3–4 phút" (từ 60 giây trở lên tính phút). */
export function chuThoiLuong(min: number, max: number): string {
    return max < 60 ? t('baiNoi.giayKhoang', { a: min, b: max }) : t('baiNoi.phutKhoang', { a: Math.round(min / 60), b: Math.round(max / 60) });
}

export type KetQuaNoi = { data: LuotNoi; meta: MetaAi; quota: LuotNoiNgay; exam?: KetQuaGhiDe };

async function sauKhiGhi<T>(p: Promise<T>): Promise<T> {
    const kq = await p;
    quenDaTai();
    return kq;
}

export const apiNoi = {
    luot: (deId: number, luotId: number) => api.lay<{ data: LuotNoi }>(`/noi/${deId}/luot/${luotId}`),
    nop: (deId: number, audio: string, de: ThanDe = {}) => sauKhiGhi(api.gui<KetQuaNoi>(`/noi/${deId}/nop`, { audio, ...de })),
    nopDuPhong: (deId: number, heard: string, de: ThanDe = {}) => sauKhiGhi(api.gui<KetQuaNoi>(`/noi/${deId}/nop/du-phong`, { heard, ...de })),
    nopDai: (deId: number, transcript: string, seconds: number, de: ThanDe = {}) =>
        sauKhiGhi(api.gui<KetQuaNoi>(`/noi/${deId}/nop/dai`, { transcript, seconds, ...de })),
    danhDauPhan: (ma: string, so: number, done: boolean) => sauKhiGhi(api.sua<{ data: { done: boolean } }>(`/noi/bo-de/${ma}/phan/${so}/xong`, { done })),
    tuCham: (ma: string, part: number, ratings: Record<string, number>) =>
        sauKhiGhi(api.sua<{ data: KetQuaTuCham }>(`/noi/bo-de/${ma}/tu-cham`, { part, ratings })),
};

/** Từ cần luyện phát âm: điểm dưới 60 hoặc có lỗi; bỏ trùng (không phân biệt hoa thường), tối đa 12. */
export function tuCanLuyen(tu: LuotNoi['words']): LuotNoi['words'] {
    const thay = new Set<string>();
    const ra: LuotNoi['words'] = [];
    for (const t of tu) {
        const k = t.word.toLowerCase();
        if (thay.has(k) || !((t.score !== null && t.score < 60) || t.error !== 'none')) continue;
        thay.add(k);
        ra.push(t);
        if (ra.length === 12) break;
    }
    return ra;
}
