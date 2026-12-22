// Câu đọc theo (Đức–Anh đợt 6): kiểu dữ liệu của /noi/doc-theo. Chấm đi qua lib/phatAm (sentence_id).

import { api } from './api';
import { quenDaTai } from './useApi';

export type NhomDocTheo = {
    key: string;
    level: string | null;
    topic: string;
    total: number;
    passed: number;
    locked?: true;
};

export type DanhSachDocTheo = {
    groups: NhomDocTheo[];
    total: number;
    passed: number;
};

export type CauDocTheo = {
    id: number;
    text: string;
    en: string;
    grammar: string | null;
    passed: boolean;
    best: number | null;
    audio_url: string | null;
};

export type ChiTietNhomDocTheo = {
    key: string;
    level: string | null;
    topic: string;
    sentences: CauDocTheo[];
};

/** Người học tự đánh dấu câu đã đạt (đợt 18e, khi máy không chấm được). */
export const tuDanhDau = async (id: number, passed: boolean) => {
    const r = await api.sua<{ data: { passed: boolean } }>(`/noi/doc-theo/cau/${id}/dat`, { passed });
    quenDaTai();
    return r.data.passed;
};

/** Câu bắt đầu: câu chưa đạt đầu tiên, hết thì câu đầu. */
export const cauBatDau = (ds: CauDocTheo[]) =>
    Math.max(
        0,
        ds.findIndex((c) => !c.passed),
    );
