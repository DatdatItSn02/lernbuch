// Đức–Anh đợt 3: khoá học theo chương (API /khoa-hoc, docs/viec-de-en-dot-3.md mục 3 B2).
import { api } from './api';
import type { CauBaiTap } from './baiTap';
import type { TheHoc } from './hoc';

export type ChuongTomTat = {
    code: string;
    level: number;
    sublevel: string | null;
    title_de: string;
    title_en: string | null;
    title_vi: string | null;
    hours: number | null;
    theme: string | null;
    routes: string[];
    blocks: number;
    locked?: boolean;
};

export type HocTiep = { chapter: string; section: string; title_de: string; title_en: string | null };

export type DanhSachKhoaHoc = {
    data: { chapters: ChuongTomTat[]; routes: { id: string; theme: string }[] };
    /** Lộ trình học đợt 1: level = trình độ đã chọn (1–6), levels = các cấp có chương. */
    meta: { done: Record<string, number>; next: HocTiep | null; level: number | null; levels: number[] };
};

export type LoaiPhan = 'overview' | 'lesson' | 'pronunciation' | 'culture' | 'skills' | 'selftest';

type DauPhan = { code: string; kind: LoaiPhan; lesson_code: string | null; title_de: string; title_en: string | null };

/** Lộ trình học đợt 3: kết quả một bộ của khối (lần trả lời gần nhất của từng câu); need, passed chỉ có ở bài tự kiểm. */
export type KetQuaBo = { slug: string; items: number; scored: number; answered: number; correct: number; wrong: number; need?: number; passed?: boolean };

/** Lộ trình học đợt 3b: thẻ từ vựng của bài (GET khoa-hoc/{ma}/{phan}/the), như thẻ của phiên học. */
export type TheCuaBai = { data: { cards: TheHoc[] } };

export type ChuongChiTiet = {
    data: Omit<ChuongTomTat, 'routes' | 'blocks' | 'locked'> & {
        grammar: string[];
        prev: string | null;
        next: string | null;
        sections: (DauPhan & { blocks: { code: string; kind: string; title_de: string; title_en: string | null }[] })[];
    };
    /** Lộ trình học đợt 1c: vị trí trong chặng (cấp) và giai đoạn (nửa cấp), chương kế. */
    meta: {
        done: string[];
        position: { index: number; total: number; stage: number; stages: number };
        after: { code: string; title_de: string } | null;
        sets?: Record<string, KetQuaBo>;
    };
};

export type KhoiKhoaHoc = {
    code: string;
    kind: string;
    title_de: string;
    title_en: string | null;
    body: string | null;
    hidden?: boolean;
    lesson?: { slug: string; title: string };
    set?: { slug: string; items: number };
    topic?: { slug: string; name: string };
    /** Đức–Anh đợt 7a: bài nghe đã có âm thanh của khối hội thoại, lời thoại. */
    clip?: { id: number; audio_url: string | null; tts?: true; lines?: { speaker: string | null; text: string }[] };
};

type PhanLienKe = { section: string; title_de: string } | null;

export type PhanChiTiet = {
    data: DauPhan & {
        chapter: { code: string; level: number; title_de: string; title_en: string | null };
        intro: string | null;
        blocks: KhoiKhoaHoc[];
        prev: PhanLienKe;
        next: PhanLienKe;
    };
    meta: { done: string[]; sets?: Record<string, KetQuaBo> };
};

/** Số câu tối đa một lượt làm bài (BaiTap::N_TOI_DA). */
export const CAU_MOT_LUOT = 60;

/** Số của chương trong mã: K01 → 1, K12 → 12. */
export const soChuong = (ma: string): number => Number(/\d+/.exec(ma)?.[0] ?? 0);

/** Phần cuối của mã: K01.S01 → S01. */
export const maCuoi = (code: string) => code.split('.').pop() ?? code;

/** Đánh dấu (hay bỏ) một khối; không nêu khối là "xong phần này". Trả mọi khối đã xong của chương. */
export const danhDauKhoi = (chuong: string, phan: string, done: boolean, block?: string) =>
    api.sua<{ data: { done: string[] } }>(`/khoa-hoc/${chuong}/${phan}/xong`, block ? { done, block } : { done });

/** Link làm một bộ theo thứ tự, quay về trang $ve; tu > 0 thì bỏ qua bấy nhiêu câu đầu. */
export function duongLamBo(slug: string, items: number, ve: string, tu = 0): string {
    const n = Math.max(1, Math.min(CAU_MOT_LUOT, items - tu));
    return `/bai-tap/lam?bo=${encodeURIComponent(slug)}&thu-tu=1&n=${n}${tu > 0 ? `&tu=${tu}` : ''}&ve=${encodeURIComponent(ve)}`;
}

/** Tiêu đề phụ: tiếng Việt khi giao diện tiếng Việt và có, không thì tiếng Anh. */
export const tenPhu = (c: { title_en: string | null; title_vi?: string | null }, ngon: string) => (ngon === 'vi' && c.title_vi ? c.title_vi : c.title_en);

// Lộ trình học đợt 1 (docs/viec-lo-trinh-hoc-dot-1.md mục 4.1)

/** Chọn trình độ cho lộ trình; trả trình độ đã lưu (khách: null) và "Học tiếp" mới. */
export const datTrinhDo = (level: number) => api.sua<{ data: { level: number | null; next: HocTiep | null } }>('/khoa-hoc/trinh-do', { level });

export type TrangThaiChuong = 'xong' | 'dang' | 'chua';

/** Xong khi mọi khối xong; đang học khi xong một phần hoặc là chương của "Học tiếp"; còn lại chưa học. */
export function trangThaiChuong(c: Pick<ChuongTomTat, 'code' | 'blocks'>, done: number, next: HocTiep | null): TrangThaiChuong {
    if (c.blocks > 0 && done >= c.blocks) return 'xong';
    if (done > 0 || next?.chapter === c.code) return 'dang';
    return 'chua';
}

/** Cấp mở sẵn trên bản đồ: cấp của chương "Học tiếp", không có thì trình độ đã chọn, không có thì cấp nhỏ nhất. */
export function capMacDinh(meta: DanhSachKhoaHoc['meta'], chapters: Pick<ChuongTomTat, 'code' | 'level'>[]): number | null {
    const cuaNext = meta.next ? chapters.find((c) => c.code === meta.next?.chapter)?.level : undefined;
    if (cuaNext !== undefined) return cuaNext;
    if (meta.level !== null && meta.levels.includes(meta.level)) return meta.level;
    return meta.levels.length > 0 ? Math.min(...meta.levels) : null;
}

/** Phần đầu tiên còn khối chưa xong (mã đầy đủ); mọi phần xong hoặc không có khối: null. */
export function phanDangHoc(sections: { code: string; blocks: { code: string }[] }[], done: Set<string>): string | null {
    return sections.find((p) => p.blocks.some((k) => !done.has(k.code)))?.code ?? null;
}

// Lộ trình học đợt 1c (docs/viec-lo-trinh-hoc-dot-1c.md mục 3.1)

export type GiaiDoan = { ten: string | null; ds: ChuongTomTat[]; gio: number };

/** Gom các chương của một cấp theo nửa cấp (sublevel), giữ thứ tự; sublevel null gom chung một giai đoạn. */
export function chiaGiaiDoan(chapters: ChuongTomTat[]): GiaiDoan[] {
    const ra: GiaiDoan[] = [];
    for (const c of chapters) {
        let g = ra.find((x) => x.ten === c.sublevel);
        if (!g) {
            g = { ten: c.sublevel, ds: [], gio: 0 };
            ra.push(g);
        }
        g.ds.push(c);
        g.gio += c.hours ?? 0;
    }
    return ra;
}

/** Trạng thái từng phần: phần đang học là phần đầu còn khối chưa xong; phần không khối xong khi chương đã bắt đầu và nó đứng trước phần đó. */
export function trangThaiPhan(sections: { code: string; blocks: { code: string }[] }[], done: Set<string>): Record<string, TrangThaiChuong> {
    const dang = phanDangHoc(sections, done);
    const viTriDang = dang === null ? sections.length : sections.findIndex((p) => p.code === dang);
    const ra: Record<string, TrangThaiChuong> = {};
    sections.forEach((p, i) => {
        if (p.code === dang) ra[p.code] = 'dang';
        else if (p.blocks.length > 0) ra[p.code] = p.blocks.every((k) => done.has(k.code)) ? 'xong' : 'chua';
        else ra[p.code] = done.size > 0 && i < viTriDang ? 'xong' : 'chua';
    });
    return ra;
}

/** Bốn giai đoạn của một chương: khởi động, học bài mới, luyện thêm, về đích. */
export const NHOM_PHAN: Record<LoaiPhan, 1 | 2 | 3 | 4> = { overview: 1, lesson: 2, pronunciation: 3, culture: 3, skills: 3, selftest: 4 };
export const nhomPhan = (kind: string): 1 | 2 | 3 | 4 => NHOM_PHAN[kind as LoaiPhan] ?? 3;

export type Buoc = { kind: string; tt: TrangThaiChuong };

/** Gộp các khối liền nhau cùng loại thành một bước; bước đang học là bước đầu tiên chưa xong. */
export function gomBuoc(blocks: { code: string; kind: string }[], done: Set<string>): Buoc[] {
    const nhom: { kind: string; xong: boolean }[] = [];
    for (const k of blocks) {
        const cuoi = nhom[nhom.length - 1];
        if (cuoi && cuoi.kind === k.kind) cuoi.xong = cuoi.xong && done.has(k.code);
        else nhom.push({ kind: k.kind, xong: done.has(k.code) });
    }
    const dau = nhom.findIndex((b) => !b.xong);
    return nhom.map((b, i) => ({ kind: b.kind, tt: b.xong ? 'xong' : i === dau ? 'dang' : 'chua' }));
}

/** Lộ trình học đợt 4: câu của một cấp cho bài kiểm tra xếp trình độ (GET khoa-hoc/xep-trinh-do?cap=). */
export type CauXepTrinhDo = { data: { level: number; questions: CauBaiTap[] }; meta: { need: number; levels: number[]; locked: number[] } };
