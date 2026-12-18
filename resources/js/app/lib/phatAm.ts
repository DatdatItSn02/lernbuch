// Gọi API chấm phát âm: Azure ở máy chủ (gửi WAV base64) hoặc bản dự phòng (gửi chữ trình duyệt nghe được).
import type { MetaAi } from './ai';
import { api } from './api';

export type LoiTu = 'none' | 'mispronounced' | 'omitted' | 'inserted';
export type TuCham = { word: string; score: number | null; error: LoiTu; phonemes?: { p: string; score: number }[] };

export type KetQuaPhatAm = {
    status: 'ok' | 'empty';
    reason: 'silence' | 'noise' | null;
    overall: number | null;
    accuracy: number | null;
    fluency: number | null;
    completeness: number | null;
    words: TuCham[];
    reference: string;
    /** Đức–Anh đợt 6: câu đọc theo (luật hơn một nửa số từ). */
    pass?: KetQuaDat;
};
export type KetQuaDuPhong = { status: 'ok' | 'empty'; words: { word: string; heard: boolean }[]; reference: string; pass?: KetQuaDat };

/** Câu đọc theo: số từ khớp theo thứ tự, đạt khi hơn một nửa; first là lần đầu đạt. */
export type KetQuaDat = { matched: number; total: number; passed: boolean; first: boolean };

/** Mục được đọc: một thẻ hoặc một câu ví dụ (máy chủ tự lấy câu mẫu, không tin chữ trình duyệt gửi). */
export type MucDoc = { card_id: number } | { example_id: number } | { sentence_id: number };

export const chamPhatAm = (muc: MucDoc, audio: string) =>
    api.gui<{ data: KetQuaPhatAm; meta: Omit<MetaAi, 'cached'> & { mode: 'azure' } }>('/ai/phat-am', { ...muc, audio });

export const chamDuPhong = (muc: MucDoc, heard: string) => api.gui<{ data: KetQuaDuPhong; meta: { mode: 'browser' } }>('/ai/phat-am/du-phong', { ...muc, heard });
