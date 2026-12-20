import { Check } from 'lucide-react';

/**
 * Thanh tiến độ nhỏ 44×5px (đợt 12 tách từ CayChuDe.tsx để dùng chung). Trình đọc màn hình đọc `nhan`.
 * hetThiDau: x ≥ n thì vẽ dấu tích thay thanh.
 */
export function ThanhTienDoNho({ x, n, nhan, hetThiDau = false }: { x: number; n: number; nhan: string; hetThiDau?: boolean }) {
    if (hetThiDau && n > 0 && x >= n) {
        return (
            <span role="img" aria-label={nhan} data-thanh-nho="het" className="shrink-0 text-tim">
                <Check size={20} strokeWidth={2.6} aria-hidden="true" />
            </span>
        );
    }
    const pct = n > 0 ? Math.round((Math.max(0, Math.min(x, n)) / n) * 100) : 0;
    return (
        <span role="img" aria-label={nhan} data-thanh-nho={x > 0 ? 'dang' : 'rong'} className="block h-[5px] w-11 shrink-0 overflow-hidden rounded-sm bg-sunken">
            <span className="block h-full bg-tim" style={{ width: `${pct}%` }} />
        </span>
    );
}
