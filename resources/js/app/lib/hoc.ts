// Kiểu dữ liệu của API học (/api/v1/hom-nay, /hoc/phien, /hoc/con-lai, /hoc/luot-cham).
import type { KyNang } from './deLuyen';
import type { NgonNguNghia, TenGon, TheTomTat } from './noiDung';
import type { Fsrs } from './srs';

export type CheDo = 'flashcard' | 'quiz' | 'listening' | 'typing' | 'match' | 'mixed' | 'sentence';

/** 7 chế độ học, theo thứ tự hiện trên app (máy chủ: CaiDatHoc::CHE_DO). */
export const CAC_CHE_DO: readonly CheDo[] = ['flashcard', 'quiz', 'listening', 'typing', 'match', 'mixed', 'sentence'];

/** Chế độ của lượt chấm thẻ: 7 chế độ học và Điền câu (bài tập làm từ câu có chỗ trống của thẻ). Máy chủ: CaiDatHoc::CHE_DO_CHAM. */
export type CheDoCham = CheDo | 'cloze';

/** Xu cho mỗi thẻ chấm Tốt hoặc Dễ (Khó được nửa); khớp CaiDatHoc::XU qua tests/chung/xu-che-do.json. */
export const XU: Record<CheDoCham, number> = { flashcard: 5, quiz: 10, listening: 15, typing: 10, match: 10, mixed: 20, sentence: 20, cloze: 10 };

export const laCheDo = (x: string | null): x is CheDo => !!x && (CAC_CHE_DO as readonly string[]).includes(x);

/** Đáp án nhiễu (Quiz, Ghép cặp, Hỗn hợp): thẻ khác cùng loại thẻ, ưu tiên cùng loại từ và cùng chủ đề. */
export type DapAnNhieu = Pick<TheTomTat, 'id' | 'front' | 'article' | 'word' | 'gender' | 'meanings'> & {
    /** Việc từ, nghe, đọc C3: đọc từ của đáp án; bản cũ không có. */
    audio?: string | null;
    explain?: string;
};

/** Thẻ trong phiên: tóm tắt, câu ví dụ chính, chủ đề, mức hiện tại (0 = từ mới). */
export type TheHoc = TheTomTat & {
    example: { sentence: string; translations: Partial<Record<NgonNguNghia, string>> } | null;
    topic: TenGon | null;
    box: number;
    due_at: number | null;
    /** Trạng thái FSRS: chỉ có khi lịch FSRS đang bật (G3 tuần 4); không có thì app tính nút chấm theo 6 mức. */
    fsrs?: Fsrs;
    /** Thẻ đang tạm ngưng: chỉ có trong gói tải về (G3 tuần 5). */
    suspended?: true;
    /** Chỉ có ở Quiz, Ghép cặp, Hỗn hợp. */
    options?: DapAnNhieu[];
    /** Thẻ đã có lời giải thích AI lưu sẵn: ai cũng mở xem được, không tốn lượt (26/12/2026). */
    ai_explained?: true;
};

export type PhienHoc = {
    /** Mã phiên trên máy chủ; null là phiên app lập trên máy lúc mất mạng (lượt chấm gửi sau, không gắn phiên). */
    id: number | null;
    mode: CheDo;
    started_at: number;
    /** Học riêng chủ đề này; null là ôn mọi chủ đề, từ mới theo chủ đề đang học. */
    topic: TenGon | null;
    new_topic: TenGon | null;
    counts: { review: number; new: number };
    cards: TheHoc[];
    /** Học khi mất mạng: phiên dở học tiếp, hoặc phiên lập trên máy từ chủ đề đã tải. */
    offline?: boolean;
};

export type ConLai = { review: number; new: number };

export type NgayHoc = { date: string; count: number; kind: 'past' | 'today' | 'future'; /** Ngày nghỉ theo lịch học (G3 tuần 5); chỉ có khi đúng. */ rest?: true; /** Ngày chuỗi được giữ bằng đóng băng (G3 tuần 7). */ frozen?: true };

export type ChuDeDenHan = TenGon & { collection: string; due: number; new: number; levels: number[] };

/** Bài học tiếp của lộ trình. no (từ 1) và lessons (từng bài của chương đã xong chưa) có từ đợt 27. */
export type BaiHocTiep = { chapter: string; section: string; title_de: string; title_en: string | null; level?: number; no?: number; lessons?: boolean[] };

export type HomNayData = {
    /** Ngày hôm nay theo múi giờ của người học (YYYY-MM-DD). */
    date: string;
    timezone: string;
    due: number;
    due_by_level: number[];
    levels: number[];
    new_next: number;
    /** Từ chưa học còn lại của loại thẻ đang học: số từ mới của phiên tới = min(số mỗi lượt, số này). */
    new_available: number;
    new_topic: (TenGon & { new: number }) | null;
    reviewed_today: number;
    goal: number;
    coins: number;
    coins_today: number;
    streak: number;
    streak_longest: number;
    /** 10 ngày qua, hôm nay, 3 ngày tới. */
    days: NgayHoc[];
    due_topics: ChuDeDenHan[];
    /** G3 tuần 5. review_left: số thẻ ôn còn được trong hôm nay, null khi không giới hạn. target: null khi chưa chọn cấp muốn đạt. */
    rest_day?: boolean;
    review_limit?: number;
    review_left?: number | null;
    suspended?: number;
    mistakes?: number;
    target?: { level: number; learned: number; total: number } | null;
    /** G3 tuần 7, chỉ có khi khác trung tính: số lượt đóng băng đang có; mã huy hiệu nhận hôm nay. */
    freezes?: number;
    badges_today?: string[];
    /** G5 tuần 8: kỹ năng nên luyện (7 ngày qua chưa luyện hoặc điểm trung bình dưới 70); chỉ có khi có gợi ý. */
    /** G5 tuần 9: lộ trình học; chỉ có khi nhánh đang dùng có module. */
    path?: { percent: number; next: { module_id: number; title: string } | null };
    // Đức–Anh đợt 3: khoá học theo chương, chỉ có khi đã có chương
    // Đợt 27: level là trình độ đã chọn (null: chưa chọn); bản cũ trong bộ nhớ máy không có
    course?: { next: BaiHocTiep | null; level?: number | null };
    skill_tip?: { skill: KyNang; reason: 'none' | 'low'; score: number | null; to: string };
};

/** Số thẻ ôn của phiên hôm nay: số đến hạn, bị cắt theo giới hạn ôn mỗi ngày nếu có. */
export const soOnHomNay = (d: Pick<HomNayData, 'due' | 'review_left'>) => (d.review_left === null || d.review_left === undefined ? d.due : Math.min(d.due, d.review_left));

/** Tiến độ của người học trong một chủ đề (trang chủ đề). */
export type TienDoChuDe = { due: number; new: number; levels: number[] };
