/**
 * Thanh tiến độ chia đoạn (đợt 27): mỗi đoạn một bài hay một chương. Đoạn xong màu mơ, đoạn đang học đậm nhất, còn lại nhạt.
 * nen: nằm trên khối tối (box) hay khối sáng. nhan: câu đọc ra cho trình đọc màn hình (các đoạn chỉ là hình).
 */
export function ThanhDoan({ xong, dang, nhan, nen = 'sang', className = '' }: { xong: boolean[]; dang?: number; nhan: string; nen?: 'sang' | 'toi'; className?: string }) {
    const mauDang = nen === 'toi' ? 'bg-on-box' : 'bg-ink';
    const mauCho = nen === 'toi' ? 'bg-on-box/20' : 'bg-line';
    return (
        <div role="img" aria-label={nhan} data-thanh-doan className={`flex gap-[3px] ${className}`}>
            {xong.map((x, i) => (
                <i key={i} data-doan={x ? 'xong' : i === dang ? 'dang' : 'cho'} className={`h-1.5 min-w-0 flex-1 rounded-sm ${x ? 'bg-nhan' : i === dang ? mauDang : mauCho}`} />
            ))}
        </div>
    );
}
