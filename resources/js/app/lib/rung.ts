// Giao diện L, đợt 27k: rung nhẹ khi chạm. Chỉ máy có navigator.vibrate (Android); Safari trên iPhone không có, khi đó hàm này
// không làm gì và phản hồi chỉ còn bằng hình. Công tắc "Rung khi chạm" ở Cài đặt lưu trên từng máy vì rung là việc của máy.

const KHOA = 'lb-rung';

/** Mẫu rung theo việc, tính bằng ms: rung, nghỉ, rung… */
const MAU = {
    cham: 8,
    chon: 12,
    mo: [6, 30, 10],
    dung: [10, 40, 12],
    sai: 30,
    xong: [12, 60, 24],
    xongLon: [12, 60, 12, 60, 24],
} as const;

export type KieuRung = keyof typeof MAU;

/** Máy này rung được không (trình duyệt có hàm rung). */
export const coRung = (): boolean => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';

/** Người dùng có đang bật rung không (mặc định bật). */
export function batRung(): boolean {
    try {
        return window.localStorage.getItem(KHOA) !== '0';
    } catch {
        return true;
    }
}

export function datRung(bat: boolean): void {
    try {
        if (bat) window.localStorage.removeItem(KHOA);
        else window.localStorage.setItem(KHOA, '0');
    } catch {
        // Trình duyệt chặn lưu: công tắc chỉ có tác dụng tới khi tải lại trang
    }
}

/** Kiểu nhẹ: nhường chỗ khi cùng một lần chạm đã rung kiểu khác, vì lệnh rung sau cắt ngang lệnh trước. */
const NHE: readonly KieuRung[] = ['cham', 'chon'];
const MS_CUNG_LAN_CHAM = 80;
let lucRung = -Infinity;

/** Rung theo việc vừa làm. Chưa có thao tác nào trên trang thì trình duyệt chặn (và báo lỗi ở console), nên không gọi. */
export function rung(kieu: KieuRung): void {
    if (!coRung() || !batRung()) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    const gio = performance.now();
    if (NHE.includes(kieu) && gio - lucRung < MS_CUNG_LAN_CHAM) return;
    lucRung = gio;
    try {
        const m = MAU[kieu];
        navigator.vibrate(typeof m === 'number' ? m : [...m]);
    } catch {
        // Không rung được thì thôi, không ảnh hưởng việc đang làm
    }
}

/** Phần tử "chọn": ô chọn, công tắc, tab, nút bật tắt. */
const CHON = 'input[type="radio"], input[type="checkbox"], [role="tab"], [role="radio"], [role="switch"], button[aria-pressed]';

/** Chọn một thứ thì rung, cho mọi màn. Nút đã tự rung kiểu khác (nút sao, đáp án) thì kiểu 'chon' ở đây tự nhường (xem NHE). */
function khiChon(e: Event): void {
    const o = e.target instanceof Element ? e.target.closest(CHON) : null;
    if (o) rung('chon');
}

/**
 * Lắng nghe chung cho cả app, gọi một lần khi mở app. Trả hàm gỡ (dùng trong test).
 * Trình nghe touchstart rỗng để Safari trên iPhone áp trạng thái :active (lún xuống) ngay khi chạm.
 */
export function batDauCamGiac(): () => void {
    const rong = () => {};
    document.addEventListener('touchstart', rong, { passive: true });
    document.addEventListener('click', khiChon);
    return () => {
        document.removeEventListener('touchstart', rong);
        document.removeEventListener('click', khiChon);
    };
}
