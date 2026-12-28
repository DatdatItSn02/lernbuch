import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router';
import { DauKetQua, TenBai } from './DauLon';
import type { BaiThuVien } from './TrangThuVien';

/** Lưới của danh sách dạng dòng: máy tính hai cột, các dòng cách nhau bằng một nét kẻ. */
export const LUOI_DONG = 'border-t border-line md:grid-cols-2 md:gap-x-10';

/**
 * Một bài là một dòng (28/12, người dùng: trang Viết rối mắt, trang Nói không cần dải sóng): tên bài, một dòng cho biết phải viết hay
 * nói gì, cuối dòng là điểm đã đạt hoặc độ dài. Không khung, không hình vẽ. y: các ý của bài; dai: độ dài ("30 từ", "20–45 giây").
 */
export function DongBai({ b, doc, tu, y, dai }: { b: BaiThuVien; doc?: string; tu: string; y: string; dai?: string }) {
    // Nét kẻ nằm ở khung ngoài để thẳng mép với tiêu đề; nền khi rê chuột rộng hơn nét kẻ một chút
    return (
        <div className="h-full border-b border-line">
            <Link
                to={b.to}
                state={{ tu }}
                title={b.phu || undefined}
                className={`lb-hang -mx-2.5 flex h-full min-h-16 items-center gap-3 rounded-sm px-2.5 py-2.5 transition-colors duration-200 hover:bg-sunken ${b.khoa ? 'text-ink-2' : ''}`}
            >
                <span className="min-w-0 flex-1">
                    <TenBai b={b} doc={doc} />
                    {y !== '' && (
                        <span aria-hidden="true" lang="de" data-y className="mt-0.5 block truncate text-label text-ink-2">
                            {y}
                        </span>
                    )}
                </span>
                {b.xong || b.khoa ? (
                    <DauKetQua b={b} />
                ) : (
                    dai && (
                        <span aria-hidden="true" className="shrink-0 text-label font-semibold text-ink-2 tabular-nums">
                            {dai}
                        </span>
                    )
                )}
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
