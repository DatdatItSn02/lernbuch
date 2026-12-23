import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import { useRef, useState, type RefObject } from 'react';
import { Link } from 'react-router';
import { cheDoBatDau, duongHocChuDe } from '../../lib/cheDoGanNhat';
import { useDuongNay } from '../../lib/duongVe';
import type { TienDoChuDe } from '../../lib/hoc';
import { useStore } from '../../state/store';
import { useTaiKhoan } from '../../state/taiKhoan';
import { t } from '../../i18n';
import { ChonCheDo } from '../ChonCheDo';
import { NutDinh } from '../NutDinh';
import { Phieu } from '../Phieu';
import { ThanhThuoc } from './ThanhThuoc';

/** Phiên học lấy tối đa chừng này thẻ đến hạn (máy chủ: PhienHoc::ON_TOI_DA). */
const ON_MOI_PHIEN = 50;

/** Lượt học kế của một chủ đề: bao nhiêu thẻ ôn, bao nhiêu từ mới (theo Cài đặt), và chữ trên nút nói đúng việc đó. */
function useLuot(tienDo: TienDoChuDe, laCau: boolean) {
    const { settings } = useStore();
    const moi = settings.newPerSession === 'all' ? tienDo.new : Math.min(settings.newPerSession, tienDo.new);
    const on = Math.min(tienDo.due, ON_MOI_PHIEN);
    const chu =
        on > 0 && moi > 0 ? t(laCau ? 'chuDeL.onVaHocCau' : 'chuDeL.onVaHoc', { on, moi })
        : on > 0 ? t('homNayL.onNThe', { n: on })
        : t(laCau ? 'chuDeL.hocNCau' : 'homNayL.hocNTu', { n: moi });
    return { co: on + moi > 0, chu };
}

type Props = {
    slug: string;
    tienDo: TienDoChuDe;
    /** Chủ đề Giao tiếp: đếm theo câu. */
    laCau?: boolean;
    /** Câu báo khi không còn gì để học. */
    het: string;
};

/** Nút học của một chủ đề (vào phiên bằng chế độ gần nhất), cạnh nút vuông mở phiếu chọn chế độ học (đợt 27g). */
export function NutHoc({ slug, tienDo, laCau = false, het, goc }: Props & { goc?: RefObject<HTMLDivElement | null> }) {
    const { toi } = useTaiKhoan();
    const duongNay = useDuongNay();
    const { co, chu } = useLuot(tienDo, laCau);
    const [mo, setMo] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);
    if (!co) return <p className="flex min-h-12 items-center font-semibold">{het}</p>;
    return (
        <>
            <div ref={goc} className="flex gap-2">
                <Link
                    to={duongHocChuDe(toi, slug)}
                    state={{ tu: duongNay }}
                    className="flex min-h-12 min-w-0 flex-1 items-center justify-center gap-2 rounded-md bg-nhan px-3 text-center font-bold text-on-nhan tabular-nums hover:bg-nhan-strong md:min-w-55 md:px-5"
                >
                    {chu}
                    <ArrowRight size={20} aria-hidden="true" className="shrink-0" />
                </Link>
                <button
                    ref={nut}
                    type="button"
                    aria-haspopup="dialog"
                    aria-label={t('chuDeL.doiCheDoNhan', { che: t(`cheDo.${cheDoBatDau(toi)}`) })}
                    title={t('chuDeL.doiCheDoNhan', { che: t(`cheDo.${cheDoBatDau(toi)}`) })}
                    onClick={() => setMo(true)}
                    className="grid size-12 shrink-0 place-items-center rounded-md border-[1.5px] border-line-strong text-ink hover:bg-sunken"
                >
                    <SlidersHorizontal size={20} aria-hidden="true" />
                </button>
            </div>
            {mo && (
                <Phieu tieuDe={t('cheDo.chon')} onDong={() => setMo(false)} nut={nut}>
                    <ChonCheDo chuDe={slug} nhan={t('cheDo.chon')} hang />
                </Phieu>
            )}
        </>
    );
}

/** Bản của nút học dính ở đáy màn điện thoại khi nút thật đã trôi khỏi màn (đặt ở cuối trang). */
export function NutHocDinh({ goc, slug, tienDo, laCau = false }: Omit<Props, 'het'> & { goc: RefObject<HTMLDivElement | null> }) {
    const { toi } = useTaiKhoan();
    const duongNay = useDuongNay();
    const { co, chu } = useLuot(tienDo, laCau);
    if (!co) return null;
    return (
        <NutDinh goc={goc}>
            <Link
                to={duongHocChuDe(toi, slug)}
                state={{ tu: duongNay }}
                tabIndex={-1}
                className="flex min-h-12 items-center justify-center gap-2 rounded-md bg-nhan px-5 text-center font-bold text-on-nhan tabular-nums"
            >
                {chu}
                <ArrowRight size={20} aria-hidden="true" className="shrink-0" />
            </Link>
        </NutDinh>
    );
}

/** Thanh ba màu và nút học xếp dọc: trang một bộ thẻ. */
export function HocChuDe(p: Props) {
    return (
        <div className="mt-4 max-w-2xl">
            <ThanhThuoc tienDo={p.tienDo} />
            <div className="mt-4">
                <NutHoc {...p} />
            </div>
        </div>
    );
}
