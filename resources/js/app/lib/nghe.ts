// Nghe chép chính tả (G5 tuần 3): kiểu dữ liệu và lời gọi API /nghe.
import { api } from './api';
import { quenDaTai } from './useApi';

export type KieuBai = 'file' | 'youtube';

/** Một bài trong danh sách. passed: số câu người này đã đạt. */
export type BaiNgheTomTat = {
    id: number;
    title: string;
    level: string | null;
    kind: KieuBai;
    timed: boolean;
    segments: number;
    passed: number;
    own: boolean;
};

export type BaiChuaDat = { id: number; title: string; count: number };

export type DanhSachNghe = {
    data: { library: BaiNgheTomTat[]; mine: BaiNgheTomTat[]; failed: BaiChuaDat[] };
    meta: { limit: number; can_create: boolean };
};

export type CauNghe = { id: number; start_ms: number | null; end_ms: number | null; text: string };

export type BaiNgheChiTiet = Omit<BaiNgheTomTat, 'segments'> & {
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
    // Kết quả đổi số câu đạt ở danh sách và tiến độ của bài: quên bản đã tải để lần mở sau lấy bản mới
    ketQua: (id: number, results: KetQuaCau[]) => sauKhiGhi(api.gui<{ data: { saved: number } }>(`/nghe/${id}/ket-qua`, { results })),
};

/** Các câu cần đi qua: cả bài, hoặc (chiDatChuaDat) chỉ những câu kết quả gần nhất là chưa đạt. */
export function cauCanLam(bai: Pick<BaiNgheChiTiet, 'segments' | 'progress'>, chiChuaDat: boolean): CauNghe[] {
    return chiChuaDat ? bai.segments.filter((c) => bai.progress[c.id]?.passed === false) : bai.segments;
}
