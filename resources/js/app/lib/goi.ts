// G4 tuần 2: gói của người học ở phía app. Máy chủ đã chặn (403 can_goi); app chỉ dùng để vẽ dấu khoá, ẩn nút tải về máy,
// mời nâng cấp khi hết lượt. Thiếu plan (bản GET toi cũ đã lưu khi mất mạng) thì coi như mở hết.
import { ngonNgu, t } from '../i18n';
import type { Toi } from '../state/taiKhoan';
import { TEN_CAP } from './noiDung';

export type QuyenLoiGoi = {
    levels?: number[];
    sample_topics?: number;
    modes?: string[];
    offline?: boolean;
    ai_daily?: number;
    pron_daily?: number;
    exam_prep?: number;
    custom_decks?: number;
    dictation_links?: number;
    subtitle_fetches?: number;
    transcribe_daily?: number;
    writing_daily?: number;
    speaking_daily?: number;
    [ma: string]: unknown;
};

export type Goi = {
    code: string;
    name: string;
    tier: number;
    ends_at: number | null;
    open_access: boolean;
    /** Cổng mở bán: giây Unix của 00:00 giờ Việt Nam ngày dự định tắt "mở đủ chức năng"; null hoặc thiếu khi chưa đặt. */
    open_access_until?: number | null;
    entitlements: QuyenLoiGoi;
};

/** Ngày dự định tắt, dạng chữ theo tiếng giao diện. `truoc`: ngày cuối còn miễn phí (trước close_at một ngày). */
export function ngayTat(giay: number, locale: string, truoc = false): string {
    const d = new Date((giay - (truoc ? 86400 : 0)) * 1000);
    try {
        return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'Asia/Ho_Chi_Minh' }).format(d);
    } catch {
        return new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(d);
    }
}

export type GoiBan = { code: string; name: string; price: number; compare_at_price: number | null; period_unit: string; period_count: number; trial_days: number };

export type BangGoi = {
    plan: Goi;
    compare: { free: { name: string; entitlements: QuyenLoiGoi }; premium: { name: string; entitlements: QuyenLoiGoi } | null };
    offers: GoiBan[];
    can_buy?: boolean;
    pending_order?: { id: string; code: string; total: number; expires_at: number | null } | null;
    trial?: { days: number; plan_name: string } | null;
    orders?: DonTomTat[];
    /** Giao diện L, đợt 17a: số ngày được yêu cầu hoàn tiền (config thanh-toan.hoan_ngay). */
    refund_days?: number;
};

/** Một dòng ở "Đơn của tôi" (G4 tuần 4). */
export type DonTomTat = { id: string; code: string; status: string; total: number; created_at: number | null; paid_at: number | null; plan_name: string };

/** Các loại nội dung khoá được (kind của lỗi can_goi). */
export const LOAI_KHOA = ['topic', 'grammar', 'exercise', 'read', 'listen', 'write', 'speak', 'exam', 'module', 'mode', 'offline', 'chapter'] as const;

/** Mã lỗi hết lượt → quyền lợi (để màn Gói mở đúng dòng). */
export const MA_HAN_MUC: Record<string, string> = {
    ai_het_luot: 'ai_daily',
    phat_am_het_luot: 'pron_daily',
    bo_du_so: 'custom_decks',
    nghe_du_so: 'dictation_links',
    phu_de_het_luot: 'subtitle_fetches',
    chep_ai_het_luot: 'transcribe_daily',
    de_luyen_gioi_han: 'exam_prep',
    viet_het_luot: 'writing_daily',
    noi_het_luot: 'speaking_daily',
};

/**
 * Các cấp một gói mở, thành chữ: [1] là "A1", [1, 2, 3, 4] là "A1 đến B2", các cấp không liền nhau thì kể từng cấp; không cấp nào thì
 * rỗng. Cùng luật với GiaGoi::khoangCap ở máy chủ.
 */
export function khoangCap(cac: unknown): string {
    const ds = [...new Set(Array.isArray(cac) ? cac : [])].filter((c): c is number => typeof c === 'number' && c in TEN_CAP).sort((a, b) => a - b);
    const [dau, cuoi] = [ds[0], ds[ds.length - 1]];
    if (ds.length < 2 || cuoi - dau !== ds.length - 1) return ds.map((c) => TEN_CAP[c]).join(', ');
    return t('goi.capDen', { a: TEN_CAP[dau], b: TEN_CAP[cuoi] });
}

/** Phần nội dung của gói Free, theo quyền lợi levels của gói (người dùng 27/12: Free mở tới B2, chữ không ghi cố định A1). */
export function chuNoiDungFree(q: QuyenLoiGoi): string {
    const cap = khoangCap(q.levels);
    return cap === '' ? t('goi.chiBaiMau') : t('goi.noiDungFree', { cap });
}

export type CoGoi = Pick<Toi, 'plan'> | null | undefined;

export function laFree(toi: CoGoi): boolean {
    return !!toi?.plan && toi.plan.tier < 2;
}

export function coCheDo(toi: CoGoi, cheDo: string): boolean {
    if (!laFree(toi)) return true;
    const modes = toi?.plan?.entitlements.modes;
    return Array.isArray(modes) && modes.includes(cheDo);
}

/** Web có cho tải nội dung về máy không (người dùng 31/12: tắt cho mọi người). */
export const choTaiVe = (toi: object | null | undefined): boolean => !toi || !('no_downloads' in toi) || toi.no_downloads !== true;

export function coOffline(toi: CoGoi): boolean {
    if (!choTaiVe(toi)) return false;
    return !laFree(toi) || toi?.plan?.entitlements.offline === true;
}

/** Giờ có lượt mới, theo múi giờ của tài khoản. */
export function gioMoi(resetAt: number, muiGio: string | undefined): string {
    try {
        return new Intl.DateTimeFormat(ngonNgu(), { hour: '2-digit', minute: '2-digit', timeZone: muiGio }).format(new Date(resetAt * 1000));
    } catch {
        return new Intl.DateTimeFormat(ngonNgu(), { hour: '2-digit', minute: '2-digit' }).format(new Date(resetAt * 1000));
    }
}
