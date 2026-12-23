// Ngày, giờ theo múi giờ của người học (không theo giờ của máy). Múi giờ lạ thì dùng giờ của máy.

/** Giờ hiện tại, 0–23. */
export function gioO(muiGio: string, luc: Date = new Date()): number {
    try {
        return Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: muiGio }).format(luc));
    } catch {
        return luc.getHours();
    }
}

/** Ngày hiện tại, dạng 2026-12-23. */
export function ngayO(muiGio: string, luc: Date = new Date()): string {
    try {
        return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: muiGio }).format(luc);
    } catch {
        return new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(luc);
    }
}

/** Lời chào tiếng Đức theo giờ: 4 tới trước 11 giờ sáng, 11 tới trước 18 giờ, còn lại buổi tối. */
export const loiChao = (gio: number): string => (gio >= 4 && gio < 11 ? 'Guten Morgen' : gio >= 11 && gio < 18 ? 'Guten Tag' : 'Guten Abend');
