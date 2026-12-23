// Giao diện L, đợt 27h: sáu nhóm của trang Cài đặt; mỗi nhóm một địa chỉ /cai-dat/<mã>.
import { Bell, GraduationCap, LifeBuoy, Smartphone, SunMedium, UserRound, type LucideIcon } from 'lucide-react';
import type { Khoa } from '../../i18n';

export const NHOM = {
    'hien-thi': { ten: 'caiDat.nhomHienThi', hinh: SunMedium },
    'viec-hoc': { ten: 'caiDat.nhomViecHoc', hinh: GraduationCap },
    'nhac-hoc': { ten: 'caiDat.nhacHoc', hinh: Bell },
    'tai-khoan': { ten: 'caiDat.nhomTaiKhoan', hinh: UserRound },
    app: { ten: 'caiDat.nhomApp', hinh: Smartphone },
    'tro-giup': { ten: 'hoTro.troGiup', hinh: LifeBuoy },
} as const satisfies Record<string, { ten: Khoa; hinh: LucideIcon }>;

export type MaNhom = keyof typeof NHOM;

/**
 * Nhóm nào có gì để chỉnh với người này. Chưa tải xong tài khoản thì cứ bày đủ (đa số có tài khoản, danh sách không nhảy); khách xem
 * thử không nhắc học được; không có tài khoản (mất mạng ngay lúc mở) thì chỉ còn những gì nằm trên máy.
 */
export function cacNhom(nguoi: 'dang-tai' | 'co' | 'khach' | 'khong'): MaNhom[] {
    if (nguoi === 'khong') return ['hien-thi', 'viec-hoc', 'app'];
    return (Object.keys(NHOM) as MaNhom[]).filter((m) => nguoi !== 'khach' || m !== 'nhac-hoc');
}
