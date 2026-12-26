// Hỗ trợ người học: báo lỗi nội dung, yêu cầu Liên hệ (có trả lời qua email), câu hỏi thường gặp.
import { api } from './api';

export type LoaiMuc = 'card' | 'card_example' | 'card_ai' | 'exercise' | 'grammar_lesson' | 'verb';
export type LyDoBaoLoi = 'wrong_meaning' | 'typo' | 'audio' | 'grammar' | 'other';
export const LY_DO_BAO_LOI: readonly LyDoBaoLoi[] = ['wrong_meaning', 'typo', 'audio', 'grammar', 'other'];

/** Độ dài tối đa (máy chủ kiểm lại y như vậy). */
export const GIOI_HAN_HO_TRO = { moTa: 1000, tieuDe: 200, noiDung: 2000 } as const;

export const baoLoi = (than: { target_type: LoaiMuc; target_id: number; reason: LyDoBaoLoi; message: string | null }) =>
    api.gui<{ data: { id: number } }>('/bao-loi', than);

export type LoaiYeuCau = 'account' | 'content' | 'bug' | 'other';
export const LOAI_YEU_CAU: readonly LoaiYeuCau[] = ['account', 'content', 'bug', 'other'];
export type TrangThaiYeuCau = 'open' | 'pending' | 'solved' | 'closed';
export type YeuCau = { id: number; subject: string; category: LoaiYeuCau; status: TrangThaiYeuCau; last_reply_at: number | null; created_at: number };
export type TinHoTro = { id: number; is_staff: boolean; body: string; created_at: number };

export type ChiTietYeuCau = YeuCau & { messages: TinHoTro[] };

export const dsYeuCau = () => api.lay<{ data: YeuCau[] }>('/lien-he');
export const guiYeuCau = (than: { subject: string; category: LoaiYeuCau; body: string }) => api.gui<{ data: ChiTietYeuCau }>('/lien-he', than);
export const chiTietYeuCau = (id: number) => api.lay<{ data: ChiTietYeuCau }>(`/lien-he/${id}`);
/** Gửi thêm một tin; trả lại cả yêu cầu (trạng thái đã về Đang mở). */
export const guiThemTin = (id: number, body: string) => api.gui<{ data: ChiTietYeuCau }>(`/lien-he/${id}/tin`, { body });

export type CauHoiThuongGap = { q: string; a: string };
export const layFaq = () => api.lay<{ data: { title: string; items: CauHoiThuongGap[]; updated_at: number | null } }>('/tro-giup/faq');
