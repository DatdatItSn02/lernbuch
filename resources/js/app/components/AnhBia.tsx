import type { Bia } from '../lib/bia';
import { duongBia } from '../lib/bia';

/**
 * Ảnh bìa nhỏ của một chương hay chủ đề (đợt 27), chỉ để trang trí; chưa có ảnh thì ô mang số hay chữ. className: cỡ và bo góc của ô.
 */
export function AnhBia({ b, chu, className = 'size-14 rounded-[10px]' }: { b: Bia | null; chu: string | number | null; className?: string }) {
    return (
        <span
            aria-hidden="true"
            className={`relative block shrink-0 overflow-hidden ${b ? '' : 'bg-tim-tint'} ${className}`}
            style={b ? { backgroundColor: b.mau } : undefined}
        >
            {b ? (
                <img
                    src={duongBia(b.ten, 600)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 size-full object-cover"
                    style={{ objectPosition: `${b.focus[0]}% ${b.focus[1]}%` }}
                />
            ) : (
                <span className="absolute inset-0 grid place-items-center font-display text-title font-bold text-pen tabular-nums">{chu}</span>
            )}
        </span>
    );
}
