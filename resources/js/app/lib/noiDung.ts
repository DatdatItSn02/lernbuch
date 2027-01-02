// Kiểu dữ liệu và đường dẫn của API nội dung (/api/v1): loại thẻ, cây chủ đề, trang chủ đề, thẻ từ, sổ tay, tra từ.
import { so, t, type Khoa } from '../i18n';
import type { GiaiThichTu } from './ai';

export type MaoTu = 'der' | 'die' | 'das';
export type NgonNguNghia = 'vi' | 'en' | 'zh';

/** Mẹo nhớ giống từ ở dạng mã (máy chủ: App\Support\MeoGiong); câu viết theo tiếng giao diện ở components/theTu/MeoGiong.tsx. */
export type MeoGiong =
    | { kind: 'compound'; first: string; last: string }
    | { kind: 'ending'; ending: string; often?: true }
    | { kind: 'group'; group: 'time' | 'direction' | 'weather' | 'language' | 'infinitive' | 'ge' }
    | { kind: 'exception'; ending: string; usual: MaoTu }
    | { kind: 'person' };

/** Tóm tắt thẻ trong danh sách. word = mặt trước bỏ mạo từ đứng đầu (để tô màu mạo từ riêng). */
export type TheTomTat = {
    id: number;
    collection: string;
    front: string;
    article: MaoTu | null;
    word: string;
    gender: 'm' | 'f' | 'n' | null;
    pos: string | null;
    /** Số nhiều, dạng chia hay giới từ đi kèm; "–" là không có (vd danh từ không có số nhiều). */
    forms: string | null;
    /** "A1", "A1–B2"; null là chưa xếp cấp. */
    level: string | null;
    image: string | null;
    /** Giao diện L, đợt 14: ảnh chụp thật 4:3 (640 × 480) và ảnh nhỏ vuông (96 × 96); chỉ có khi thẻ có ảnh. */
    image_url?: string;
    image_thumb?: string;
    meanings: Partial<Record<NgonNguNghia, string>>;
    /** Địa chỉ file đọc của từ (xem nghe() trong amThanh.ts); null là chưa có. */
    audio: string | null;
    starred: boolean;
    /** G3 tuần 6, chỉ có khi áp dụng: ba dạng chính của động từ (er, Präteritum, Perfekt) lấy từ bảng động từ. */
    stems?: { er: string | null; prat: string | null; perf: string };
    /** Sắc thái: trang trọng hay thân mật. */
    register?: 'formal' | 'informal';
    /** G5 tuần 1, chỉ có khi đúng: thẻ tự viết của người đang xem. */
    own?: true;
    /** G5 tuần 4, chỉ có khi đúng: thẻ AI rút từ bài nghe, chưa sửa lần nào (nhãn "AI, chưa duyệt"). */
    ai?: true;
    /** 01/01/2027, chỉ có khi đúng: đã có bài AI giải thích lưu sẵn theo tiếng giao diện, xem miễn phí. */
    ai_explained?: true;
    /** Mức thuộc 1–5 của người đang xem (thẻ đã học, không tạm ngưng). */
    box?: number;
    /** Việc từ, nghe, đọc C2: lời giải thích theo tiếng giao diện; chỉ có khi thẻ có. */
    explain?: string;
    /** Đức–Anh đợt 1: phiên âm IPA (không có dấu /), chỉ có khi thẻ có. */
    ipa?: string;
    /** Hoàn thiện A1, A2 chặng 3: mẹo nhớ giống từ của danh từ, chỉ có khi thẻ có. */
    gender_tip?: MeoGiong;
};

export type DemCap = { level: number; count: number };
export type DemLoaiTu = { pos: string; count: number };
export type TenGon = { slug: string; name: string };

export type ChuDeNho = TenGon & {
    /** G4 tuần 2: thuộc gói Premium (chỉ có khi khoá). */
    locked?: true; icon: string | null; card_count: number;
    /** Giao diện L, đợt 10: số thẻ người đang xem đã học (mức 1 trở lên, không tạm ngưng). */
    learned_count: number };
export type NhomChuDe = TenGon & { topic_count: number; card_count: number; learned_count: number; parents: (TenGon & { topics: ChuDeNho[] })[] };

export type CayChuDe = {
    collection: { code: string; name: string };
    topic_count: number;
    card_count: number;
    levels: DemCap[];
    pos: DemLoaiTu[];
    groups: NhomChuDe[];
    /** Giao diện L, đợt 27g: chương đang học theo lộ trình (slug nhóm và slug chủ đề vừa); không có thì null. */
    current?: { group: string; parent: string } | null;
};

export type BoThe = { code: string; name: string; card_count: number };

export type TrangChuDe = {
    data: {
        topic: TenGon & { name_en: string | null; icon: string | null; collection: { code: string; name: string }; card_count: number };
        parent: TenGon | null;
        group: TenGon | null;
        levels: DemCap[];
        pos: DemLoaiTu[];
        /** Tiến độ của người học trong chủ đề: đến hạn hôm nay, chưa học, số thẻ theo 6 mức. */
        progress: { due: number; new: number; levels: number[] };
        cards: TheTomTat[];
        /** Bài ngữ pháp đang xuất bản nối tới chủ đề này. */
        grammar?: { slug: string; title: string; title_de: string | null; title_local: string | null }[];
    };
    meta: PhanTrang;
};

export type PhanTrang = { page: number; per_page: number; total: number; pages: number };

export type DongTu = {
    infinitive: string;
    auxiliary: string | null;
    is_separable: boolean;
    prefix: string | null;
    form_du: string | null;
    form_er: string | null;
    preterite: string | null;
    perfect: string | null;
    /** pres, prat, perf: 6 ngôi (ich, du, er/sie/es, wir, ihr, sie/Sie); imp: 3 dạng mệnh lệnh. */
    conjugation: Partial<Record<'pres' | 'prat' | 'perf' | 'imp' | 'more', string[]>> & { example?: string } | null;
};

export type SoTay = { starred: boolean; note: string | null };

export type TheChiTiet = TheTomTat & {
    collection_name: string;
    note: string | null;
    tip: string | null;
    lektion: string | null;
    extra: Record<string, unknown> | null;
    examples: { id?: number; sentence: string; translations: Partial<Record<NgonNguNghia, string>> }[];
    verb: DongTu | null;
    topic: TenGon | null;
    nav: { index: number; total: number; prev: { id: number; front: string } | null; next: { id: number; front: string } | null } | null;
    bookmark: SoTay;
    /** Thẻ đang tạm ngưng (G3 tuần 5). */
    suspended?: boolean;
    /** Lời giải thích AI đã lưu cho mọi người, theo tiếng giao diện; chưa có ai bấm thì không có khoá (26/12/2026). */
    ai_explain?: GiaiThichTu;
    /** Chỉ có khi giao diện có bản dịch máy: mt = ghi chú hay mẹo đang hiện bản chưa duyệt; vi = trường còn tiếng Việt. */
    mt?: boolean;
    vi?: ('note' | 'tip')[];
};

export type KetQuaTra = TheTomTat & { match: 'exact' | 'form' | 'close' | 'contains' };
export type MucLichSu = { id: number; term: string; card: { id: number; front: string } | null; searched_at: number };
export type TheSoTay = TheTomTat & { bookmark: SoTay & { updated_at: number | null }; suspended?: true };
export type DemSoTay = { all: number; starred: number; noted: number; suspended: number; mistakes: number };

/** Một câu trong sổ tay câu sai (G3 tuần 5). */
export type CauSai = {
    id: number;
    kind: string;
    prompt: string;
    answer: string | null;
    last_answer: string | null;
    wrong_count: number;
    last_at: number | null;
    explanation: string | null;
    set: { slug: string; title: string };
    lesson: { slug: string; title: string } | null;
    mt?: boolean;
    vi?: string[];
};

/** Tên cấp: 1–6 là A1–C2, 0 là chưa xếp cấp. */
export const TEN_CAP: Record<number, string> = { 1: 'A1', 2: 'A2', 3: 'B1', 4: 'B2', 5: 'C1', 6: 'C2' };
export const tenCap = (c: number) => TEN_CAP[c] ?? t('noiDung.chuaXepCap');

const LOAI_TU: Record<string, Khoa> = {
    noun: 'loaiTu.danhTu',
    verb: 'loaiTu.dongTu',
    sepverb: 'loaiTu.dongTuTach',
    adj: 'loaiTu.tinhTu',
    adj_adv: 'loaiTu.tinhTuTrangTu',
    adv: 'loaiTu.trangTu',
    phrase: 'loaiTu.cumCoDinh',
    pattern: 'loaiTu.mauCau',
    qa: 'loaiTu.hoiDap',
    slang: 'loaiTu.tiengLong',
    sentence: 'loaiTu.cau',
    expr: 'loaiTu.cachDienDat',
    other: 'loaiTu.khac',
};

/** Tên loại từ viết thường ("danh từ"); mã lạ thì hiện "khác". */
export const tenLoaiTu = (pos: string | null) => (pos ? t(LOAI_TU[pos] ?? 'loaiTu.khac') : '');

/** Trang danh sách chứa một loại thẻ: Giao tiếp có trang riêng, còn lại ở Chủ đề (đợt 10 bỏ trang Cấp độ). */
export function trangCuaBo(bo: string): { to: string; khoa: Khoa } {
    if (bo === 'comm') return { to: '/giao-tiep', khoa: 'noiDung.giaoTiep' };
    return { to: '/chu-de', khoa: 'khung.chuDe' };
}

/**
 * Giao diện L, đợt 10: tách tên ở lần đầu gặp dấu (có dấu cách hai bên), vd "Hallo! · Hello!" với " · " thành
 * ["Hallo!", "Hello!"]. Không có dấu (hoặc dấu không có dấu cách hai bên) thì [tên, null].
 */
export function tachTen(name: string, dau: string): [string, string | null] {
    const i = name.indexOf(` ${dau} `);
    if (i <= 0) return [name, null];
    const sau = name.slice(i + dau.length + 2).trim();
    return sau ? [name.slice(0, i).trim(), sau] : [name, null];
}

/** Đơn vị đếm: câu cho Giao tiếp, Mẫu câu; từ cho các loại khác. */
export const demThe = (bo: string, n: number) => t(bo === 'comm' || bo === 'pattern' ? 'noiDung.soCau' : 'noiDung.soTu', { n: so(n) });

/** ?cap=1,2,0 → [1, 2, 0]; bỏ giá trị lạ. */
export function docCap(chu: string | null): number[] {
    if (!chu) return [];
    return [...new Set(chu.split(',').map((c) => Number(c.trim())).filter((c) => Number.isInteger(c) && c >= 0 && c <= 6))];
}

/** Lọc theo tiến độ ở Tra từ và trang chủ đề (G3 tuần 6); tên tham số trên đường dẫn là tien_do. */
export const TIEN_DO = ['chua-hoc', 'dang-hoc', 'da-thuoc', 'den-han'] as const;
export type TienDo = (typeof TIEN_DO)[number];
/** Đọc ?tien_do=: giá trị hợp lệ hoặc '' (tất cả). */
export const docTienDo = (chu: string | null): TienDo | '' => (TIEN_DO as readonly string[]).includes(chu ?? '') ? (chu as TienDo) : '';
export const TEN_TIEN_DO: Record<TienDo | '', Khoa> = {
    '': 'tienDoThe.tatCa',
    'chua-hoc': 'tienDoThe.chuaHoc',
    'dang-hoc': 'tienDoThe.dangHoc',
    'da-thuoc': 'tienDoThe.daThuoc',
    'den-han': 'tienDoThe.denHan',
};

/** Ghép tham số truy vấn, bỏ giá trị rỗng. */
export function truyVan(thamSo: Record<string, string | number | null | undefined>): string {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(thamSo)) {
        if (v !== null && v !== undefined && v !== '') q.set(k, String(v));
    }
    const s = q.toString();
    return s ? `?${s}` : '';
}
