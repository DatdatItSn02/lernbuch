// G4 tuần 2: ba thành phần dùng chung cho gói: dấu khoá, khối "thuộc gói Premium", dòng mời nâng cấp khi hết lượt.
import { Lock } from 'lucide-react';
import { Link } from 'react-router';
import { t, type Khoa } from '../i18n';
import type { LoiApi } from '../lib/api';
import { bia, duongBia } from '../lib/bia';
import { giaThangThapNhat } from '../lib/giaGoi';
import { gioMoi, khoangCap, laFree, LOAI_KHOA, MA_HAN_MUC, type BangGoi } from '../lib/goi';
import { useApi } from '../lib/useApi';
import { giaTien } from '../lib/tien';
import { useTaiKhoan } from '../state/taiKhoan';

const NUT_NHAN =
    'mt-4 inline-flex min-h-11 items-center gap-2 rounded-md bg-nhan px-5 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong';

/** Dấu khoá đặt sau tên một mục thuộc gói Premium; trình đọc màn hình đọc "Thuộc gói Premium". */
export function DauKhoa({ className = '' }: { className?: string }) {
    return (
        <span className={`inline-flex items-center align-middle text-ink-2 ${className}`}>
            <Lock size={16} aria-hidden="true" />
            <span className="sr-only">{t('goi.khoa')}</span>
        </span>
    );
}

/**
 * Khối thay cho lỗi khi mở nội dung khoá (403 can_goi). Giao diện L, đợt 17a: ảnh nhỏ, tiêu đề, giá mỗi tháng thấp nhất của
 * các kỳ đang bán (GET /goi; lỗi hay chưa bán thì không có dòng giá), một nút chính tới màn Gói.
 */
export function CanGoi({ kind, className = '' }: { kind: string; className?: string }) {
    const loai = (LOAI_KHOA as readonly string[]).includes(kind) ? kind : 'khac';
    const { duLieu } = useApi<{ data: BangGoi }>('/goi');
    const gia = duLieu ? giaThangThapNhat(duLieu.data.offers ?? []) : null;
    const { toi } = useTaiKhoan();
    // Gói Free mở cấp nào: theo bảng gói; chưa tải xong thì theo gói của chính người này (khối này chỉ hiện với người gói Free)
    const cap = khoangCap(duLieu?.data.compare?.free.entitlements.levels ?? toi?.plan?.entitlements.levels);
    const b = bia('dinh-nui');
    return (
        <div role="status" data-can-goi className={`py-8 ${className}`}>
            {b && (
                <span aria-hidden="true" style={{ backgroundColor: b.mau }} className="relative mb-4 block h-28 max-w-sm overflow-hidden rounded-md">
                    <img src={duongBia(b.ten, 600)} alt="" loading="lazy" className="size-full object-cover" style={{ objectPosition: `${b.focus[0]}% ${b.focus[1]}%` }} />
                </span>
            )}
            <p className="font-display text-title font-bold">{t(`goi.can.${loai}` as Khoa)}</p>
            {gia !== null && (
                <p data-gia-thang className="mt-1 font-semibold">
                    {t('goi.tuMoiThang', { gia: giaTien(gia) })}
                </p>
            )}
            {cap !== '' && <p className="mt-1 text-ink-2">{t('goi.canGiaiThich', { cap })}</p>}
            <Link to={`/goi?vi=${encodeURIComponent(loai === 'khac' ? '' : loai)}`} className={NUT_NHAN}>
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
