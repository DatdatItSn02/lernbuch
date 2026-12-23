/**
 * Thanh tiến độ chia đoạn (đợt 27): mỗi đoạn một bài hay một chương. Đoạn xong màu mơ, đoạn đang học đậm nhất, còn lại nhạt.
 * nen: nằm trên khối tối (box), trên ảnh, hay khối sáng. cao: lớp chiều cao. nhan: câu đọc ra cho trình đọc màn hình (các đoạn chỉ là hình).
 * chon (đợt 27g): đoạn đang xem, dài hơn các đoạn khác và luôn đậm, kể cả khi đã xong; đổi đoạn thì dài ra, co lại có chuyển động.
 */
export function ThanhDoan({
    xong,
    dang,
    chon,
    nhan,
    nen = 'sang',
    cao = 'h-1.5',
    className = '',
}: {
    xong: boolean[];
    dang?: number;
    chon?: number;
    nhan: string;
    nen?: 'sang' | 'toi' | 'anh';
    cao?: string;
    className?: string;
}) {
    const mauDang = nen === 'sang' ? 'bg-ink' : 'bg-on-box';
    const mauCho = nen === 'sang' ? 'bg-line' : nen === 'toi' ? 'bg-on-box/20' : 'bg-on-box/45';
    return (
        <div role="img" aria-label={nhan} data-thanh-doan className={`flex gap-[3px] ${className}`}>
            {xong.map((x, i) => (
                <i
                    key={i}
                    data-doan={i === chon ? 'chon' : x ? 'xong' : i === dang ? 'dang' : 'cho'}
                    className={`${cao} min-w-0 rounded-sm ${i === chon ? mauDang : x ? 'bg-nhan' : i === dang ? mauDang : mauCho} ${
                        chon === undefined ? 'flex-1' : `transition-[flex-grow,background-color] duration-400 ease-[var(--ease-lo-xo)] motion-reduce:transition-none ${i === chon ? 'flex-[2.6]' : 'flex-1'}`
                    }`}
                />
            ))}
        </div>
    );
}
