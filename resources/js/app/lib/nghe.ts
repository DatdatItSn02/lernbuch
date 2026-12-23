// Nghe chép chính tả (G5 tuần 3): kiểu dữ liệu và lời gọi API /nghe.
import type { DangHoc } from './capXem';
import type { MetaAi } from './ai';
import { api } from './api';
import type { KetQuaTracNghiem } from '../components/CauHoiTungCau';
import type { ThanDe } from './deLuyen';
import type { CauHoiDoc, KetQuaCauDoc, TraLoiDoc } from './doc';
import { quenDaTai } from './useApi';

/** tts (Đức–Anh đợt 7b): đọc lời thoại bằng giọng có sẵn của máy người học. */
export type KieuBai = 'file' | 'youtube' | 'tts';

/** Một bài trong danh sách. passed: số câu người này đã đạt. */
export type BaiNgheTomTat = {
    /** G4 tuần 2: thuộc gói Premium (chỉ có khi khoá). */
    locked?: true;
    id: number;
    title: string;
    level: string | null;
    kind: KieuBai;
    timed: boolean;
    segments: number;
    passed: number;
    own: boolean;
    /** Số câu hỏi nghe hiểu (G5 tuần 8); chỉ có khi lớn hơn 0. */
    questions?: number;
};

export type BaiChuaDat = { id: number; title: string; count: number };

export type DanhSachNghe = {
    data: { library: BaiNgheTomTat[]; mine: BaiNgheTomTat[]; failed: BaiChuaDat[] };
    meta: { current?: DangHoc | null; limit: number; can_create: boolean; subtitles?: boolean; ai_transcribe?: boolean; ai_transcribe_minutes?: number };
};

/** Phụ đề có sẵn của video (G5 tuần 4), đã ghép thành câu trọn, ở dạng lời thoại để điền vào ô. */
/** Phần D: một mục AI rút từ bài nghe. have: đã có thẻ tự viết cùng mặt trước. */
export type LoaiMucRut = 'word' | 'separable' | 'verb_prep' | 'phrase' | 'pattern';
export type MucRut = { i: number; de: string; type: LoaiMucRut; article: string; forms: string; vi: string; example_de: string; example_vi: string; have: boolean };
export type GoiYRut = { data: { items: MucRut[]; truncated: boolean }; meta: MetaAi };
export type DaLuuRut = { deck_id: number; slug: string; saved: number; skipped: number };

export type AiChep = { video_id?: string; status: 'none' | 'pending' | 'ok' | 'error' } & Partial<PhuDeTai>;

export type PhuDeTai = { transcript: string; lang: string; wanted: string; sentences: number; cached: boolean; source: 'subtitle' | 'ai' };

/** speaker, translation: bài nghe nhập từ khoá học (Đức–Anh đợt 7a). */
export type CauNghe = { id: number; start_ms: number | null; end_ms: number | null; text: string; speaker?: string; translation?: string };

export type BaiNgheChiTiet = Omit<BaiNgheTomTat, 'segments' | 'questions'> & {
    /** Câu hỏi nghe hiểu (G5 tuần 8); chỉ có với bài thư viện có câu hỏi. */
    questions?: CauHoiDoc[];
    audio_url: string | null;
    video_id: string | null;
    segments: CauNghe[];
    segment_count: number;
    progress: Record<string, { passed: boolean; score: number }>;
    /** Chỉ có với bài riêng của chính mình (để sửa). */
    transcript: string | null;
};

export type KetQuaCau = { segment_id: number; passed: boolean; score: number };

export const GIOI_HAN_NGHE = { ten: 120, link: 500, loiThoai: 30000 } as const;

async function sauKhiGhi<T>(p: Promise<T>): Promise<T> {
    const kq = await p;
    quenDaTai();
    return kq;
}

export const apiNghe = {
    tao: (o: { url: string; title: string; transcript: string }) =>
        sauKhiGhi(api.gui<{ data: BaiNgheChiTiet }>('/nghe', { url: o.url.trim(), title: o.title.trim() || null, transcript: o.transcript })),
    sua: (id: number, o: { title?: string; transcript?: string }) => sauKhiGhi(api.sua<{ data: BaiNgheChiTiet }>(`/nghe/${id}`, o)),
    xoa: (id: number) => sauKhiGhi(api.xoa(`/nghe/${id}`)),
    phuDe: (url: string) => api.gui<{ data: PhuDeTai }>('/nghe/phu-de', { url: url.trim() }),
    // Phần C: AI chép lời thoại (200 có kết quả, 202 đang chép; hỏi lại bằng aiChepXem)
    aiChep: (url: string) => api.gui<{ data: AiChep }>('/nghe/phu-de/ai', { url: url.trim() }),
    rutTu: (id: number) => api.gui<GoiYRut>(`/nghe/${id}/tu-vung`, {}),
    // Danh sách bộ thẻ đổi: quên bản đã tải
    luuTu: (id: number, o: { items: { i: number; de: string }[]; deck_id?: number; name?: string }) =>
        sauKhiGhi(api.gui<{ data: DaLuuRut }>(`/nghe/${id}/tu-vung/luu`, o)),
    aiChepXem: (ma: string) => api.lay<{ data: AiChep }>(`/nghe/phu-de/ai/${encodeURIComponent(ma)}`),
    // Kết quả đổi số câu đạt ở danh sách và tiến độ của bài: quên bản đã tải để lần mở sau lấy bản mới
    // Nghe hiểu (G5 tuần 8): chấm không lưu; trong đề luyện thì máy chủ ghi kết quả phần
    kiemCau: async (id: number, tl: TraLoiDoc) => (await api.gui<{ data: KetQuaCauDoc }>(`/nghe/${id}/kiem-cau`, tl)).data,
    traLoi: (id: number, answers: TraLoiDoc[], de: ThanDe = {}) =>
        sauKhiGhi(api.gui<{ data: KetQuaTracNghiem }>(`/nghe/${id}/tra-loi`, { answers, ...de })),
    ketQua: (id: number, results: KetQuaCau[]) => sauKhiGhi(api.gui<{ data: { saved: number } }>(`/nghe/${id}/ket-qua`, { results })),
};

/** Các câu cần đi qua: cả bài, hoặc (chiDatChuaDat) chỉ những câu kết quả gần nhất là chưa đạt. */
export function cauCanLam(bai: Pick<BaiNgheChiTiet, 'segments' | 'progress'>, chiChuaDat: boolean): CauNghe[] {
    return chiChuaDat ? bai.segments.filter((c) => bai.progress[c.id]?.passed === false) : bai.segments;
}

/** Chỉ số câu đang phát ở vị trí ms: câu cuối cùng có start_ms ≤ ms (câu không có mốc bỏ qua); chưa tới câu nào thì 0. */
export function cauDangPhat(segments: readonly Pick<CauNghe, 'start_ms'>[], ms: number): number {
    let ra = 0;
    segments.forEach((c, i) => {
        if (c.start_ms !== null && c.start_ms <= ms) ra = i;
    });
    return ra;
}
