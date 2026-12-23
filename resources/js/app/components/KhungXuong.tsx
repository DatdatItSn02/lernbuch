import type { ReactNode } from 'react';
import { t } from '../i18n';

/** Một mảng xám nhấp nháy đứng chỗ cho ảnh, chữ hay nút sắp hiện (cỡ và bo góc do lớp đưa vào). */
export function Xuong({ className = '' }: { className?: string }) {
    return <span className={`block animate-pulse rounded-md bg-sunken motion-reduce:animate-none ${className}`} />;
}

/**
 * Khung xương (đợt 27k): trong lúc tải, màn đã có đúng hình của nó thay cho một dòng chữ, nên khi có dữ liệu không nhảy bố cục.
 * Trình đọc màn hình chỉ nghe "Đang tải…".
 */
export function KhungXuong({ children, className = '' }: { children: ReactNode; className?: string }) {
    return (
        <div role="status" data-khung-xuong className={className}>
            <span className="sr-only">{t('chung.dangTai')}</span>
            <div aria-hidden="true">{children}</div>
        </div>
    );
}
