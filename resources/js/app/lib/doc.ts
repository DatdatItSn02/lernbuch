// Bài đọc (G5 tuần 5): kiểu dữ liệu và lời gọi API /doc. GET không bao giờ có đáp án; chấm ở máy chủ.
import { api } from './api';
import type { KetQuaGhiDe, ThanDe } from './deLuyen';
import { quenDaTai } from './useApi';

export type KieuBaiDoc = 'story' | 'news';

export type DiemDoc = { correct: number; total: number };

/** Một bài trong danh sách. questions: số câu hỏi đã xuất bản. */
export type BaiDocTomTat = {
    /** G4 tuần 2: thuộc gói Premium (chỉ có khi khoá). */
    locked?: true;
    id: number;
    title: string;
    kind: KieuBaiDoc;
    level: string | null;
    words: number;
    questions: number;
    read: boolean;
    quiz: DiemDoc | null;
};

export type NguonDoc = { name: string; license: string | null; attribution: string | null; url: string | null };

/** Loại câu hỏi khác chọn đáp án (việc từ, nghe, đọc B4); không có là chọn đáp án. */
export type LoaiCauHoi = 'tfn' | 'order' | 'gap';

/** options: chọn đáp án là các lựa chọn; tfn là richtig, falsch, nicht; order là các câu đã xáo; gap rỗng. */
export type CauHoiDoc = { id: number; kind: 'main' | 'detail'; question: string; options: string[]; type?: LoaiCauHoi };

/** Câu trả lời gửi lên: chuỗi (chọn đáp án, tfn, gap) hoặc thứ tự các câu (order). */
export type TraLoiDoc = { question_id: number; choice: string } | { question_id: number; order: string[] };

export type KetQuaCauDoc = { question_id: number; correct: boolean; answer: string; evidence: string | null; type?: LoaiCauHoi; items?: string[] };

export type BaiDocChiTiet = Omit<BaiDocTomTat, 'questions'> & {
    intro: string | null;
    paragraphs: string[];
    source: NguonDoc | null;
    source_url: string | null;
    questions: CauHoiDoc[];
};

export type KetQuaDoc = {
    correct: number;
    total: number;
    saved: boolean;
    results: KetQuaCauDoc[];
    exam?: KetQuaGhiDe;
};

async function sauKhiGhi<T>(p: Promise<T>): Promise<T> {
    const kq = await p;
    quenDaTai();
    return kq;
}

export const apiDoc = {
    // Đã đọc và điểm đổi dòng ở danh sách: quên bản đã tải để lần mở sau lấy bản mới
    daDoc: (id: number, read: boolean) => sauKhiGhi(api.sua<{ data: { read: boolean } }>(`/doc/${id}/da-doc`, { read })),
    traLoi: (id: number, answers: TraLoiDoc[], de: ThanDe = {}) =>
        sauKhiGhi(api.gui<{ data: KetQuaDoc }>(`/doc/${id}/tra-loi`, { answers, ...de })),
};
