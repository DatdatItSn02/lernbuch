/**
 * Thanh tiến độ. Người dùng 31/12: "bỏ các dấu chấm ngắt ngang", nên thanh vẽ liền: phần đầy là số bài hay chương đã xong.
 * nen: nằm trên khối tối (box), trên ảnh, hay khối sáng. cao: lớp chiều cao. nhan: câu đọc ra cho trình đọc màn hình.
 * chon: chỉ chỗ đang xem trong dãy (chương thứ mấy): một vệt đậm trượt trên thanh, không phải tiến độ.
 * ngat: kiểu cũ chia đoạn, chỉ trang Hôm nay còn dùng (người dùng 30/12: không chỉnh trang đó); dang là đoạn đang học.
 */
export function ThanhDoan({
    xong,
    dang,
    chon,
    nhan,
    nen = 'sang',
    cao = 'h-1.5',
    ngat = false,
    className = '',
}: {
    xong: boolean[];
    dang?: number;
    chon?: number;
    nhan: string;
    nen?: 'sang' | 'toi' | 'anh';
    cao?: string;
    ngat?: boolean;
    className?: string;
}) {
    const mauDang = nen === 'sang' ? 'bg-ink' : 'bg-on-box';
    const mauCho = nen === 'sang' ? 'bg-line' : nen === 'toi' ? 'bg-on-box/20' : 'bg-on-box/45';
    if (ngat) {
        return (
            <div role="img" aria-label={nhan} data-thanh-doan className={`flex gap-[3px] ${className}`}>
                {xong.map((x, i) => (
                    <i key={i} data-doan={x ? 'xong' : i === dang ? 'dang' : 'cho'} className={`${cao} min-w-0 flex-1 rounded-sm ${x ? 'bg-nhan' : i === dang ? mauDang : mauCho}`} />
                ))}
            </div>
        );
    }
    const n = Math.max(1, xong.length);
    const phan = (x: number) => `${Math.round((x / n) * 1000) / 10}%`;
    return (
        <div role="img" aria-label={nhan} data-thanh-doan className={`${cao} overflow-hidden rounded-full ${mauCho} ${className}`}>
            {chon === undefined ? (
                <span data-day className="block h-full rounded-full bg-nhan-strong transition-[width] duration-500 motion-reduce:transition-none" style={{ width: phan(xong.filter(Boolean).length) }} />
            ) : (
                <span data-vet className={`block h-full rounded-full transition-[margin] duration-400 ease-[var(--ease-lo-xo)] motion-reduce:transition-none ${mauDang}`} style={{ width: phan(1), marginLeft: phan(chon) }} />
            )}
        </div>
    );
}
