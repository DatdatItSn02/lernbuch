import { Check, ChevronLeft } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { DauKhoa } from './Goi';
import { duongBia, type Bia } from '../lib/bia';
import { t } from '../i18n';
import { giamChuyenDong } from '../state/store';

/** Chữ trên ảnh: màu ngà cố định (không theo bản sáng tối) vì nằm trên lớp phủ tối. */
export const CHU_TREN_ANH = 'text-[oklch(97.5%_0.008_75)] [text-shadow:0_1px_2px_rgb(0_0_0/0.45)]';
/** Lớp phủ tối dần từ dưới lên, đủ cho chữ ngà trên ảnh sáng nhất. */
const PHU = 'pointer-events-none absolute inset-x-0 top-[30%] bottom-0 bg-gradient-to-t from-[rgb(15_18_28/0.92)] via-[rgb(15_18_28/0.55)] to-transparent';

/** Nền khung lúc ảnh chưa tải xong: màu trung bình của ảnh (đợt 12). */
export const nenBia = (b: Bia | null) => (b ? { backgroundColor: b.mau } : undefined);

/**
 * Ảnh phủ kín khung theo điểm nhìn; lỗi tải thì báo để nơi gọi chuyển sang dạng chữ. Đợt 12: ảnh mờ dần vào khi tải xong
 * (đã có trong bộ nhớ đệm thì hiện ngay; giảm chuyển động thì không mờ dần); uuTien: tải ngay, ưu tiên cao.
 */
export function AnhPhu({ b, sizes, uuTien = false, onLoi }: { b: Bia; sizes: string; uuTien?: boolean; onLoi: () => void }) {
    const [hien, setHien] = useState(giamChuyenDong);
    return (
        <img
            ref={(i) => {
                if (i?.complete && i.naturalWidth > 0) setHien(true);
            }}
            src={duongBia(b.ten, 600)}
            srcSet={`${duongBia(b.ten, 600)} 600w, ${duongBia(b.ten, 1200)} 1200w`}
            sizes={sizes}
            alt=""
            loading={uuTien ? 'eager' : 'lazy'}
            fetchPriority={uuTien ? 'high' : undefined}
            decoding="async"
            onLoad={() => setHien(true)}
            onError={onLoi}
            data-hien={hien ? '' : undefined}
            className={`absolute inset-0 size-full object-cover transition-opacity duration-200 ${hien ? 'opacity-100' : 'opacity-0'}`}
            style={{ objectPosition: `${b.focus[0]}% ${b.focus[1]}%` }}
        />
    );
}

/**
 * Giao diện L, đợt 11: ô ảnh của trang mục lục (Luyện tập, Chủ đề). Chỉ có ảnh và tên; tuỳ chọn vạch tiến độ ở đáy, dấu
 * xong hay dấu khoá ở góc. Không có ảnh (hoặc ảnh lỗi) thì ô chữ trên nền sunken.
 */
export function OAnh({
    to,
    ten,
    bia,
    rong = false,
    tienDo,
    xong = false,
    khoa = false,
    nhanDoc,
    lang,
    title,
    sizes = '(min-width: 768px) 25vw, 50vw',
    uuTien = false,
}: {
    to: string;
    ten: string;
    bia: Bia | null;
    /** Ô rộng gấp đôi trên điện thoại (số ô lẻ). */
    rong?: boolean;
    /** 0–100; chỉ vẽ khi lớn hơn 0. */
    tienDo?: number;
    xong?: boolean;
    khoa?: boolean;
    /** Tên cho trình đọc màn hình khi cần nói thêm (tiến độ). */
    nhanDoc?: string;
    lang?: string;
    title?: string;
    sizes?: string;
    /** Ô ở đầu trang (thấy ngay khi mở): tải ảnh ngay, ưu tiên cao. */
    uuTien?: boolean;
}) {
    const [loi, setLoi] = useState(false);
    const coAnh = bia !== null && !loi;
    return (
        <Link
            to={to}
            aria-label={nhanDoc}
            title={title}
            data-o-anh={coAnh ? 'anh' : 'chu'}
            style={coAnh ? nenBia(bia) : undefined}
            className={`group relative block overflow-hidden rounded-md bg-sunken outline-offset-2 focus-visible:outline-2 focus-visible:outline-focus ${
                rong ? 'col-span-2 aspect-[2/1] md:col-span-1 md:aspect-[4/3]' : 'aspect-[4/3]'
            } ${coAnh ? '' : 'border border-line transition-colors duration-200 hover:border-line-strong'}`}
        >
            {coAnh && (
                <>
                    <AnhPhu b={bia} sizes={rong ? '(min-width: 768px) 25vw, 100vw' : sizes} uuTien={uuTien} onLoi={() => setLoi(true)} />
                    <span aria-hidden="true" className={`${PHU} transition-opacity duration-200 group-hover:opacity-90`} />
                </>
            )}
            <span
                lang={lang}
                className={`absolute inset-x-3 ${tienDo ? 'bottom-3.5' : 'bottom-2.5'} font-display text-[1.0625rem] leading-tight font-bold break-words ${coAnh ? CHU_TREN_ANH : 'text-ink'}`}
            >
                {ten}
            </span>
            {(xong || khoa) && (
                <span className="absolute top-2 right-2">
                    {khoa ? (
                        <span className="grid size-7 place-items-center rounded-sm bg-paper/90">
                            <DauKhoa />
                        </span>
                    ) : (
                        <span data-xong className="grid size-6 place-items-center rounded-sm bg-nhan text-on-nhan">
                            <Check size={16} strokeWidth={3} aria-hidden="true" />
                        </span>
                    )}
                </span>
            )}
            {tienDo !== undefined && tienDo > 0 && !xong && (
                <span aria-hidden="true" data-tien-do className="absolute bottom-0 left-0 h-1 bg-nhan" style={{ width: `${Math.min(100, Math.round(tienDo))}%` }} />
            )}
        </Link>
    );
}

/**
 * Giao diện L, đợt 11: đầu trang con: ảnh phủ kín có lớp phủ tối, nút quay lại vuông ở góc trái trên, h1 màu ngà ở góc
 * trái dưới. Không có ảnh thì nền box.
 */
export function BannerTrang({
    bia,
    ten,
    ve,
    tenVe,
    cao = 'thuong',
    lang,
    title,
}: {
    bia: Bia | null;
    ten: string;
    ve: string;
    tenVe: string;
    cao?: 'thuong' | 'lon';
    lang?: string;
    title?: string;
}) {
    const [loi, setLoi] = useState(false);
    const coAnh = bia !== null && !loi;
    return (
        <div
            data-banner={coAnh ? 'anh' : 'chu'}
            style={coAnh ? nenBia(bia) : undefined}
            className={`relative overflow-hidden rounded-md ${coAnh ? 'bg-sunken' : 'bg-box'} ${cao === 'lon' ? 'h-[168px] md:h-[220px]' : 'h-[132px] md:h-[180px]'}`}
        >
            {coAnh && (
                <>
                    <AnhPhu b={bia} sizes="(min-width: 768px) 720px, 100vw" uuTien onLoi={() => setLoi(true)} />
                    <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[rgb(15_18_28/0.85)] to-[rgb(15_18_28/0.12)]" />
                </>
            )}
            <Link
                to={ve}
                aria-label={t('luyenTapL.ve', { ten: tenVe })}
                className="absolute top-2.5 left-2.5 grid size-11 place-items-center rounded-md bg-[rgb(15_18_28/0.55)] text-[oklch(97.5%_0.008_75)] transition-colors duration-200 hover:bg-[rgb(15_18_28/0.75)]"
            >
                <ChevronLeft size={22} aria-hidden="true" />
            </Link>
            <h1
                lang={lang}
                title={title}
                className={`absolute inset-x-3.5 bottom-3 font-display text-headline leading-tight font-bold break-words ${coAnh ? CHU_TREN_ANH : 'text-on-box'}`}
            >
                {ten}
            </h1>
        </div>
    );
}
