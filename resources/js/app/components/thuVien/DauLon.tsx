import { ArrowRight, Check, Lock, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { Bia } from '../../lib/bia';
import { BiaLon } from '../chuDe/BiaLon';
import { KhungXuong, Xuong } from '../KhungXuong';
import type { BaiThuVien } from './TrangThuVien';

/**
 * Khối đầu của từng kỹ năng (27/12): một tấm ảnh lớn, trên đó đặt "vật" của kỹ năng (trang sách, tờ giấy, lời nói, tờ đề) có bài nên
 * làm lúc này và nút chính. Vật luôn có nền đặc nên chữ không nằm trên ảnh. Điện thoại: ảnh trên, vật chờm lên mép dưới ảnh.
 */
export function DauLon({ anh, nhan = '', children }: { anh: Bia | null; nhan?: string; children: ReactNode }) {
    return (
        <section data-khoi-tiep className="mt-2.5 md:grid md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] min-[56rem]:mt-4.5">
            <div className="relative aspect-video overflow-hidden rounded-lg shadow-sheet max-[30rem]:aspect-[16/10] md:aspect-auto md:min-h-64 min-[56rem]:min-h-76">
                <BiaLon b={anh} nhan={nhan} sizes="(min-width: 48rem) 60vw, 100vw" uuTien />
            </div>
            <div className="lb-doi relative mx-3 -mt-10 self-center md:mx-0 md:my-5 md:-ml-20">{children}</div>
        </section>
    );
}

/** Nút chính của trang. */
export function NutLon({ to, chu, nhan, tu, Hinh = ArrowRight }: { to: string; chu: string; nhan: string; tu: string; Hinh?: LucideIcon }) {
    return (
        <Link
            to={to}
            state={{ tu }}
            aria-label={nhan}
            className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-md bg-nhan px-4 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong md:mt-5"
        >
            {chu}
            <Hinh size={20} aria-hidden="true" />
        </Link>
    );
}

/** Tên của một bài và phần chỉ dành cho trình đọc màn hình. */
export function TenBai({ b, doc, className = '' }: { b: BaiThuVien; doc?: string; className?: string }) {
    return (
        <span className={`block leading-tight font-bold break-words hyphens-auto ${className}`}>
            <span lang={b.lang ?? 'de'}>{b.ten}</span>
            {doc && <span className="sr-only">, {doc}</span>}
        </span>
    );
}

/** Từ tỉ lệ này trở lên mới là kết quả tốt, cùng mức đạt của đề thi. */
const DAT_TU = 0.6;

/** Kết quả của một bài: dấu tích và điểm, hay ổ khoá; điểm còn thấp thì chỉ có số trên nền trung tính (xanh là làm đúng). Chưa làm thì không có gì. */
export function DauKetQua({ b, className = '' }: { b: BaiThuVien; className?: string }) {
    if (!b.xong && !b.khoa) return null;
    const thap = b.xong && !!b.ketQua && b.tiLe != null && b.tiLe < DAT_TU;
    return (
        <span
            aria-hidden="true"
            className={`inline-flex h-7 min-w-7 shrink-0 items-center justify-center gap-1 rounded-[8px] px-1.5 text-label font-bold tabular-nums ${b.xong && !thap ? 'bg-gp-meo-nen text-success-ink' : thap ? 'bg-sunken text-ink' : 'bg-sheet text-ink-2'} ${className}`}
        >
            {!b.xong ? <Lock size={16} /> : !thap && <Check size={16} strokeWidth={3} />}
            {b.xong && b.ketQua && <span data-ket-qua={thap ? 'thap' : 'dat'}>{b.ketQua}</span>}
        </span>
    );
}

/** Khung chờ của trang có khối đầu lớn. luoi, cao: lưới và chiều cao ô của danh sách. */
export function XuongDauLon({ luoi, cao, n = 8 }: { luoi: string; cao: string; n?: number }) {
    return (
        <KhungXuong>
            <Xuong className="mt-2.5 aspect-[16/10] rounded-lg md:aspect-auto md:h-76 min-[56rem]:mt-4.5" />
            <Xuong className="mt-7 h-7 w-56 min-[56rem]:mt-9" />
            <div className={`mt-3 grid ${luoi}`}>
                {Array.from({ length: n }, (_, i) => (
                    <Xuong key={i} className={cao} />
                ))}
            </div>
        </KhungXuong>
    );
}
