// G3 tuần 9: việc ghi nhỏ khi mất mạng (đánh sao, ghi chú, tạm ngưng thẻ, đánh dấu đã đọc). Gọi máy chủ hỏng vì mạng thì
// cất vào hàng chờ trên máy (localStorage) rồi tự gửi khi có mạng; màn hình giữ trạng thái vừa bấm.
// Cùng đường dẫn thì gộp thân (cái sau đè cái trước theo từng khoá). Máy chủ từ chối hẳn (4xx) thì bỏ việc đó.
import { useSyncExternalStore } from 'react';
import { api, LoiApi } from './api';
import { quenDaTai } from './useApi';

export const KHOA_GHI_SAU = 'lernbuch.ghi-sau';
/** Tối đa số việc chờ; đầy thì bỏ việc cũ nhất. */
export const GHI_SAU_TOI_DA = 200;

export type ViecGhi = { duong: string; than: Record<string, unknown>; luc: number };

const nguoiNghe = new Set<() => void>();
let soCho = -1;

function doc(): ViecGhi[] {
    try {
        const v: unknown = JSON.parse(window.localStorage.getItem(KHOA_GHI_SAU) ?? '[]');
        return Array.isArray(v) ? (v as ViecGhi[]).filter((x) => x && typeof x.duong === 'string' && x.than && typeof x.than === 'object') : [];
    } catch {
        return [];
    }
}

function ghi(ds: ViecGhi[]): void {
    try {
        if (ds.length > 0) window.localStorage.setItem(KHOA_GHI_SAU, JSON.stringify(ds));
        else window.localStorage.removeItem(KHOA_GHI_SAU);
    } catch {
        // trình duyệt chặn lưu: việc này mất khi tải lại trang
    }
    soCho = ds.length;
    nguoiNghe.forEach((f) => f());
}

/** Cất một việc (gộp với việc cùng đường dẫn). */
export function cat(duong: string, than: Record<string, unknown>): void {
    const ds = doc();
    const cu = ds.findIndex((v) => v.duong === duong);
    if (cu >= 0) {
        const goc = ds[cu];
        ds.splice(cu, 1);
        ds.push({ duong, than: { ...goc.than, ...than }, luc: Date.now() });
    } else {
        ds.push({ duong, than, luc: Date.now() });
    }
    ghi(ds.slice(-GHI_SAU_TOI_DA));
}

/** Gọi PUT; hỏng vì mạng thì cất vào hàng chờ và trả 'cho'. Lỗi khác ném ra như api.sua. */
export async function suaHoacCho<T>(duong: string, than: Record<string, unknown>): Promise<T | 'cho'> {
    try {
        return await api.sua<T>(duong, than);
    } catch (e) {
        if (e instanceof LoiApi && e.trangThai === 0) {
            cat(duong, than);
            return 'cho';
        }
        throw e;
    }
}

let dangGui: Promise<void> | null = null;

/** Gửi hàng chờ theo thứ tự. Mất mạng, 401, 5xx: dừng, giữ lại. 4xx khác: bỏ việc đó, gửi tiếp. */
export function guiGhiSau(): Promise<void> {
    if (dangGui) return dangGui;
    const lan = (async () => {
        let daGui = 0;
        try {
            for (;;) {
                const ds = doc();
                const v = ds[0];
                if (!v) break;
                try {
                    await api.sua(v.duong, v.than);
                    daGui++;
                } catch (e) {
                    const s = e instanceof LoiApi ? e.trangThai : 0;
                    if (s === 0 || s === 401 || s >= 500) break;
                }
                // Bỏ đúng việc vừa xử lý (trong lúc gửi có thể đã cất thêm việc khác)
                const sau = doc();
                const i = sau.findIndex((x) => x.duong === v.duong && x.luc === v.luc);
                if (i >= 0) sau.splice(i, 1);
                ghi(sau);
            }
        } finally {
            if (daGui > 0) quenDaTai();
        }
    })();
    // Hàng chờ rỗng thì lượt trên xong ngay (đồng bộ): xoá dấu "đang gửi" sau khi gán, không trong finally
    dangGui = lan;
    const xong = () => {
        if (dangGui === lan) dangGui = null;
    };
    lan.then(xong, xong);
    return lan;
}

export const soGhiCho = (): number => (soCho >= 0 ? soCho : (soCho = doc().length));

function ngheDoi(f: () => void): () => void {
    nguoiNghe.add(f);
    return () => nguoiNghe.delete(f);
}

/** Số việc đang chờ gửi. */
export function useGhiSau(): number {
    return useSyncExternalStore(ngheDoi, soGhiCho, () => 0);
}

let daBatDau = false;

/** Mở app: gửi việc còn chờ; có mạng lại thì gửi. Gọi một lần. */
export function batDauGhiSau(): void {
    if (daBatDau) return;
    daBatDau = true;
    void guiGhiSau();
    window.addEventListener('online', () => void guiGhiSau());
}

/** Đăng xuất: bỏ hết việc chờ. */
export function boGhiSau(): void {
    ghi([]);
}

/** Chỉ dùng trong test. */
export function datLaiGhiSauChoTest(): void {
    try {
        window.localStorage.removeItem(KHOA_GHI_SAU);
    } catch {
        // bỏ qua
    }
    soCho = -1;
    dangGui = null;
}
