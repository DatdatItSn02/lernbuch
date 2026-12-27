import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { bia } from '../../lib/bia';
import { BiaLon } from '../chuDe/BiaLon';
import { ThanhDoan } from '../ThanhDoan';

/** Nhiều bài hơn chừng này thì các đoạn quá mảnh, thanh tiến độ vẽ liền. */
const NHIEU_DOAN = 40;

type Props = {
    /** Ảnh của kỹ năng (lib/bia.ts). */
    anh: string;
    /** Từng bài của cấp đang xem đã làm chưa, theo thứ tự. */
    xong: boolean[];
    /** Bài nên làm lúc này: vị trí trong danh sách, tên, nơi mở và chữ của nút. */
    tiep: { i: number; ten: string; lang: string; to: string; nut: string; state?: object } | null;
    /** Câu đọc của thanh tiến độ. */
    nhanTienDo: string;
    /** Thay cho bài tiếp khi không còn bài nào để làm. */
    children?: ReactNode;
};

/** Thanh tiến độ của một danh sách: mỗi bài một đoạn, quá nhiều bài thì vẽ liền. */
export function ThanhTienDo({ xong, chon, nhan }: { xong: boolean[]; chon?: number; nhan: string }) {
    if (xong.length <= NHIEU_DOAN) return <ThanhDoan xong={xong} chon={chon} cao="h-[5px]" nhan={nhan} />;
    return (
        <div role="img" aria-label={nhan} data-thanh-lien className="h-[5px] overflow-hidden rounded-sm bg-line">
            <span className="block h-full rounded-sm bg-nhan" style={{ width: `${(xong.filter(Boolean).length / xong.length) * 100}%` }} />
        </div>
    );
}

/**
 * Khối đầu của một danh sách luyện (đợt 27i): ảnh của kỹ năng, thanh tiến độ, tên bài nên làm lúc này và nút chính của trang. Cùng thứ
 * tự với một chương ở trang Chủ đề. Điện thoại: ảnh trên, chữ dưới; máy tính bảng: ảnh bên trái; máy tính: cột trái, đứng yên khi cuộn.
 */
export function KhoiTiep({ anh, xong, tiep, nhanTienDo, children }: Props) {
    return (
        <section data-khoi-tiep className="overflow-hidden rounded-lg border border-line bg-sheet shadow-sheet md:max-[56rem]:grid md:max-[56rem]:grid-cols-2">
            <div className="relative aspect-[2/1] md:max-[56rem]:aspect-auto md:max-[56rem]:min-h-52 min-[56rem]:aspect-[16/10]">
                <BiaLon b={bia(anh)} nhan="" sizes="(min-width: 56rem) 22.5rem, (min-width: 48rem) 50vw, 100vw" uuTien />
            </div>
            <div className="flex flex-col justify-center p-4 pt-3 md:max-[56rem]:p-6">
                <ThanhTienDo xong={xong} chon={tiep?.i} nhan={nhanTienDo} />
                {tiep ? (
                    <>
                        <h2 lang={tiep.lang} className="mt-3.5 font-display text-title leading-tight font-bold break-words hyphens-auto">
                            {tiep.ten}
                        </h2>
                        <Link
                            to={tiep.to}
                            state={tiep.state}
                            aria-label={`${tiep.nut}: ${tiep.ten}`}
                            className="mt-3.5 flex min-h-12 items-center justify-center gap-2 rounded-md bg-nhan px-4 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong"
                        >
                            {tiep.nut}
                            <ArrowRight size={20} aria-hidden="true" />
                        </Link>
                    </>
                ) : (
                    children
                )}
            </div>
        </section>
    );
}
