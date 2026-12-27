// Bài viết theo đề (G5 tuần 6): kiểu dữ liệu, lời gọi API /viet, bản nháp trong máy.
import type { LoiSua, MetaAi } from './ai';
import { api } from './api';
import type { KetQuaGhiDe, ThanDe } from './deLuyen';
import { quenDaTai } from './useApi';
import { t } from '../i18n';

/** Đức–Anh đợt 5: kiểu đề. */
export type KieuDe = 'free' | 'form' | 'rewrite';

export type DeVietTomTat = {
    /** G4 tuần 2: thuộc gói Premium (chỉ có khi khoá). */
    locked?: true; id: number; title: string; level: string | null; min_words: number; max_words?: number | null; kind?: KieuDe; attempts: number; last: { score: number; max: number } | null;
    /** 27/12: những gì hiện trên tờ giấy của đề: các ý, nhãn các ô, hay câu đầu và từ cho sẵn. */
    preview?: string[] };

export type TieuChi = { code: string; name: string; max: number; desc: string };

export type LanNop = { id: number; attempt: number; created_at: number; words: number; score: number; max: number };

export type BaiNop = LanNop & {
    text: string;
    criteria: { code: string; name: string; max: number; score: number; comment: string; band?: string }[];
    errors: LoiSua[];
    corrected: string;
    summary: string;
    tips: string[];
    /** Đức–Anh đợt 5: luật 0 điểm đã áp; kết quả biểu mẫu; kết quả viết lại câu. */
    zero?: boolean;
    fields?: KetQuaO[];
    items?: KetQuaCauVietLai[];
};

export type KetQuaO = { id: string; label: string; value: string; correct: boolean; key: string };
export type KetQuaCauVietLai = { id: string; answer: string; keyword_ok: boolean; score: number; max: number; sample: string };
export type OBieuMau = { id: string; label: string };
export type CauVietLai = { id: string; sentence: string; keyword: string; sample: string; checks: { id: string; desc: string }[] };

export type LuotViet = { limit: number; used: number; reset_at: number };

export type DeVietChiTiet = {
    id: number;
    title: string;
    level: string | null;
    prompt: string;
    note: string | null;
    points: string[];
    min_words: number;
    max_words?: number | null;
    kind?: KieuDe;
    rubric?: { code: string; certificate: string; part: number | null; thresholds?: { label: string; min: number; max: number }[] };
    items?: (OBieuMau | CauVietLai)[];
    criteria: TieuChi[];
    max: number;
    sample: string | null;
    submissions: LanNop[];
    latest: BaiNop | null;
    quota: LuotViet;
};

export type KetQuaNop = { data: BaiNop; meta: MetaAi; quota: LuotViet; exam?: KetQuaGhiDe };

export const BAI_TOI_DA = 4000;

/** "Khoảng n từ" hay "a–b từ" khi đề có số từ tối đa. */
export const chuSoTu = (min: number, max?: number | null) => (max ? t('baiViet.soTuKhoang', { a: min, b: max }) : t('baiViet.soTu', { n: min }));

export const apiViet = {
    bai: (deId: number, baiId: number) => api.lay<{ data: BaiNop }>(`/viet/${deId}/bai/${baiId}`),
    // Bài nộp đổi dòng ở danh sách và chi tiết: quên bản đã tải
    nop: async (deId: number, text: string, de: ThanDe = {}) => {
        const kq = await api.gui<KetQuaNop>(`/viet/${deId}/nop`, { text, ...de });
        quenDaTai();
        return kq;
    },
    nopBieuMau: async (deId: number, fields: Record<string, string>, de: ThanDe = {}) => {
        const kq = await api.gui<KetQuaNop>(`/viet/${deId}/nop`, { fields, ...de });
        quenDaTai();
        return kq;
    },
    nopVietLai: async (deId: number, items: { id: string; answer: string; checks: string[] }[], de: ThanDe = {}) => {
        const kq = await api.gui<KetQuaNop>(`/viet/${deId}/nop`, { items, ...de });
        quenDaTai();
        return kq;
    },
};

/** Số từ như máy chủ đếm (BaiDoc::soTu): chữ, số, gạch nối, nháy trong từ. */
export function demTu(chu: string): number {
    return chu.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)?.length ?? 0;
}

// Bản nháp của từng đề trong máy (localStorage); đăng xuất thì donMay xoá hết
export const NHAP = 'viet-nhap:';

export function layNhap(id: number): string | null {
    try {
        return window.localStorage.getItem(NHAP + id);
    } catch {
        return null;
    }
}

export function luuNhap(id: number, chu: string): void {
    try {
        if (chu.trim() === '') window.localStorage.removeItem(NHAP + id);
        else window.localStorage.setItem(NHAP + id, chu);
    } catch {
        // chế độ riêng tư, đầy bộ nhớ: bỏ qua
    }
}

export function xoaNhap(id: number): void {
    luuNhap(id, '');
}

export function xoaHetNhap(): void {
    try {
        const khoa: string[] = [];
        for (let i = 0; i < window.localStorage.length; i++) {
            const k = window.localStorage.key(i);
            if (k?.startsWith(NHAP)) khoa.push(k);
        }
        khoa.forEach((k) => window.localStorage.removeItem(k));
    } catch {
        // không có gì để xoá
    }
}
