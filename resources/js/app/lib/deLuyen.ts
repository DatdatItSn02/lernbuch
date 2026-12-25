// Đề luyện (G5 tuần 8): kiểu dữ liệu, lời gọi API /de-luyen, tham số đề mang theo khi mở màn của một phần.
import { useSearchParams } from 'react-router';
import { api } from './api';
import { quenDaTai } from './useApi';
import type { KetQuaCauVietLai } from './viet';

export type KyNang = 'read' | 'listen' | 'write' | 'speak';

export type DeTomTat = {
    /** G4 tuần 2: thuộc gói Premium (chỉ có khi khoá). */
    locked?: true;
    id: number;
    title: string;
    level: string | null;
    minutes: number;
    parts: number;
    skills: KyNang[];
    attempts: number;
    /** Đức–Anh đợt 8: passed null khi đề theo chứng chỉ không có ngưỡng. */
    best: { percent: number; passed: boolean | null } | null;
    doing: boolean;
    certificate?: string;
    /** Đợt 21: đề thi thử tự soạn: họ đề ("Goethe-Format A2"), bộ, số đề; module khi đề chỉ có một mô-đun. */
    mock?: true;
    family?: string;
    series?: string;
    no?: number;
    module?: KyNang | null;
};

export type PhanDe = { id: number; skill: KyNang; title: string; points: number; content_id: number };

export type PhanLuot = PhanDe & { done: boolean; score: number | null; detail: Record<string, number> | null };

export type LuotDe = {
    id: number;
    set_id: number;
    no: number;
    status: 'doing' | 'done';
    started_at: number;
    deadline_at: number;
    finished_at: number | null;
    parts: PhanLuot[];
    skills: { skill: KyNang; score: number; max: number; percent: number }[];
    score: number | null;
    max: number | null;
    percent: number | null;
    passed: boolean | null;
    /** Đức–Anh đợt 8: điểm quy đổi của đề theo chứng chỉ. */
    scaled?: { score: number; max: number; pass_points: number | null };
    /** Đợt 21: ngưỡng riêng theo nhóm kỹ năng. */
    groups?: { skills: KyNang[]; percent: number; min: number; passed: boolean }[];
};

/** Mức tiếng Đức khi tự chấm: 2 trọn điểm, 1 là 70%, 0 là 40% điểm của các ý đã có. */
export type MucDuc = 0 | 1 | 2;

export type LuotDaLam = { id: number; no: number; finished_at: number; percent: number; passed: boolean | null };

export type DeChiTiet = {
    id: number;
    title: string;
    intro: string | null;
    level: string | null;
    minutes: number;
    pass_percent: number;
    max: number;
    parts: PhanDe[];
    attempts: LuotDaLam[];
    doing: LuotDe | null;
    quota: { limit: number; used: number } | null;
    certificate?: string | null;
    scoring?: { raw_max: number; scaled_max: number; pass_points: number | null };
    /** Đợt 26: các phần gom thành phần thi (minutes null: cả đề một đồng hồ), số lần nghe của từng phần Nghe theo mã phần. */
    format?: { modules: { skill: KyNang; minutes: number | null; parts: number[] }[]; plays: Record<string, number> };
};

/** Đợt 26, chế độ thi: một phần trong lượt nộp theo phần thi. */
export type PhanNop = {
    part: number;
    answers?: { question_id: number; choice: string }[];
    fields?: Record<string, string>;
    /** Viết lại câu: các câu đã viết kèm ô tự kiểm đã đánh dấu. */
    items?: { id: string; answer: string; checks: string[] }[];
    self?: { done: boolean[]; language: MucDuc };
};

/** Kết quả một phần sau lượt nộp: review là từng câu (Đọc, Nghe), từng ô (biểu mẫu), từng câu viết lại, null (tự chấm). */
export type KetQuaPhanNop = { recorded: boolean; score: number | null; points: number; review: KetQuaCauThi[] | KetQuaOThi[] | KetQuaCauVietLai[] | null };
export type KetQuaCauThi = { question_id: number; correct: boolean; answer: string; evidence: string | null; answered?: boolean };
export type KetQuaOThi = { id: string; label: string; value: string; correct: boolean; key: string };
export type KetQuaNopBai = { attempt: LuotDe; parts: Record<string, KetQuaPhanNop> };

/** Phần máy chủ trả thêm khi lượt nộp mang tham số của đề. */
export type KetQuaGhiDe = { recorded: boolean };

/** Thân thêm vào lượt nộp của một phần: rỗng khi không làm đề. */
export type ThanDe = { exam_attempt?: number; exam_part?: number };

export type ThamSoDe = { de: number; luot: number; phan: number };

async function sauKhiGhi<T>(p: Promise<T>): Promise<T> {
    const kq = await p;
    quenDaTai();
    return kq;
}

export const apiDe = {
    /** rieng (đợt 26): khách dùng chung mở lượt của riêng máy này, không nhận lượt đang làm dở của người xem thử khác. */
    batDau: (id: number, rieng = false) => sauKhiGhi(api.gui<{ data: LuotDe }>(`/de-luyen/${id}/bat-dau`, rieng ? { fresh: true } : {})),
    luot: (luot: number) => api.lay<{ data: LuotDe }>(`/de-luyen/luot/${luot}`),
    nop: (luot: number) => sauKhiGhi(api.gui<{ data: LuotDe }>(`/de-luyen/luot/${luot}/nop`, {})),
    /** Đợt 26: nộp các phần của một phần thi; final thì chốt lượt. */
    nopBai: (de: number, attempt: number, parts: PhanNop[], final: boolean) =>
        sauKhiGhi(api.gui<{ data: KetQuaNopBai }>(`/de-luyen/${de}/nop-bai`, { attempt, final, parts })),
    tuCham: (luot: number, phan: number, done: boolean[], language: MucDuc) =>
        sauKhiGhi(api.gui<{ data: { recorded: boolean; score: number | null; points: number } }>(`/de-luyen/luot/${luot}/phan/${phan}/tu-cham`, { done, language })),
};

/** Điểm tự chấm: k trong n ý đã có, nhân mức tiếng Đức. Cùng công thức số nguyên với LamDe::diemTuCham ở máy chủ. */
export function diemTuCham(points: number, k: number, n: number, muc: MucDuc): number {
    return Math.floor((2 * points * k * (4 + 3 * muc) + 10 * n) / (20 * n));
}

/** Phần nên làm kế: phần chưa nộp đầu tiên đứng sau phần này, không có thì phần chưa nộp đầu tiên của đề; hết thì null. */
export function phanTiep(parts: PhanLuot[], nay: number | null = null): PhanLuot | null {
    const i = parts.findIndex((p) => p.id === nay);
    const con = (p: PhanLuot) => !p.done && p.id !== nay;
    return parts.slice(i + 1).find(con) ?? parts.find(con) ?? null;
}

const SO = /^[1-9]\d{0,17}$/;

/** Đọc ba tham số de, luot, phan từ địa chỉ; thiếu hay sai một cái thì null. */
export function docThamSoDe(p: URLSearchParams): ThamSoDe | null {
    const [de, luot, phan] = ['de', 'luot', 'phan'].map((k) => p.get(k) ?? '');
    if (!SO.test(de) || !SO.test(luot) || !SO.test(phan)) return null;
    return { de: Number(de), luot: Number(luot), phan: Number(phan) };
}

export function useThamSoDe(): ThamSoDe | null {
    const [p] = useSearchParams();
    return docThamSoDe(p);
}

export function thanDe(d: ThamSoDe | null): ThanDe {
    return d ? { exam_attempt: d.luot, exam_part: d.phan } : {};
}

const DUONG: Record<KyNang, (id: number) => string> = {
    read: (id) => `/doc/${id}`,
    listen: (id) => `/nghe/${id}/cau-hoi`,
    write: (id) => `/viet/${id}`,
    speak: (id) => `/noi/${id}`,
};

/** Đường tới màn của một phần, kèm ba tham số của đề. */
export function duongPhan(de: number, luot: number, p: Pick<PhanDe, 'id' | 'skill' | 'content_id'>): string {
    return `${DUONG[p.skill](p.content_id)}?de=${de}&luot=${luot}&phan=${p.id}`;
}

/** Đường tới bài đã nộp của phần Viết, Nói (màn của đề viết, đề nói hiện các lần nộp). */
export function duongBaiNop(p: Pick<PhanDe, 'skill' | 'content_id'>): string | null {
    return p.skill === 'write' ? `/viet/${p.content_id}` : p.skill === 'speak' ? `/noi/${p.content_id}` : null;
}

/** Giây còn lại dạng mm:ss (giờ trên 60 phút vẫn ghi bằng phút). */
export function dongHo(giay: number): string {
    const g = Math.max(0, Math.floor(giay));
    return `${String(Math.floor(g / 60)).padStart(2, '0')}:${String(g % 60).padStart(2, '0')}`;
}
