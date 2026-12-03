// Trang Thành tích (G3 tuần 7): dữ liệu của GET /api/v1/thanh-tich.
import { t, type Khoa, type TuDien } from '../i18n';

export type HuyHieu = {
    code: string;
    name: string;
    description: string | null;
    icon: string | null;
    coins: number;
    earned_at: number | null;
    have: number;
    need: number;
};

export type ThanhTich = {
    coins: { balance: number; total: number };
    streak: { current: number; longest: number; freezes: number; freeze_max: number; freeze_price: number };
    badges: HuyHieu[];
    coin_log: { amount: number; reason: string; at: number }[];
};

/** Hình của huy hiệu: mã icon sang mức của LevelIcon (hạt 0 … quả 5); lạ thì quả. */
const MUC_HINH: Record<string, number> = { seed: 0, sprout: 1, leaf: 2, bud: 3, flower: 4, fruit: 5, tree: 5 };
export const mucHinh = (icon: string | null) => MUC_HINH[icon ?? ''] ?? 5;

const LY_DO: Record<string, Khoa> = {
    study: 'thanhTich.lyDoStudy',
    exercise: 'thanhTich.lyDoExercise',
    achievement: 'thanhTich.lyDoAchievement',
    streak_freeze: 'thanhTich.lyDoFreeze',
};
export const tenLyDo = (ly: string) => t(LY_DO[ly] ?? 'thanhTich.lyDoKhac');

type MaHuyHieu = keyof TuDien['huyHieu'];
const CO_CHU: readonly string[] = ['first_session', 'streak_7', 'streak_30', 'streak_100', 'mastered_100', 'seen_100', 'seen_500', 'seen_1000', 'goal_7', 'exercises_100'];
const coChu = (ma: string): ma is MaHuyHieu => CO_CHU.includes(ma);

/** Tên và mô tả huy hiệu theo tiếng giao diện; mã app chưa có chữ thì dùng chữ của API. */
export function chuHuyHieu(h: Pick<HuyHieu, 'code' | 'name' | 'description'>): { ten: string; moTa: string } {
    if (coChu(h.code)) return { ten: t(`huyHieu.${h.code}.ten` as Khoa), moTa: t(`huyHieu.${h.code}.moTa` as Khoa) };
    return { ten: h.name, moTa: h.description ?? '' };
}

/** Tên huy hiệu theo mã (dòng "Huy hiệu mới" ở Hôm nay). */
export const tenHuyHieu = (ma: string) => (coChu(ma) ? t(`huyHieu.${ma}.ten` as Khoa) : ma);
