import { useState } from 'react';
import { duongBia, type Bia } from '../lib/bia';
import { giamChuyenDong } from '../state/store';

/** Chữ trên ảnh: màu ngà cố định (không theo bản sáng tối) vì nằm trên lớp phủ tối. */
export const CHU_TREN_ANH = 'text-[oklch(97.5%_0.008_75)] [text-shadow:0_1px_2px_rgb(0_0_0/0.45)]';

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
