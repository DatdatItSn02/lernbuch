// Bài đọc (G5 tuần 5): kiểu dữ liệu và lời gọi API /doc. GET không bao giờ có đáp án; chấm ở máy chủ.
import type { Khoa } from '../i18n';
import { api } from './api';
import type { KetQuaGhiDe, ThanDe } from './deLuyen';
import { quenDaTai } from './useApi';

/** Nhãn ba đáp án của câu Đúng / Sai / Không có trong bài. */
export const NHAN_TFN: Record<string, Khoa> = { richtig: 'doc.tfnDung', falsch: 'doc.tfnSai', nicht: 'doc.tfnKhongCo' };

export type KieuBaiDoc = 'story' | 'news' | 'article';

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
    /** 27/12: mã nhập, để chọn ảnh của bài; vài câu đầu để đọc thử (rỗng khi bài bị khoá). */
    code?: string | null;
    teaser?: string;
};

export type NguonDoc = { name: string; license: string | null; attribution: string | null; url: string | null };

/** Loại câu hỏi khác chọn đáp án (việc từ, nghe, đọc B4); không có là chọn đáp án. */
export type LoaiCauHoi = 'tfn' | 'order' | 'gap' | 'match' | 'open';

/** options: chọn đáp án là các lựa chọn; tfn là richtig, falsch, nicht; order là các câu đã xáo; gap rỗng. */
export type CauHoiDoc = {
    id: number;
    /** vocab: câu trắc nghiệm từ của bài (Đức–Anh đợt 4). */
    kind: 'main' | 'detail' | 'vocab';
    question: string;
    /** match: các vế phải đã xáo; open: rỗng. */
    options: string[];
    type?: LoaiCauHoi;
    /** match: các vế trái theo thứ tự. */
    left?: string[];
    /** open: bài mẫu và tiêu chí tự kiểm. */
    sample?: { de: string; en: string | null };
    criteria?: string[];
    /** Tiếng của các lựa chọn (câu từ chọn nghĩa Anh: en); không có là de. */
    opt_lang?: string;
    /** Lựa chọn viết bằng tiếng Anh có bản dịch: chữ để hiện, cùng thứ tự với options; gửi chấm vẫn là chữ ở options. */
    options_text?: string[];
};

/** Câu trả lời gửi lên: chuỗi (chọn đáp án, tfn, gap) hoặc thứ tự các câu (order). */
export type TraLoiDoc = { question_id: number; choice: string } | { question_id: number; order: string[] } | { question_id: number; pairs: string[] };

export type KetQuaCauDoc = {
    question_id: number;
    correct: boolean;
    answer: string;
    evidence: string | null;
    type?: LoaiCauHoi;
    items?: string[];
    /** Đức–Anh đợt 4: lời giải thích (câu "nicht"), câu chứng minh từng mục (order, match), các cặp đúng (match). */
    note?: string;
    evidences?: (string | null)[];
    pairs?: [string, string][];
};

/** Chỗ tô trong bài: đoạn thứ p của paragraphs, các mảnh [đầu, cuối) theo ký tự trong đoạn, chữ trong bài. */
export type ChoTo = { p: number; at: [number, number][]; text: string };

/**
 * Một mục bảng từ của bài: focus là từ trọng tâm. Mục được tô trong bài có mark và head (chữ đầu thẻ nghĩa), base khi nguyên mẫu khác chữ trong bài,
 * card khi từ điển có đúng từ đó.
 */
export type MucTuDoc = { de: string; en: string; def?: string; focus?: boolean; mark?: ChoTo; head?: string; base?: string; card?: { id: number; starred: boolean } };
export type MucTo = MucTuDoc & { mark: ChoTo; head: string };

export const laMucTo = (m: MucTuDoc): m is MucTo => m.mark !== undefined && m.head !== undefined;

/** Chữ để đọc thành tiếng: "bleiben … stecken" → "bleiben stecken" (máy chủ xuất cùng chữ này cho giọng tạo sẵn, NoiDungDoc::baiDoc). */
export const boChamLung = (head: string) => head.replace(/\s*…\s*/g, ' ').trim();

export type BaiDocChiTiet = Omit<BaiDocTomTat, 'questions'> & {
    intro: string | null;
    paragraphs: string[];
    source: NguonDoc | null;
    source_url: string | null;
    questions: CauHoiDoc[];
    objective?: string;
    minutes?: number;
    glossary?: MucTuDoc[];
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
    // Đợt 18c: chấm một câu, không ghi gì
    kiemCau: async (id: number, tl: TraLoiDoc) => (await api.gui<{ data: KetQuaCauDoc }>(`/doc/${id}/kiem-cau`, tl)).data,
    // Đã đọc và điểm đổi dòng ở danh sách: quên bản đã tải để lần mở sau lấy bản mới
    daDoc: (id: number, read: boolean) => sauKhiGhi(api.sua<{ data: { read: boolean } }>(`/doc/${id}/da-doc`, { read })),
    traLoi: (id: number, answers: TraLoiDoc[], de: ThanDe = {}) =>
        sauKhiGhi(api.gui<{ data: KetQuaDoc }>(`/doc/${id}/tra-loi`, { answers, ...de })),
};
