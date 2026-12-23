import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { t } from '../../i18n';
import { NutVe, useNoiVe } from '../NutVe';

/**
 * Đầu trang của một danh sách luyện (đợt 27i): mũi tên về, tên trang, bên phải là các nút (tìm, trình độ). Một hàng 44px như đầu màn
 * của app điện thoại, thay cho banner ảnh có chữ nằm trên ảnh. Mở từ một bài của lộ trình thì nút về có chữ, nằm hàng riêng ở trên.
 */
export function DauThuVien({ ten, ve = '/bai-tap', tenVe, children }: { ten: string; ve?: string; tenVe?: string; children?: ReactNode }) {
    const nhan = tenVe ?? t('khung.luyenTap');
    const noi = useNoiVe(ve, nhan);
    return (
        <>
            {noi.tuBai && <NutVe macDinh={ve} nhan={nhan} />}
            <header className="flex min-h-11 items-center gap-1">
                {!noi.tuBai && (
                    <Link to={noi.to} onClick={noi.bam} aria-label={t('luyenTapL.ve', { ten: nhan })} className="-ml-2.5 grid size-11 shrink-0 place-items-center rounded-md text-ink-2 hover:bg-sunken hover:text-ink">
                        <ChevronLeft size={24} aria-hidden="true" />
                    </Link>
                )}
                <h1 className="min-w-0 font-display text-headline leading-tight font-bold break-words max-[24rem]:text-title">{ten}</h1>
                {children && <div className="ml-auto flex shrink-0 items-center gap-2 pl-2">{children}</div>}
            </header>
        </>
    );
}
