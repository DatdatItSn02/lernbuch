// Câu đọc theo (Đức–Anh đợt 6): kiểu dữ liệu của /noi/doc-theo. Chấm đi qua lib/phatAm (sentence_id).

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

/** Câu bắt đầu: câu chưa đạt đầu tiên, hết thì câu đầu. */
export const cauBatDau = (ds: CauDocTheo[]) =>
    Math.max(
        0,
        ds.findIndex((c) => !c.passed),
    );
