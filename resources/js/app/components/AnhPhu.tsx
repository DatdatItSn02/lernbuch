import type { ReactNode } from 'react';
import { bia, duongBia } from '../lib/bia';

/**
 * Ảnh nghệ thuật cho các màn không có ảnh của riêng mình: Tra từ, Sổ tay, Bộ thẻ, Trợ giúp, trang không tìm thấy (người dùng 30/12:
 * ảnh nghệ thuật cho cả trang web). Chỉ để nhìn nên không có chữ thay thế, và không đặt chữ lên trên. ten: một ảnh bìa trong lib/bia.ts.
 */
export function AnhPhu({ ten, className = '' }: { ten: string; className?: string }) {
    const b = bia(ten);
    if (!b) return null;
    return (
        <img
            src={duongBia(ten, 1200)}
            srcSet={`${duongBia(ten, 600)} 600w, ${duongBia(ten, 1200)} 1200w`}
            sizes="(min-width: 64rem) 40rem, 100vw"
            alt=""
            decoding="async"
            data-anh-phu={ten}
            className={`block w-full object-cover ${className}`}
            style={{ backgroundColor: b.mau, objectPosition: `${b.focus[0]}% ${b.focus[1]}%` }}
        />
    );
}

/** Khối báo chưa có gì: ảnh một bên, chữ và nút một bên; điện thoại thì ảnh đứng trên. */
export function KhoiCoAnh({ ten, className = '', children }: { ten: string; className?: string; children: ReactNode }) {
    return (
        <div className={`grid overflow-hidden rounded-lg border border-line bg-sheet md:grid-cols-2 ${className}`}>
            <AnhPhu ten={ten} className="h-44 md:h-full md:max-h-[26rem] md:min-h-80" />
            <div className="flex flex-col items-start justify-center p-5 md:p-8">{children}</div>
        </div>
    );
}
