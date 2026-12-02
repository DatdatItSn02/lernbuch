// Chữ giao diện của app học. Bản tiếng Việt (vi.ts) là bản gốc và đầy đủ; bản tiếng Anh (en.ts) tải lười bằng taiNgonNgu().
// Chỗ nào thiếu thì hiện tiếng Việt, không bao giờ hiện mã khoá.
// Ngôn ngữ lấy từ cookie ngon_ngu (máy chủ ghi theo tài khoản hoặc lựa chọn của khách), rồi tới <html lang>; đổi ngôn ngữ thì tải lại trang.
import { vi } from './vi';

type ChuoiHoa<T> = { [K in keyof T]: T[K] extends string ? string : ChuoiHoa<T[K]> };
type MotPhan<T> = { [K in keyof T]?: T[K] extends string ? string : MotPhan<T[K]> };
type DuongDan<T, P extends string = ''> = {
    [K in keyof T & string]: T[K] extends string ? `${P}${K}` : DuongDan<T[K], `${P}${K}.`>;
}[keyof T & string];

export type TuDien = ChuoiHoa<typeof vi>;
export type BanDich = MotPhan<TuDien>;
export type Khoa = DuongDan<TuDien>;
export type ThamSo = Record<string, string | number>;

const GOC = 'vi';
const banDich: Record<string, BanDich> = { [GOC]: vi };
let hienTai = GOC;

export function themBanDich(ma: string, ban: BanDich): void {
    banDich[ma] = ban;
}

/** Đặt ngôn ngữ giao diện (mã như 'vi', 'en', 'zh-TW'); chưa có bản dịch thì chữ vẫn hiện tiếng Việt. */
export function datNgonNgu(ma: string | null | undefined): void {
    hienTai = (ma || GOC).toLowerCase();
}

export function ngonNgu(): string {
    return hienTai;
}

function lay(ban: BanDich | undefined, khoa: string): string | undefined {
    let nut: unknown = ban;
    for (const phan of khoa.split('.')) {
        if (nut === null || typeof nut !== 'object') return undefined;
        nut = (nut as Record<string, unknown>)[phan];
    }
    return typeof nut === 'string' ? nut : undefined;
}

/** Chuỗi có số nhiều 'một||nhiều': n = 1 lấy vế trước, còn lại vế sau. Không có tham số n kiểu số thì lấy vế sau. */
function chonSoNhieu(chuoi: string, thamSo?: ThamSo): string {
    const vach = chuoi.indexOf('||');
    if (vach < 0) return chuoi;
    // n thường đã qua so() nên là chữ: '1' cũng là số ít
    return thamSo !== undefined && String(thamSo.n) === '1' ? chuoi.slice(0, vach) : chuoi.slice(vach + 2);
}

/** Bản dịch của ngôn ngữ hiện tại; mã vùng (zh-TW) thiếu thì thử mã chung (zh), rồi tới tiếng Việt. */
export function t(khoa: Khoa, thamSo?: ThamSo): string {
    const chuoi = chonSoNhieu(lay(banDich[hienTai], khoa) ?? lay(banDich[hienTai.split('-')[0]], khoa) ?? lay(vi, khoa) ?? khoa, thamSo);
    if (!thamSo) return chuoi;
    return chuoi.replace(/\{(\w+)\}/g, (nguyen, ten: string) => (ten in thamSo ? String(thamSo[ten]) : nguyen));
}

/** Các tiếng có từ điển (cùng danh sách với config app.ngon_ngu_giao_dien của máy chủ). */
export const CAC_NGON_NGU = ['en', 'vi'] as const;
export type MaNgonNgu = (typeof CAC_NGON_NGU)[number];
export const laMaNgonNgu = (ma: unknown): ma is MaNgonNgu => typeof ma === 'string' && (CAC_NGON_NGU as readonly string[]).includes(ma);

/** Tiếng của trang: cookie ngon_ngu hợp lệ, rồi <html lang>; lạ thì tiếng Việt. */
export function maTrang(cookie: string = document.cookie, lang: string = document.documentElement.lang): MaNgonNgu {
    const m = /(?:^|;\s*)ngon_ngu=([^;]*)/.exec(cookie);
    const tuCookie = m ? decodeURIComponent(m[1]) : null;
    if (laMaNgonNgu(tuCookie)) return tuCookie;
    const tuTrang = lang.toLowerCase().split('-')[0];
    return laMaNgonNgu(tuTrang) ? tuTrang : GOC;
}

/** Ghi cookie ngon_ngu giống máy chủ (NgonNgu::cookie): một năm, cả trang, không mã hoá. */
export function ghiCookieNgonNgu(ma: MaNgonNgu): void {
    document.cookie = `ngon_ngu=${ma}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}

/** Đặt tiếng của trang trước khi vẽ: tiếng Anh thì tải từ điển (gói riêng), rồi đặt lại <html lang>. */
export async function taiNgonNgu(ma: MaNgonNgu = maTrang()): Promise<MaNgonNgu> {
    if (ma === 'en') {
        try {
            const { en } = await import('./en');
            themBanDich('en', en);
        } catch {
            // Không tải được từ điển (mất mạng, chưa có trong bộ nhớ đệm): hiện tiếng Việt, không chặn app
            ma = GOC;
        }
    }
    datNgonNgu(ma);
    document.documentElement.lang = ma;
    return ma;
}

/** Số viết theo ngôn ngữ giao diện (tiếng Việt: 1.234 và 1,5). */
export function so(n: number, toiDaSauDauPhay = 1): string {
    return new Intl.NumberFormat(hienTai, { maximumFractionDigits: toiDaSauDauPhay }).format(n);
}

/** Tải lại trang sau khi đổi tiếng (gom vào một chỗ để test thay được). */
export const trang = { taiLai: (): void => location.reload() };
