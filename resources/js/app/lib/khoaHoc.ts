// Đức–Anh đợt 3: khoá học theo chương (API /khoa-hoc, docs/viec-de-en-dot-3.md mục 3 B2).
import { api } from './api';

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
    meta: { done: Record<string, number>; next: HocTiep | null };
};

export type LoaiPhan = 'overview' | 'lesson' | 'pronunciation' | 'culture' | 'skills' | 'selftest';

type DauPhan = { code: string; kind: LoaiPhan; lesson_code: string | null; title_de: string; title_en: string | null };

export type ChuongChiTiet = {
    data: Omit<ChuongTomTat, 'routes' | 'blocks' | 'locked'> & {
        grammar: string[];
        prev: string | null;
        next: string | null;
        sections: (DauPhan & { blocks: { code: string; kind: string; title_de: string; title_en: string | null }[] })[];
    };
    meta: { done: string[] };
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
    meta: { done: string[] };
};

/** Số câu tối đa một lượt làm bài (BaiTap::N_TOI_DA). */
export const CAU_MOT_LUOT = 60;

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
