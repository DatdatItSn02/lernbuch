// G3 tuần 9: tải một chương ngữ pháp (bài học và các bộ bài của chương) về máy để dùng khi mất mạng.
// Mỗi câu trả lời của máy chủ được cất vào KHO_TAI theo đúng URL; service worker trả từ đó khi mất mạng (bài ngữ pháp,
// danh sách), còn LamBai tự đọc bộ bài từ đây (phienBoDaTai). Mục lục chương đã tải nằm ở localStorage.
import type { BaiNguPhap, CauBaiTap, DanhSachNguPhap } from './baiTap';
import { LoiApi } from './api';
import { ngonNgu } from '../i18n';

/** Kho người học chủ động tải; khớp KHO_TAI trong resources/sw/sw.js. */
export const KHO_TAI = 'lernbuch-tai-v1';
export const KHOA_CHUONG = 'lernbuch.tai.chuong';
const CUNG_LUC = 3;

export type ChuongTai = { name: string; lessons: string[]; sets: string[]; saved_at: number; lang: string };
export type TienDoChuong = { xong: number; tong: number };

const DAU = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
const coKho = () => typeof caches !== 'undefined';

export const urlNguPhap = '/api/v1/ngu-phap';
export const urlBai = (slug: string) => `/api/v1/ngu-phap/${encodeURIComponent(slug)}`;
export const urlBaiTap = '/api/v1/bai-tap';
export const urlBo = (slug: string) => `/api/v1/bai-tap/tai/${encodeURIComponent(slug)}`;

export function cacChuongTai(): Record<string, ChuongTai> {
    try {
        const v: unknown = JSON.parse(window.localStorage.getItem(KHOA_CHUONG) ?? '{}');
        return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, ChuongTai>) : {};
    } catch {
        return {};
    }
}

function ghiMucLuc(ds: Record<string, ChuongTai>): void {
    try {
        if (Object.keys(ds).length > 0) window.localStorage.setItem(KHOA_CHUONG, JSON.stringify(ds));
        else window.localStorage.removeItem(KHOA_CHUONG);
    } catch {
        // trình duyệt chặn lưu: chỉ mất mục lục
    }
}

/** Tải một URL và cất vào KHO_TAI; trả JSON. Hỏng thì ném LoiApi (0: mất mạng). */
async function layVaCat<T>(url: string, kho: Cache | null): Promise<T> {
    let r: Response;
    try {
        r = await fetch(url, { credentials: 'same-origin', headers: DAU });
    } catch {
        throw new LoiApi(0, 'mat_mang');
    }
    if (!r.ok) throw new LoiApi(r.status, null);
    if (kho) await kho.put(url, r.clone());
    return (await r.json()) as T;
}

/** Chạy các việc, tối đa CUNG_LUC việc một lúc; một việc hỏng thì cả lượt hỏng (việc đã xong vẫn giữ). */
async function chayCungLuc<T>(viec: (() => Promise<T>)[]): Promise<T[]> {
    const kq: T[] = new Array(viec.length);
    let i = 0;
    await Promise.all(
        Array.from({ length: Math.min(CUNG_LUC, viec.length) }, async () => {
            while (i < viec.length) {
                const k = i++;
                kq[k] = await viec[k]();
            }
        }),
    );
    return kq;
}

/** Tải một chương: danh sách ngữ pháp, từng bài của chương, từng bộ bài của các bài, danh sách bài tập. */
export async function taiChuong(code: string, baoTienDo: (t: TienDoChuong) => void = () => {}): Promise<ChuongTai> {
    const kho = coKho() ? await caches.open(KHO_TAI) : null;
    let xong = 0;
    let tong = 2;
    const bao = () => baoTienDo({ xong, tong });
    bao();

    const ds = await layVaCat<{ data: DanhSachNguPhap }>(urlNguPhap, kho);
    xong++;
    const bai = ds.data.lessons.filter((l) => l.chapter === code).map((l) => l.slug);
    const ten = ds.data.chapters.find((c) => c.code === code)?.name ?? code;
    tong += bai.length;
    bao();

    const cacBai = await chayCungLuc(
        bai.map((slug) => async () => {
            const b = await layVaCat<{ data: BaiNguPhap }>(urlBai(slug), kho);
            xong++;
            bao();
            return b.data;
        }),
    );
    const bo = [...new Set(cacBai.flatMap((b) => b.sets.map((s) => s.slug)))];
    tong += bo.length;
    bao();

    await chayCungLuc(
        bo.map((slug) => async () => {
            await layVaCat(urlBo(slug), kho);
            xong++;
            bao();
        }),
    );
    await layVaCat(urlBaiTap, kho);
    xong++;
    bao();

    const chuong: ChuongTai = { name: ten, lessons: bai, sets: bo, saved_at: Math.floor(Date.now() / 1000), lang: ngonNgu() };
    ghiMucLuc({ ...cacChuongTai(), [code]: chuong });
    return chuong;
}

/** Xoá một chương khỏi máy; danh sách chung chỉ xoá khi không còn chương nào. Bộ hay bài dùng chung với chương khác thì giữ. */
export async function xoaChuongTai(code: string): Promise<void> {
    const ds = cacChuongTai();
    const ch = ds[code];
    if (!ch) return;
    delete ds[code];
    ghiMucLuc(ds);
    if (!coKho()) return;
    const conLai = Object.values(ds);
    const kho = await caches.open(KHO_TAI);
    const giuBai = new Set(conLai.flatMap((c) => c.lessons));
    const giuBo = new Set(conLai.flatMap((c) => c.sets));
    const xoa = [
        ...ch.lessons.filter((s) => !giuBai.has(s)).map(urlBai),
        ...ch.sets.filter((s) => !giuBo.has(s)).map(urlBo),
        ...(conLai.length === 0 ? [urlNguPhap, urlBaiTap] : []),
    ];
    await Promise.all(xoa.map((u) => kho.delete(u)));
}

/** Xoá mọi chương đã tải (Cài đặt, đăng xuất). */
export async function xoaHetChuong(): Promise<void> {
    ghiMucLuc({});
    if (coKho()) await caches.delete(KHO_TAI).catch(() => false);
}

function tron<T>(ds: T[]): T[] {
    const a = [...ds];
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

/**
 * Phiên làm bài từ các bộ đã tải (khi mất mạng). Theo thứ tự: nối các bộ theo thứ tự đã chọn, lấy hết. Không theo thứ tự:
 * xáo rồi lấy n câu (không ưu tiên câu đang sai như máy chủ, vì máy không có thống kê). Thiếu một bộ thì null.
 */
export async function phienBoDaTai(bo: string[], n: number, thuTu: boolean): Promise<CauBaiTap[] | null> {
    if (!coKho() || bo.length === 0) return null;
    const kho = await caches.open(KHO_TAI);
    const tatCa: CauBaiTap[] = [];
    for (const slug of bo) {
        const r = await kho.match(urlBo(slug), { ignoreVary: true });
        if (!r) return null;
        const json = (await r.json().catch(() => null)) as { data?: CauBaiTap[] } | null;
        if (!json || !Array.isArray(json.data)) return null;
        tatCa.push(...json.data);
    }
    return thuTu ? tatCa : tron(tatCa).slice(0, Math.max(1, n));
}
