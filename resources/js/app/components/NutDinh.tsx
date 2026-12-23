import { useEffect, useState, type ReactNode, type RefObject } from 'react';

/**
 * Đợt 27k: nút chính luôn trong tầm ngón cái. Điện thoại: khi nút thật (goc) đã trôi khỏi màn thì một bản của nó dính ở đáy, ngay
 * trên thanh điều hướng, trượt lên; nút thật hiện lại thì bản dính biến mất. Bản dính ẩn với trình đọc màn hình (nút thật vẫn là
 * nút duy nhất của họ), nên nút trong children phải có tabIndex={-1}. Đặt ở cuối màn (có chừa chỗ). Từ md không có.
 */
export function NutDinh({ goc, children }: { goc: RefObject<HTMLElement | null>; children: ReactNode }) {
    const [ngoai, setNgoai] = useState(false);
    useEffect(() => {
        const el = goc.current;
        if (!el || typeof IntersectionObserver === 'undefined') return;
        // Thanh trên cao 56px che phần đầu màn: nút nằm dưới thanh trên cũng tính là đã trôi khỏi màn
        const xem = new IntersectionObserver(([o]) => setNgoai(!o.isIntersecting && o.boundingClientRect.top < 0), { rootMargin: '-56px 0px 0px 0px' });
        xem.observe(el);
        return () => xem.disconnect();
    }, [goc]);

    if (!ngoai) return null;
    return (
        <>
            {/* Chừa chỗ để bản dính không che dòng cuối của màn */}
            <div aria-hidden="true" className="h-17 md:hidden print:hidden" />
            <div
                aria-hidden="true"
                data-nut-dinh
                data-an-khi-go
                className="lb-nut-dinh fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 border-t border-line bg-sheet/95 px-5 py-2.5 md:hidden print:hidden"
            >
                {children}
            </div>
        </>
    );
}
