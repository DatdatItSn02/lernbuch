// Bài viết theo đề (G5 tuần 6): kiểu dữ liệu, lời gọi API /viet, bản nháp trong máy.
import type { LoiSua, MetaAi } from './ai';
import { api } from './api';
import type { KetQuaGhiDe, ThanDe } from './deLuyen';
import { quenDaTai } from './useApi';

export type DeVietTomTat = {
    /** G4 tuần 2: thuộc gói Premium (chỉ có khi khoá). */
    locked?: true; id: number; title: string; level: string | null; min_words: number; attempts: number; last: { score: number; max: number } | null };

export type TieuChi = { code: string; name: string; max: number; desc: string };

export type LanNop = { id: number; attempt: number; created_at: number; words: number; score: number; max: number };

export type BaiNop = LanNop & {
    text: string;
    criteria: { code: string; name: string; max: number; score: number; comment: string }[];
    errors: LoiSua[];
    corrected: string;
    summary: string;
    tips: string[];
};

export type LuotViet = { limit: number; used: number; reset_at: number };

export type DeVietChiTiet = {
    id: number;
    title: string;
    level: string | null;
    prompt: string;
    note: string | null;
    points: string[];
    min_words: number;
    criteria: TieuChi[];
    max: number;
    sample: string | null;
    submissions: LanNop[];
    latest: BaiNop | null;
    quota: LuotViet;
};

export type KetQuaNop = { data: BaiNop; meta: MetaAi; quota: LuotViet; exam?: KetQuaGhiDe };

export const BAI_TOI_DA = 2500;

export const apiViet = {
    bai: (deId: number, baiId: number) => api.lay<{ data: BaiNop }>(`/viet/${deId}/bai/${baiId}`),
    // Bài nộp đổi dòng ở danh sách và chi tiết: quên bản đã tải
    nop: async (deId: number, text: string, de: ThanDe = {}) => {
        const kq = await api.gui<KetQuaNop>(`/viet/${deId}/nop`, { text, ...de });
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
