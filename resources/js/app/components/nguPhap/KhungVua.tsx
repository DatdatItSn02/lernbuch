import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** Số mức xếp bảng (0 đến MUC_CUOI), xem `[data-khung-vua]` ở app.css: mức cuối là mỗi hàng một khối, luôn vừa. */
const MUC_CUOI = 7;

/** Nới bảng về mức 0 rồi tăng dần tới mức đầu tiên mà bảng nằm gọn trong khung. */
export function xepVua(khung: HTMLElement): void {
    if (khung.clientWidth === 0 && khung.scrollWidth === 0) {
        // Bảng đang ẩn (bản cho bề ngang khác): lúc hiện lên ResizeObserver gọi lại
        khung.dataset.muc = '0';
        return;
    }
    for (let m = 0; m <= MUC_CUOI; m++) {
        khung.dataset.muc = String(m);
        if (khung.scrollWidth <= khung.clientWidth + 1) return;
    }
}

/**
 * Khung của một bảng. Người dùng 30/12 11:54: "khung hiển thị phải vừa nội dung không được kéo qua kéo lại", "yêu cầu để 1 hàng": bảng không
 * bao giờ cuộn ngang và không ngắt giữa từ. Đo rồi chọn: mọi ô một dòng; không đủ chỗ thì chữ và lề nhỏ lại, rồi chỉ cột chữ dài được xuống
 * dòng; vẫn không vừa thì mỗi hàng thành một khối nhãn và chữ. `rong`: bảng cần hết bề ngang, không nằm gọn trong nửa màn.
 */
export function KhungVua({ lang, className = '', rong = false, children }: { lang?: string; className?: string; rong?: boolean; children: ReactNode }) {
    const khung = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const el = khung.current;
        if (!el) return;
        let truoc = -1;
        const xet = () => {
            truoc = el.clientWidth;
            xepVua(el);
        };
        xet();
        // Phông chữ về sau khi vẽ thì bề ngang chữ đổi
        void document.fonts?.ready.then(() => khung.current && xet());
        const xem = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => el.clientWidth !== truoc && xet());
        xem?.observe(el);
        return () => xem?.disconnect();
    }, [children]);

    return (
        <div lang={lang} data-bang-rong={rong ? '' : undefined} className={`mt-3.5 overflow-hidden rounded-md border border-line bg-sheet first:mt-0 ${className}`}>
            <div ref={khung} data-khung-vua data-muc="0">
                {children}
            </div>
        </div>
    );
}
