import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useReducer, useSyncExternalStore, type ReactNode } from 'react';
import { ngonNgu } from '../i18n';
import { MAY_TOI, useKhopMan } from '../lib/khopMan';

/** auto (đợt 27h): theo cài đặt sáng tối của máy. */
export type Theme = 'light' | 'dark' | 'auto';
export type FontSize = 'sm' | 'md' | 'lg';
export type Season = 'auto' | 'spring' | 'summer' | 'autumn' | 'winter';
export type Lang = 'vi' | 'en' | 'zh';
const LANGS: readonly Lang[] = ['vi', 'en', 'zh'];
export type NewCount = 10 | 20 | 30 | 50 | 100 | 'all';
/** Số thẻ ôn tối đa mỗi ngày; 0 = không giới hạn (G3 tuần 5). */
export type ReviewLimit = 0 | 50 | 100 | 200;

export type Settings = {
    theme: Theme;
    fontSize: FontSize;
    season: Season;
    langs: Record<Lang, boolean>;
    newPerSession: NewCount;
    /** G3 tuần 5: trợ năng (lưu cả trên trình duyệt), ngày học trong tuần (1 = thứ Hai … 7 = Chủ nhật), giới hạn ôn. */
    highContrast: boolean;
    reducedMotion: boolean;
    studyDays: number[];
    reviewLimit: ReviewLimit;
    /** G3 tuần 7: mục tiêu mỗi ngày (số thẻ chấm), 5–500; máy chủ lưu ở user_settings.daily_goal. */
    dailyGoal: number;
};

// Tiến độ học, xu, sổ tay nằm ở máy chủ; ở đây chỉ còn cài đặt (đồng bộ theo tài khoản trong taiKhoan.tsx).
type State = {
    settings: Settings;
};

type Action = { type: 'settings'; patch: Partial<Settings> };

export const SETTINGS_KEY = 'lernbuch.caidat.v1';

export const defaultSettings: Settings = {
    theme: 'light',
    fontSize: 'md',
    season: 'auto',
    langs: { vi: true, en: true, zh: true },
    newPerSession: 10,
    highContrast: false,
    reducedMotion: false,
    studyDays: [1, 2, 3, 4, 5, 6, 7],
    reviewLimit: 0,
    dailyGoal: 20,
};

const THEMES: readonly Theme[] = ['light', 'dark', 'auto'];
const FONT_SIZES: readonly FontSize[] = ['sm', 'md', 'lg'];
const SEASONS: readonly Season[] = ['auto', 'spring', 'summer', 'autumn', 'winter'];
export const NEW_COUNTS: readonly NewCount[] = [10, 20, 30, 50, 100, 'all'];
export const REVIEW_LIMITS: readonly ReviewLimit[] = [50, 100, 200, 0];
/** Lựa chọn mục tiêu ngày ở Cài đặt (máy chủ nhận mọi số 5–500). */
export const DAILY_GOALS: readonly number[] = [10, 20, 30, 50, 100];
const mucTieuHopLe = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 5 && v <= 500;

/** Ngày học hợp lệ: số nguyên 1–7, không trùng, xếp tăng, ít nhất một ngày; sai thì mọi ngày. */
export function sanitizeStudyDays(v: unknown): number[] {
    if (!Array.isArray(v)) return [...defaultSettings.studyDays];
    const ngay = [...new Set(v.filter((x): x is number => Number.isInteger(x) && x >= 1 && x <= 7))].sort((a, b) => a - b);
    return ngay.length > 0 ? ngay : [...defaultSettings.studyDays];
}

const pick = <T,>(v: unknown, allowed: readonly T[], fallback: T): T => ((allowed as readonly unknown[]).includes(v) ? (v as T) : fallback);

/** Lấy cài đặt đã lưu, bỏ mọi giá trị lạ (bản cũ, sửa tay, hỏng) về mặc định. */
export function sanitizeSettings(raw: unknown): Settings {
    const s = raw !== null && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
    const langs = s.langs !== null && typeof s.langs === 'object' ? (s.langs as Record<string, unknown>) : {};
    const lang = (k: Lang) => (typeof langs[k] === 'boolean' ? (langs[k] as boolean) : defaultSettings.langs[k]);
    return {
        theme: pick(s.theme, THEMES, defaultSettings.theme),
        fontSize: pick(s.fontSize, FONT_SIZES, defaultSettings.fontSize),
        season: pick(s.season, SEASONS, defaultSettings.season),
        langs: { vi: lang('vi'), en: lang('en'), zh: lang('zh') },
        newPerSession: pick(s.newPerSession, NEW_COUNTS, defaultSettings.newPerSession),
        highContrast: typeof s.highContrast === 'boolean' ? s.highContrast : false,
        reducedMotion: typeof s.reducedMotion === 'boolean' ? s.reducedMotion : false,
        studyDays: sanitizeStudyDays(s.studyDays),
        reviewLimit: pick(s.reviewLimit, REVIEW_LIMITS, defaultSettings.reviewLimit),
        dailyGoal: mucTieuHopLe(s.dailyGoal) ? s.dailyGoal : defaultSettings.dailyGoal,
    };
}

// Cài đặt nhớ cả trên trình duyệt, để mở app là có giao diện đúng ngay trước khi tải xong tài khoản.
export function loadSettings(): Settings {
    try {
        const raw = window.localStorage.getItem(SETTINGS_KEY);
        return raw ? sanitizeSettings(JSON.parse(raw)) : macDinhTheoTieng();
    } catch {
        return macDinhTheoTieng();
    }
}

/**
 * Mặc định của máy chưa lưu cài đặt: nghĩa và bản dịch chỉ hiện bằng tiếng giao diện (người dùng 27/12/2026; máy chủ làm cùng luật ở
 * UserSetting::macDinh). Muốn thêm tiếng khác thì bật ở Cài đặt.
 */
export function macDinhTheoTieng(ma: string = ngonNgu()): Settings {
    return { ...defaultSettings, langs: { vi: ma === 'vi', en: ma !== 'vi', zh: false } };
}

/**
 * Đổi tiếng giao diện thì trang tải lại: máy đang chỉ bật đúng tiếng cũ thì ghi sẵn tiếng mới, để lần vẽ đầu không hiện nghĩa bằng tiếng
 * cũ trong lúc chờ hồ sơ. Người học đã tự chọn thêm bớt tiếng thì để yên.
 */
export function doiTiengNghia(cu: string, moi: string) {
    try {
        const raw = window.localStorage.getItem(SETTINGS_KEY);
        if (!raw) return;
        const s = sanitizeSettings(JSON.parse(raw));
        const theoCu = macDinhTheoTieng(cu).langs;
        if (LANGS.some((l) => s.langs[l] !== theoCu[l])) return;
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...s, langs: macDinhTheoTieng(moi).langs }));
    } catch {
        // trình duyệt chặn lưu hay bản lưu hỏng: hồ sơ tải xong thì đúng lại
    }
}

/** Trình duyệt có cho lưu không (chế độ riêng tư hoặc chặn cookie thì không). */
export function canPersist(): boolean {
    try {
        const key = 'lernbuch.thu-luu';
        window.localStorage.setItem(key, '1');
        window.localStorage.removeItem(key);
        return true;
    } catch {
        return false;
    }
}

// G3 tuần 9: tự tải chủ đề để học khi mất mạng. Chỉ lưu trên máy này (không đồng bộ theo tài khoản: máy nào tải là việc của máy đó).
export const KHOA_TU_TAI = 'lernbuch.tu-tai-chu-de';
const ngheTuTai = new Set<() => void>();

/** Công tắc tự tải chủ đề (mặc định bật). */
export function tuTaiChuDe(): boolean {
    try {
        return window.localStorage.getItem(KHOA_TU_TAI) !== '0';
    } catch {
        return true;
    }
}

export function datTuTaiChuDe(bat: boolean): void {
    try {
        if (bat) window.localStorage.removeItem(KHOA_TU_TAI);
        else window.localStorage.setItem(KHOA_TU_TAI, '0');
    } catch {
        // chế độ riêng tư: chỉ đổi trong lần mở này thì không được, giữ mặc định
    }
    ngheTuTai.forEach((f) => f());
}

export function useTuTaiChuDe(): [boolean, (bat: boolean) => void] {
    const bat = useSyncExternalStore(
        (f) => {
            ngheTuTai.add(f);
            return () => ngheTuTai.delete(f);
        },
        tuTaiChuDe,
        () => true,
    );
    return [bat, datTuTaiChuDe];
}

function saveSettings(s: Settings) {
    try {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(s));
    } catch {
        // chế độ riêng tư hoặc hết chỗ: bỏ qua, chỉ mất phần nhớ cài đặt
    }
}

export function reducer(state: State, action: Action): State {
    switch (action.type) {
        case 'settings':
            return { ...state, settings: { ...state.settings, ...action.patch } };
        default:
            return state;
    }
}

export function initialState(settings: Settings = defaultSettings): State {
    return { settings };
}

/** Có nên giảm chuyển động không: bật trong Cài đặt, hoặc máy yêu cầu. */
export function giamChuyenDong(): boolean {
    if (document.documentElement.dataset.motion === 'reduce') return true;
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function seasonOf(date: Date): Exclude<Season, 'auto'> {
    const m = date.getMonth() + 1;
    if (m >= 3 && m <= 5) return 'spring';
    if (m >= 6 && m <= 8) return 'summer';
    if (m >= 9 && m <= 11) return 'autumn';
    return 'winter';
}

type Store = State & { dispatch: (a: Action) => void; season: Exclude<Season, 'auto'> };

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children, initial }: { children: ReactNode; initial?: State }) {
    const [state, dispatch] = useReducer(reducer, initial, (init) => init ?? initialState(loadSettings()));
    const season = state.settings.season === 'auto' ? seasonOf(new Date()) : state.settings.season;
    const mayToi = useKhopMan(MAY_TOI);

    // Áp giao diện ngay lúc vẽ (không chờ sau khi vẽ), để không chớp một khung hình giao diện cũ
    useLayoutEffect(() => {
        const html = document.documentElement;
        html.dataset.theme = state.settings.theme === 'auto' ? (mayToi ? 'dark' : 'light') : state.settings.theme;
        html.dataset.fontSize = state.settings.fontSize;
        html.dataset.season = season;
        // Tắt thì bỏ hẳn thuộc tính (CSS chỉ đọc khi có): tương phản cao, giảm chuyển động (G3 tuần 5)
        if (state.settings.highContrast) html.dataset.contrast = 'high';
        else delete html.dataset.contrast;
        if (state.settings.reducedMotion) html.dataset.motion = 'reduce';
        else delete html.dataset.motion;
    }, [state.settings, season, mayToi]);

    useEffect(() => {
        saveSettings(state.settings);
    }, [state.settings]);

    const value = useMemo(() => ({ ...state, dispatch, season }), [state, season]);
    return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
    const store = useContext(StoreContext);
    if (!store) throw new Error('useStore cần nằm trong StoreProvider');
    return store;
}
