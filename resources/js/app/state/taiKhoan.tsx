import type { Goi } from '../lib/goi';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { TrangThaiAi } from '../lib/ai';
import { api } from '../lib/api';
import { ngayO } from '../lib/gioHoc';
import { khiNhanLo } from '../lib/hangCho';
import { sanitizeSettings, useStore, type Season, type Settings } from './store';

export type MucTieu = 'study_abroad' | 'vocational' | 'work' | 'exam' | 'travel' | 'other';
export const MUC_TIEU: readonly MucTieu[] = ['study_abroad', 'vocational', 'work', 'exam', 'travel', 'other'];

export type CaiDatApi = {
    new_per_session: number;
    daily_goal: number;
    theme: Settings['theme'];
    font_size: 'sm' | 'md' | 'lg';
    season: Season;
    meaning_langs: string[];
    /** AI tự giải thích khi trả lời sai (mỗi lần sai tốn một lượt AI); mặc định tắt. */
    ai_auto_explain?: boolean;
    study_days?: number[];
    review_limit?: number;
    high_contrast?: boolean;
    reduced_motion?: boolean;
};

export type Toi = {
    id: string;
    name: string;
    email: string;
    ui_locale: string;
    timezone: string;
    created_at: number | null;
    course: { slug: string; level_min: number; level_max: number; goal: MucTieu | null; level: number | null; target_level?: number | null } | null;
    settings: CaiDatApi;
    /** AI có mở cho người này không và còn thiếu bước nào (khai ngày sinh, đồng ý); xem lib/ai.ts. */
    ai: TrangThaiAi;
    /** Chế độ xem thử, khách chỉ được xem: đang dùng tài khoản khách chung, app ẩn mọi nút lưu, nộp, AI và phần tài khoản. */
    guest?: boolean;
    /**
     * Chế độ xem thử, khách đủ tính năng (24/12/2026): vẫn là tài khoản khách chung nhưng học, lưu, nộp, dùng AI như tài khoản
     * có gói cao nhất. Không đi cùng guest. Phần thuộc về một người (hồ sơ, đăng xuất, mua gói, hỗ trợ, nhắc học) vẫn ẩn: hỏi
     * laKhachChung().
     */
    shared?: boolean;
    /** G3 tuần 8: có mật khẩu không (tài khoản chỉ đăng nhập Google thì không); bản cũ không có khoá này thì coi là có. */
    has_password?: boolean;
    /** Chỉ có khi đã liên kết Google. */
    google?: true;
    /** Chỉ có khi cần đồng ý Điều khoản và Quyền riêng tư phiên bản hiện tại. */
    legal?: { version: string };
    /** G5 tuần 9: có module lộ trình đã xuất bản. */
    path?: true;
    /** G4 tuần 1: gói, bậc, hạn, quyền lợi đã gộp. Bản cũ đã lưu có thể thiếu: coi như mở hết (lib/goi.ts). */
    /** Tắt tải nội dung về máy (người dùng 31/12): ẩn mọi nút tải. */
    no_downloads?: boolean;
    plan?: Goi;
    /** Đợt 27: chuỗi ngày học, và hôm nay đã chấm thẻ nào chưa (lửa chuỗi ở thanh trên). Khách không có. */
    streak?: number;
    streak_today?: boolean;
};

/** Có hỏi mật khẩu khi xoá tài khoản không. */
export const coMatKhau = (toi: Toi): boolean => toi.has_password !== false;

/** Đang dùng tài khoản khách chung của chế độ xem thử (khách chỉ xem hay khách đủ tính năng): không có phần tài khoản riêng. */
export const laKhachChung = (toi: Pick<Toi, 'guest' | 'shared'> | null | undefined): boolean => toi?.guest === true || toi?.shared === true;

export type HoSoMoi = Partial<{ name: string; timezone: string; goal: MucTieu | null; level: number | null; target_level: number | null; ui_locale: 'en' | 'vi' }>;

/** Cài đặt của máy chủ (snake_case, 0 từ mới = tất cả) sang cài đặt của app; giá trị lạ về mặc định. */
export function tuApi(c: CaiDatApi): Settings {
    const nghia = Array.isArray(c.meaning_langs) ? c.meaning_langs : [];
    return sanitizeSettings({
        theme: c.theme,
        fontSize: c.font_size,
        season: c.season,
        langs: { vi: nghia.includes('vi'), en: nghia.includes('en'), zh: nghia.includes('zh') },
        newPerSession: c.new_per_session === 0 ? 'all' : c.new_per_session,
        highContrast: c.high_contrast,
        reducedMotion: c.reduced_motion,
        studyDays: c.study_days,
        reviewLimit: c.review_limit,
        dailyGoal: c.daily_goal,
    });
}

/** Phần cài đặt đã đổi, viết theo dạng của API. */
export function veApi(s: Partial<Settings>): Partial<CaiDatApi> {
    const kq: Partial<CaiDatApi> = {};
    if (s.theme) kq.theme = s.theme;
    if (s.fontSize) kq.font_size = s.fontSize;
    if (s.season) kq.season = s.season;
    if (s.newPerSession !== undefined) kq.new_per_session = s.newPerSession === 'all' ? 0 : s.newPerSession;
    if (s.langs) kq.meaning_langs = (['vi', 'en', 'zh'] as const).filter((l) => s.langs![l]);
    if (s.highContrast !== undefined) kq.high_contrast = s.highContrast;
    if (s.reducedMotion !== undefined) kq.reduced_motion = s.reducedMotion;
    if (s.studyDays) kq.study_days = s.studyDays;
    if (s.reviewLimit !== undefined) kq.review_limit = s.reviewLimit;
    if (s.dailyGoal !== undefined) kq.daily_goal = s.dailyGoal;
    return kq;
}

/** Những khoá khác nhau giữa hai bản cài đặt; giống hết thì null. */
export function khacNhau(truoc: Settings, sau: Settings): Partial<Settings> | null {
    const kq: Partial<Settings> = {};
    if (truoc.theme !== sau.theme) kq.theme = sau.theme;
    if (truoc.fontSize !== sau.fontSize) kq.fontSize = sau.fontSize;
    if (truoc.season !== sau.season) kq.season = sau.season;
    if (truoc.newPerSession !== sau.newPerSession) kq.newPerSession = sau.newPerSession;
    if (truoc.langs.vi !== sau.langs.vi || truoc.langs.en !== sau.langs.en || truoc.langs.zh !== sau.langs.zh) kq.langs = sau.langs;
    if (truoc.highContrast !== sau.highContrast) kq.highContrast = sau.highContrast;
    if (truoc.reducedMotion !== sau.reducedMotion) kq.reducedMotion = sau.reducedMotion;
    if (truoc.studyDays.join() !== sau.studyDays.join()) kq.studyDays = sau.studyDays;
    if (truoc.reviewLimit !== sau.reviewLimit) kq.reviewLimit = sau.reviewLimit;
    if (truoc.dailyGoal !== sau.dailyGoal) kq.dailyGoal = sau.dailyGoal;
    return Object.keys(kq).length > 0 ? kq : null;
}

export type TrangThaiLuu = 'yen' | 'dang-luu' | 'da-luu' | 'loi';

type TaiKhoan = {
    /** khong-co: không có tài khoản (test màn hình riêng lẻ); dang-tai; xong; loi: không tải được (mất mạng…). */
    trangThai: 'khong-co' | 'dang-tai' | 'xong' | 'loi';
    toi: Toi | null;
    luu: TrangThaiLuu;
    capNhatHoSo: (thayDoi: HoSoMoi) => Promise<void>;
    /** Nhận hồ sơ mới mà máy chủ vừa trả (khai ngày sinh, đồng ý AI). */
    nhanToi: (toi: Toi) => void;
    /** Tải lại hồ sơ (vd AI vừa bị tắt hay cần đồng ý lại), lỗi thì giữ bản đang có. */
    taiLaiToi: () => Promise<void>;
    /** Số chuỗi mới biết (sau lượt chấm, hoặc từ /hom-nay): lửa chuỗi đổi ngay mà không gọi lại /toi. */
    datChuoi: (streak: number, homNay: boolean) => void;
};

const MAC_DINH: TaiKhoan = { trangThai: 'khong-co', toi: null, luu: 'yen', capNhatHoSo: async () => {}, nhanToi: () => {}, taiLaiToi: async () => {}, datChuoi: () => {} };
const TaiKhoanContext = createContext<TaiKhoan>(MAC_DINH);

/** Chờ người dùng ngừng bấm một chút rồi mới gửi, để đổi liền mấy ô chỉ gửi một lần. */
export const CHO_GUI_MS = 400;

/** Phần cài đặt đã đổi trên máy này mà máy chủ chưa nhận (tải lại trang, đóng tab hay mất mạng giữa chừng thì lần sau gửi tiếp). */
export const CHO_KEY = 'lernbuch.caidat.cho';

function docCho(): Partial<Settings> | null {
    try {
        const raw = window.localStorage.getItem(CHO_KEY);
        const v: unknown = raw ? JSON.parse(raw) : null;
        return v !== null && typeof v === 'object' ? (v as Partial<Settings>) : null;
    } catch {
        return null;
    }
}

function ghiCho(thayDoi: Partial<Settings> | null) {
    try {
        if (thayDoi) window.localStorage.setItem(CHO_KEY, JSON.stringify(thayDoi));
        else window.localStorage.removeItem(CHO_KEY);
    } catch {
        // trình duyệt chặn lưu: chỉ mất phần gửi lại lần sau
    }
}

/**
 * Tài khoản đang đăng nhập: tải hồ sơ và cài đặt từ máy chủ khi mở app, áp cài đặt đó (máy nào cũng giống nhau),
 * rồi mỗi lần đổi cài đặt thì gửi phần đã đổi lên máy chủ. Phần chưa gửi được nằm chờ trên máy và thắng bản của máy chủ.
 */
export function TaiKhoanProvider({ children }: { children: ReactNode }) {
    const { settings, dispatch } = useStore();
    const [toi, setToi] = useState<Toi | null>(null);
    const [trangThai, setTrangThai] = useState<TaiKhoan['trangThai']>('dang-tai');
    const [luu, setLuu] = useState<TrangThaiLuu>('yen');
    // Cài đặt máy chủ đang có (lần tải hoặc lần lưu gần nhất); null khi chưa tải xong
    const daDongBo = useRef<Settings | null>(null);
    const moiNhat = useRef(settings);
    // Cài đặt lúc mở app: người dùng đổi gì trước khi hồ sơ tải xong thì giữ lựa chọn đó (rồi gửi lên), không để bản máy chủ đè
    const lucMo = useRef(settings);

    useEffect(() => {
        moiNhat.current = settings;
    }, [settings]);

    useEffect(() => {
        let huy = false;
        api.lay<{ data: Toi }>('/toi')
            .then(({ data }) => {
                if (huy) return;
                const mayChu = tuApi(data.settings);
                const cho = docCho();
                const doiTruocKhiTai = khacNhau(lucMo.current, moiNhat.current);
                daDongBo.current = mayChu;
                dispatch({ type: 'settings', patch: cho || doiTruocKhiTai ? sanitizeSettings({ ...mayChu, ...cho, ...doiTruocKhiTai }) : mayChu });
                setToi(data);
                setTrangThai('xong');
            })
            .catch(() => {
                if (!huy) setTrangThai('loi');
            });
        return () => {
            huy = true;
        };
    }, [dispatch]);

    useEffect(() => {
        const truoc = daDongBo.current;
        const thayDoi = truoc ? khacNhau(truoc, settings) : null;
        if (!truoc) return;
        ghiCho(thayDoi);
        if (!thayDoi) return;
        const hen = window.setTimeout(() => {
            setLuu('dang-luu');
            api.sua<{ data: CaiDatApi }>('/toi/cai-dat', veApi(thayDoi))
                .then(({ data }) => {
                    daDongBo.current = tuApi(data);
                    ghiCho(khacNhau(daDongBo.current, moiNhat.current));
                    setLuu('da-luu');
                })
                .catch(() => setLuu('loi'));
        }, CHO_GUI_MS);
        return () => window.clearTimeout(hen);
    }, [settings]);

    // Đóng tab hay chuyển trang ngay sau khi đổi: gửi luôn, không chờ (lần mở sau vẫn gửi lại phần chờ nếu lần này hỏng)
    useEffect(() => {
        const guiNgay = () => {
            const thayDoi = daDongBo.current ? khacNhau(daDongBo.current, moiNhat.current) : null;
            if (thayDoi) api.guiKhiRoiTrang('/toi/cai-dat', veApi(thayDoi));
        };
        window.addEventListener('pagehide', guiNgay);
        return () => window.removeEventListener('pagehide', guiNgay);
    }, []);

    const capNhatHoSo = useCallback(async (thayDoi: HoSoMoi) => {
        const { data } = await api.sua<{ data: Toi }>('/toi/ho-so', thayDoi);
        setToi(data);
    }, []);

    const nhanToi = useCallback((moi: Toi) => setToi(moi), []);
    const taiLaiToi = useCallback(async () => {
        try {
            const { data } = await api.lay<{ data: Toi }>('/toi');
            setToi(data);
        } catch {
            // giữ bản đang có
        }
    }, []);

    const datChuoi = useCallback(
        (streak: number, homNay: boolean) =>
            setToi((cu) => (cu === null || cu.guest || (cu.streak === streak && cu.streak_today === homNay) ? cu : { ...cu, streak, streak_today: homNay })),
        [],
    );
    useEffect(() => khiNhanLo(({ today }) => datChuoi(today.streak, today.reviewed > 0)), [datChuoi]);

    // App để mở qua đêm: sang ngày mới thì "hôm nay đã học" của hôm qua không còn đúng, tải lại hồ sơ khi người học quay lại
    const muiGio = toi?.timezone;
    const ngayCuaToi = useRef('');
    useEffect(() => {
        if (toi) ngayCuaToi.current = ngayO(toi.timezone);
    }, [toi]);
    useEffect(() => {
        if (muiGio === undefined) return;
        const xem = () => {
            if (document.visibilityState === 'visible' && ngayO(muiGio) !== ngayCuaToi.current) void taiLaiToi();
        };
        document.addEventListener('visibilitychange', xem);
        return () => document.removeEventListener('visibilitychange', xem);
    }, [muiGio, taiLaiToi]);

    const value = useMemo(
        () => ({ trangThai, toi, luu, capNhatHoSo, nhanToi, taiLaiToi, datChuoi }),
        [trangThai, toi, luu, capNhatHoSo, nhanToi, taiLaiToi, datChuoi],
    );
    return <TaiKhoanContext.Provider value={value}>{children}</TaiKhoanContext.Provider>;
}

export function useTaiKhoan(): TaiKhoan {
    return useContext(TaiKhoanContext);
}
