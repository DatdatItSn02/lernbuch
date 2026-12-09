// G4 tuần 2: ba thành phần dùng chung cho gói: dấu khoá, khối "thuộc gói Premium", dòng mời nâng cấp khi hết lượt.
import { Lock } from 'lucide-react';
import { Link } from 'react-router';
import { t, type Khoa } from '../i18n';
import type { LoiApi } from '../lib/api';
import { gioMoi, laFree, LOAI_KHOA, MA_HAN_MUC } from '../lib/goi';
import { useTaiKhoan } from '../state/taiKhoan';

const NUT_VIEN =
    'mt-3 inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken';

/** Dấu khoá đặt sau tên một mục thuộc gói Premium; trình đọc màn hình đọc "Thuộc gói Premium". */
export function DauKhoa({ className = '' }: { className?: string }) {
    return (
        <span className={`inline-flex items-center align-middle text-ink-2 ${className}`}>
            <Lock size={16} aria-hidden="true" />
            <span className="sr-only">{t('goi.khoa')}</span>
        </span>
    );
}

/** Khối thay cho lỗi khi mở nội dung khoá (403 can_goi). */
export function CanGoi({ kind, className = '' }: { kind: string; className?: string }) {
    const loai = (LOAI_KHOA as readonly string[]).includes(kind) ? kind : 'khac';
    return (
        <div role="status" className={`py-8 ${className}`}>
            <p className="font-semibold">{t(`goi.can.${loai}` as Khoa)}</p>
            <p className="mt-1 text-ink-2">{t('goi.canGiaiThich')}</p>
            <Link to={`/goi?vi=${encodeURIComponent(loai === 'khac' ? '' : loai)}`} className={NUT_VIEN}>
                {t('goi.xemGoi')}
            </Link>
        </div>
    );
}

/** Dòng mời nâng cấp dưới thông báo hết lượt: chỉ với người dùng gói Free và mã lỗi hết lượt. */
export function MoiNangCap({ loi, hienGio = true }: { loi: LoiApi | null | undefined; hienGio?: boolean }) {
    const { toi } = useTaiKhoan();
    const quyenLoi = loi?.ma ? MA_HAN_MUC[loi.ma] : undefined;
    if (!loi || !quyenLoi || !laFree(toi)) return null;
    const resetAt = typeof loi.than.reset_at === 'number' ? loi.than.reset_at : null;
    return (
        <p className="mt-1 text-ink-2">
            {hienGio && resetAt !== null && <>{t('ai.coLuotMoiLuc', { gio: gioMoi(resetAt, toi?.timezone) })} </>}
            <Link to={`/goi?vi=${quyenLoi}`} className="font-semibold text-ink underline underline-offset-2">
                {t('goi.nangCapDeThem')}
            </Link>
        </p>
    );
}

/** Thay cho nút tải về máy khi gói không có học offline. */
export function OfflineCanGoi({ className = '' }: { className?: string }) {
    return (
        <p className={`text-label text-ink-2 ${className}`}>
            {t('goi.offlineCanGoi')}{' '}
            <Link to="/goi?vi=offline" className="font-semibold text-ink underline underline-offset-2">
                {t('goi.xemGoi')}
            </Link>
        </p>
    );
}
