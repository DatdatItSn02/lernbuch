// Lộ trình học (G5 tuần 9): kiểu dữ liệu và lời gọi API /lo-trinh.
import { api } from './api';
import { quenDaTai } from './useApi';

export type Nhanh = 'general' | 'daily' | 'work' | 'academic' | 'exam';

export const CAC_NHANH: Nhanh[] = ['general', 'daily', 'work', 'academic', 'exam'];

export type LoaiMuc = 'grammar' | 'topic' | 'read' | 'listen' | 'write' | 'speak' | 'exam';

export type KyNangLoTrinh = 'vocab' | 'grammar' | 'listen' | 'read' | 'write' | 'speak';

export type ModuleTomTat = {
    /** G4 tuần 2: thuộc gói Premium (chỉ có khi khoá). */
    locked?: true;
    id: number;
    code: string;
    title: string;
    title_lang: 'vi' | 'en';
    summary: string | null;
    items: number;
    done: number;
    percent: number;
};

export type BanDo = {
    track: Nhanh;
    chosen: boolean;
    tracks: { code: Nhanh; modules: number }[];
    summary: { modules: number; done: number; percent: number };
    next: { module_id: number; module_title: string; kind: LoaiMuc; title: string; de: boolean; to: string } | null;
    levels: { level: string; modules: ModuleTomTat[] }[];
    skills: { skill: KyNangLoTrinh; level: string; done: number; total: number }[];
};

export type MucModule = {
    /** G4 tuần 2: thuộc gói Premium (chỉ có khi khoá). */
    locked?: true;
    kind: LoaiMuc;
    id: number;
    title: string;
    de: boolean;
    to: string;
    done: boolean;
    progress: { x: number; n: number } | null;
};

export type ModuleChiTiet = Omit<ModuleTomTat, 'summary'> & {
    level: string;
    summary: string | null;
    tracks: Nhanh[];
    list: MucModule[];
};

export const apiLoTrinh = {
    doiNhanh: async (track: Nhanh) => {
        const kq = await api.sua<{ data: BanDo }>('/lo-trinh/nhanh', { track });
        quenDaTai();
        return kq;
    },
};
