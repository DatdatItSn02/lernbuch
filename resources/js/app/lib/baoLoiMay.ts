// Sổ lỗi phía app (G3 tuần 9): lỗi JavaScript chưa ai bắt gửi về máy chủ (POST /loi-may), để nhân viên thấy ở Sổ lỗi.
// Chỉ gửi thông điệp, ngăn xếp và đường dẫn trang (không chuỗi truy vấn, không nội dung ô nhập). Bỏ lỗi mạng, lỗi API
// (máy chủ đã tự ghi), lỗi từ tiện ích trình duyệt và lỗi lúc mất mạng.
import { api, LoiApi } from './api';

export type LoaiLoi = 'error' | 'promise' | 'react';

/** Mỗi lần tải trang gửi tối đa ngần này lỗi. */
export const BAO_TOI_DA = 5;

const BO_QUA = /ResizeObserver loop|Script error|Failed to fetch|Load failed|NetworkError|dynamically imported module|Loading chunk/i;

let daGui = 0;
const daBao = new Set<string>();

function thongDiep(loi: unknown): string {
    if (loi instanceof Error) return `${loi.name && loi.name !== 'Error' ? `${loi.name}: ` : ''}${loi.message}`;
    if (typeof loi === 'string') return loi;
    try {
        return JSON.stringify(loi) ?? String(loi);
    } catch {
        return String(loi);
    }
}

/** Lỗi tải chunk (bản build cũ sau khi deploy): RanhGioiLoi tự tải lại trang một lần. */
export const laLoiTaiChunk = (loi: unknown): boolean => /dynamically imported module|Loading chunk|Importing a module script failed/i.test(thongDiep(loi));

/** Gửi một lỗi về Sổ lỗi. Không ném; lỗi khi gửi thì bỏ qua. Trả true khi đã gửi. */
export function baoLoiMay(loi: unknown, kind: LoaiLoi, them?: string | null): boolean {
    if (loi instanceof LoiApi) return false;
    if (loi instanceof Error && loi.name === 'AbortError') return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    const message = thongDiep(loi).slice(0, 1000).trim();
    const stack = [loi instanceof Error ? loi.stack : null, them].filter(Boolean).join('\n').slice(0, 16000);
    if (!message || BO_QUA.test(message) || stack.includes('-extension://')) return false;
    if (daGui >= BAO_TOI_DA || daBao.has(message)) return false;
    daGui++;
    daBao.add(message);
    const path = window.location.pathname.startsWith('/app') ? window.location.pathname.slice(0, 255) : null;
    void api
        .gui('/loi-may', {
            kind,
            message,
            ...(stack ? { stack } : {}),
            ...(path ? { path } : {}),
        })
        .catch(() => {});
    return true;
}

let daBatDau = false;

/** Mở app: nghe lỗi chưa ai bắt của window. Gọi một lần. */
export function batDauBaoLoiMay(): void {
    if (daBatDau) return;
    daBatDau = true;
    window.addEventListener('error', (e) => void baoLoiMay(e.error ?? e.message, 'error'));
    window.addEventListener('unhandledrejection', (e) => void baoLoiMay(e.reason, 'promise'));
}

/** Chỉ dùng trong test. */
export function datLaiBaoLoiChoTest(): void {
    daGui = 0;
    daBao.clear();
}
