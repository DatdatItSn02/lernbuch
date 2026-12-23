import { duongBia, type Bia } from '../../lib/bia';

/**
 * Bìa to của một chương (dải vuốt trên điện thoại, ảnh lớn trên máy tính), chỉ để trang trí. Chưa có ảnh: nền sọc với chữ số lớn.
 * mo: bìa của chương không được chọn, nhạt đi.
 */
export function BiaLon({ b, nhan, sizes, uuTien = false, mo = false }: { b: Bia | null; nhan: string; sizes: string; uuTien?: boolean; mo?: boolean }) {
    const nhat = `transition-opacity duration-300 motion-reduce:transition-none ${mo ? 'opacity-55' : ''}`;
    if (!b) {
        return (
            <span aria-hidden="true" data-bia="soc" className={`lb-soc absolute inset-0 grid place-items-center font-display text-[calc(3rem*var(--type-scale))] leading-none font-extrabold text-pen tabular-nums ${nhat}`}>
                {nhan}
            </span>
        );
    }
    return (
        <span aria-hidden="true" data-bia="anh" className={`absolute inset-0 ${nhat}`} style={{ backgroundColor: b.mau }}>
            <img
                src={duongBia(b.ten, 600)}
                srcSet={`${duongBia(b.ten, 600)} 600w, ${duongBia(b.ten, 1200)} 1200w`}
                sizes={sizes}
                alt=""
                loading={uuTien ? 'eager' : 'lazy'}
                fetchPriority={uuTien ? 'high' : undefined}
                decoding="async"
                draggable={false}
                className="size-full object-cover"
                style={{ objectPosition: `${b.focus[0]}% ${b.focus[1]}%` }}
            />
        </span>
    );
}
