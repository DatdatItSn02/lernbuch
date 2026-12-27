/** Chiều cao các vạch của một dải sóng âm: hat giống nhau thì hình giống nhau, nên mỗi bài có một dải riêng không đổi. */
export function vachSong(hat: number, n: number): number[] {
    return Array.from({ length: n }, (_, i) => {
        const a = Math.abs(Math.sin(i * 0.9 + hat * 1.7) * Math.cos(i * 0.37 + hat * 0.6));
        return Math.round((0.24 + 0.76 * a) * 100);
    });
}

/** Dải sóng âm (27/12), chỉ là hình, trải hết bề ngang. xong: 0 đến 1, phần đã làm có màu đậm. */
export function Song({ hat, n, xong = 0, cho = 'bg-nhan/50', day = 'bg-nhan-strong', className = 'h-6' }: { hat: number; n: number; xong?: number; cho?: string; day?: string; className?: string }) {
    const daQua = xong <= 0 ? 0 : Math.max(1, Math.round(xong * n));
    return (
        <span aria-hidden="true" data-song className={`flex items-center justify-between overflow-hidden ${className}`}>
            {vachSong(hat, n).map((h, i) => (
                <i key={i} className={`w-[3px] shrink-0 rounded-sm transition-colors duration-200 ${i < daQua ? day : cho}`} style={{ height: `${h}%` }} />
            ))}
        </span>
    );
}
