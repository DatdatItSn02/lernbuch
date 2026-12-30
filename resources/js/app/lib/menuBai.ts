/** Menu các bước của trình học trên máy tính (người dùng 30/12, giống menu YouTube): mở, thu nhỏ, ẩn. Nhớ trên từng máy. */
export type KieuMenu = 'mo' | 'nho' | 'an';

const KHOA = 'lernbuch-menu-bai';
const KE: Record<KieuMenu, KieuMenu> = { mo: 'nho', nho: 'an', an: 'mo' };

export const menuKe = (k: KieuMenu): KieuMenu => KE[k];

export function docMenu(): KieuMenu {
    try {
        const k = window.localStorage.getItem(KHOA);
        return k === 'nho' || k === 'an' ? k : 'mo';
    } catch {
        return 'mo';
    }
}

export function ghiMenu(k: KieuMenu): void {
    try {
        window.localStorage.setItem(KHOA, k);
    } catch {
        // Trình duyệt chặn lưu: menu vẫn đổi trong lần mở này
    }
}
