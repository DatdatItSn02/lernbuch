import type { NgayHoc } from './hoc';

// Phiếu chuỗi ngày học (giao diện L, đợt 27): bảy ô của tuần này lấy từ dải ngày của /hom-nay.

/** hoc: có học; bang: giữ bằng đóng băng; nay: hôm nay chưa học; nghi: ngày nghỉ theo lịch; lo: đã qua, không học; toi: chưa tới. */
export type KieuNgay = 'hoc' | 'bang' | 'nay' | 'nghi' | 'lo' | 'toi';
export type NgayTuan = { date: string; kieu: KieuNgay };

const MOT_NGAY = 86_400_000;

function kieuCua(x: NgayHoc | undefined, truocNay: boolean): KieuNgay {
    if (x === undefined) return truocNay ? 'lo' : 'toi';
    if (x.kind === 'future') return 'toi';
    if (x.count > 0) return 'hoc';
    if (x.frozen) return 'bang';
    if (x.kind === 'today') return 'nay';
    return x.rest ? 'nghi' : 'lo';
}

/** Thứ Hai tới Chủ nhật của tuần có ngày homNay (YYYY-MM-DD, máy chủ đã tính theo múi giờ người học). */
export function tuanNay(homNay: string, days: NgayHoc[]): NgayTuan[] {
    const [y, m, d] = homNay.split('-').map(Number);
    const goc = Date.UTC(y, m - 1, d);
    const thu = (new Date(goc).getUTCDay() + 6) % 7;
    return Array.from({ length: 7 }, (_, i) => {
        const date = new Date(goc + (i - thu) * MOT_NGAY).toISOString().slice(0, 10);
        return { date, kieu: kieuCua(days.find((x) => x.date === date), i < thu) };
    });
}
