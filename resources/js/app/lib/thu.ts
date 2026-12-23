import { ngonNgu } from '../i18n';

/** Tên thứ trong tuần theo tiếng giao diện (1 = thứ Hai … 7 = Chủ nhật, như study_days của máy chủ); 7/12/2026 là thứ Hai. narrow: "T2". */
export function tenThu(thu: number, kieu: 'narrow' | 'short' | 'long'): string {
    return new Intl.DateTimeFormat(ngonNgu(), { weekday: kieu, timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 11, 6 + thu)));
}
