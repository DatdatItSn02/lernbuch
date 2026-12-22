import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { AnhPhu, nenBia } from '../../components/OAnh';
import { bia } from '../../lib/bia';
import { t } from '../../i18n';

/** Tên Đức của ô thi thử: tiếng đang học, không theo ngôn ngữ giao diện. */
const TEN_DUC = 'Prüfung';
const VIEN_FOCUS = 'outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus';
const NHAC = 'transition-[rotate,translate,box-shadow] duration-300 ease-out motion-reduce:transition-none';

/** Ảnh bìa trong khung có sẵn cỡ; lỗi tải thì chỉ còn nền. Chữ luôn nằm ngoài ảnh. */
function KhungAnh({ anh, sizes, uuTien, className }: { anh: string; sizes: string; uuTien?: boolean; className: string }) {
    const [loi, setLoi] = useState(false);
    const b = bia(anh);
    return (
        <span className={`relative block overflow-hidden bg-sunken ${className}`} style={loi ? undefined : nenBia(b)}>
            {b && !loi && <AnhPhu b={b} sizes={sizes} uuTien={uuTien} onLoi={() => setLoi(true)} />}
        </span>
    );
}

/** Đợt 19: ô một kỹ năng của màn Kỹ năng: ảnh ở trên, tên Đức và tên theo ngôn ngữ giao diện ở dưới; nghiêng nhẹ, rê chuột thì thẳng lại. */
export function OKyNang({ to, anh, duc, ten, nenLuyen, goc, rong = false }: { to: string; anh: string; duc: string; ten: string; nenLuyen: boolean; goc: number; rong?: boolean }) {
    return (
        <Link
            to={to}
            data-o-ky-nang
            style={{ '--goc': `${goc}deg` } as React.CSSProperties}
            className={`flex h-full flex-col overflow-hidden rounded-md border border-line bg-paper shadow-sheet [rotate:var(--goc)] hover:-translate-y-1 hover:shadow-raised hover:[rotate:0deg] focus-visible:[rotate:0deg] ${NHAC} ${VIEN_FOCUS}`}
        >
            <KhungAnh anh={anh} sizes={rong ? '50vw' : '(min-width: 768px) 25vw, 50vw'} uuTien className={`aspect-[4/3] ${rong ? 'md:aspect-[5/2]' : ''}`} />
            <span className="flex flex-1 items-start justify-between gap-1.5 px-3 pt-2.5 pb-3">
                <span className="min-w-0">
                    <span lang="de" className="block font-display text-[1.25rem] leading-tight font-extrabold break-words">
                        {duc}
                    </span>{' '}
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-label text-ink-2">
                        {ten}{' '}
                        {nenLuyen && <span className="rounded-sm bg-nhan px-1.5 font-semibold text-on-nhan">{t('luyenTapL.nenLuyen')}</span>}
                    </span>
                </span>
                <ArrowRight size={20} aria-hidden="true" className="shrink-0 self-end text-pen max-[359px]:hidden" />
            </span>
        </Link>
    );
}

/** Đợt 19: ô thi thử nền tối dẫn tới Đề luyện; cả ô là một liên kết. */
export function OThiThu() {
    return (
        <Link
            to="/de-luyen"
            className={`grid grid-cols-[1fr_7rem] overflow-hidden rounded-md bg-box text-on-box hover:-translate-y-1 hover:shadow-raised md:grid-cols-[1fr_12rem] ${NHAC} ${VIEN_FOCUS}`}
        >
            <span className="block px-4 pt-4 pb-5">
                <span lang="de" className="block font-display text-[1.5rem] leading-tight font-extrabold">
                    {TEN_DUC}
                </span>{' '}
                <span className="mt-1 block text-on-box-2">{t('luyenTapL.thiThuPhu')}</span>{' '}
                <span className="mt-3.5 inline-flex min-h-11 items-center gap-1.5 rounded-sm bg-nhan px-4 text-label font-bold text-on-nhan">
                    {t('luyenTapL.vaoThiThu')}
                    <ArrowRight size={18} aria-hidden="true" />
                </span>
            </span>
            <KhungAnh anh="lt-de" sizes="12rem" className="h-full" />
        </Link>
    );
}
