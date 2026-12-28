import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { DauKetQua, TenBai } from './DauLon';
import type { BaiThuVien } from './TrangThuVien';

/** Lưới của danh sách dạng dòng: máy tính hai cột, các dòng cách nhau bằng một nét kẻ. */
export const LUOI_DONG = 'border-t border-line md:grid-cols-2 md:gap-x-10';

/**
 * Một bài là một dòng chỉ có tên bài (28/12, người dùng: trang Viết rối mắt, trang Nói không cần dải sóng, rồi "chỉ hiện mỗi tiêu đề"),
 * cuối dòng là điểm nếu đã làm. Không khung, không hình vẽ. Loại bài và độ dài còn trong tên đọc của link và khi trỏ chuột.
 */
export function DongBai({ b, doc, tu }: { b: BaiThuVien; doc?: string; tu: string }) {
    // Nét kẻ nằm ở khung ngoài để thẳng mép với tiêu đề; nền khi rê chuột rộng hơn nét kẻ một chút
    return (
        <div className="h-full border-b border-line">
            <Link
                to={b.to}
                state={{ tu }}
                title={b.phu || undefined}
                className={`lb-hang -mx-2.5 flex h-full min-h-13 items-center gap-3 rounded-sm px-2.5 py-2 transition-colors duration-200 hover:bg-sunken ${b.khoa ? 'text-ink-2' : ''}`}
            >
                <span className="min-w-0 flex-1">
                    <TenBai b={b} doc={doc} />
                </span>
                {(b.xong || b.khoa) && <DauKetQua b={b} />}
                <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-line-strong" />
            </Link>
        </div>
    );
}

/** Các ý của bài nên làm lúc này, trong khối đầu trang: mỗi ý một dòng, hai cột khi đủ chỗ. */
export function CacY({ ds, className = '' }: { ds: string[]; className?: string }) {
    if (ds.length === 0) return null;
    return (
        <ul lang="de" data-goi-y className={`grid gap-x-5 gap-y-1.5 ${ds.length > 3 ? 'sm:grid-cols-2' : ''} ${className}`}>
            {ds.map((x) => (
                <li key={x} className="flex min-w-0 gap-2 leading-snug">
                    <i aria-hidden="true" className="mt-[0.5em] size-1.5 shrink-0 rounded-[2px] bg-nhan-strong" />
                    <span className="min-w-0 break-words hyphens-auto">{x}</span>
                </li>
            ))}
        </ul>
    );
}
