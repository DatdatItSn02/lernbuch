// Giao diện L, đợt 27g: dải bìa các chương trên điện thoại, vuốt ngang có khớp. Bìa nào vào giữa thì chương đó được chọn
// (bản mẫu design/mau/dot-27/chu-de.html). Quán tính và khớp là của trình duyệt, ở đây chỉ đọc chỗ đang cuộn.
import { useCallback, useEffect, useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react';
import { xongMuc, type MucXem } from '../../lib/cayChuDe';
import { giamChuyenDong } from '../../lib/chang';
import { t } from '../../i18n';
import { BiaLon } from './BiaLon';

/** Bìa nằm gần giữa dải nhất. */
export function oGiua(dai: HTMLElement): number {
    const giua = dai.scrollLeft + dai.clientWidth / 2;
    let gan = 0;
    let xa = Infinity;
    [...dai.children].forEach((e, i) => {
        const o = e as HTMLElement;
        const d = Math.abs(o.offsetLeft + o.offsetWidth / 2 - giua);
        if (d < xa) [gan, xa] = [i, d];
    });
    return gan;
}

/** Tự cuộn tới một bìa mà quá ngần này vẫn chưa tới (người dùng chen ngang) thì thôi, nghe cuộn lại như thường. */
const CHO_CUON_MS = 900;
/**
 * Dải đứng yên chừng này thì lần vuốt (kể cả quán tính) coi như xong. Đủ dài cho máy chậm: hai lần báo cuộn có lúc cách nhau hơn 300ms,
 * mức cũ, khi đó dải tưởng đã thôi vuốt và kéo bìa về chỗ cũ (28/12, test trình duyệt hỏng hai lần trên máy CI chậm).
 */
const NGUNG_VUOT_MS = 1200;

export function DaiChuong({ ds, k, onChon }: { ds: MucXem[]; k: number; onChon: (k: number) => void }) {
    const dai = useRef<HTMLDivElement>(null);
    // Đang tự cuộn tới bìa này (bấm nút, chọn trong phiếu): các bìa lướt qua trên đường không được chọn
    const dich = useRef<number | null>(null);
    const hen = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const khung = useRef(0);
    const vuaVuot = useRef(false);
    // Người dùng đang vuốt dải (chạm, bánh xe chuột, bàn di). Dải tự nhảy vì dàn trang lại (xoay máy, chụp cả trang) thì không đổi chương
    const dangVuot = useRef(false);
    const ngung = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const nay = useRef(k);

    const canGiua = useCallback((i: number, muot: boolean) => {
        const el = dai.current;
        const o = el?.children[i] as HTMLElement | undefined;
        if (!el || !o || el.clientWidth === 0) return;
        const left = o.offsetLeft + o.offsetWidth / 2 - el.clientWidth / 2;
        if (Math.abs(el.scrollLeft - left) < 2) return;
        dich.current = i;
        clearTimeout(hen.current);
        hen.current = setTimeout(() => (dich.current = null), CHO_CUON_MS);
        el.scrollTo?.({ left, behavior: muot && !giamChuyenDong() ? 'smooth' : 'instant' });
    }, []);

    useLayoutEffect(() => canGiua(nay.current, false), [canGiua]);
    useEffect(() => {
        nay.current = k;
        if (vuaVuot.current) vuaVuot.current = false;
        else canGiua(k, true);
    }, [k, canGiua]);
    // Xoay máy, đổi cỡ cửa sổ: giữ bìa đang chọn ở giữa
    useEffect(() => {
        const el = dai.current;
        if (!el || typeof ResizeObserver === 'undefined') return;
        const ro = new ResizeObserver(() => canGiua(nay.current, false));
        ro.observe(el);
        return () => ro.disconnect();
    }, [canGiua]);
    useEffect(
        () => () => {
            clearTimeout(hen.current);
            clearTimeout(ngung.current);
            cancelAnimationFrame(khung.current);
        },
        [],
    );

    const batVuot = () => {
        dich.current = null;
        dangVuot.current = true;
    };
    const khiCuon = () => {
        clearTimeout(ngung.current);
        ngung.current = setTimeout(() => (dangVuot.current = false), NGUNG_VUOT_MS);
        cancelAnimationFrame(khung.current);
        khung.current = requestAnimationFrame(() => {
            if (!dai.current || dai.current.clientWidth === 0) return;
            const i = oGiua(dai.current);
            if (dich.current !== null) {
                if (i === dich.current) dich.current = null;
                return;
            }
            if (i === nay.current) return;
            if (!dangVuot.current) return canGiua(nay.current, false);
            vuaVuot.current = true;
            onChon(i);
        });
    };
    const phim = (e: KeyboardEvent) => {
        const toi = e.key === 'ArrowRight' ? k + 1 : e.key === 'ArrowLeft' ? k - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? ds.length - 1 : null;
        if (toi === null || toi < 0 || toi >= ds.length) return;
        e.preventDefault();
        onChon(toi);
    };

    return (
        <div
            ref={dai}
            role="group"
            aria-label={t('chuDeL.dai')}
            tabIndex={0}
            onScroll={khiCuon}
            onPointerDown={batVuot}
            onWheel={batVuot}
            onKeyDown={phim}
            style={{ '--o': 'min(60vw, 23rem)' } as CSSProperties}
            className="relative left-1/2 mt-2 flex w-screen -translate-x-1/2 snap-x snap-mandatory gap-2.5 overflow-x-auto overflow-y-hidden overscroll-x-contain px-[calc((100vw-var(--o))/2)] py-1.5 [scrollbar-width:none] min-[56rem]:hidden [&::-webkit-scrollbar]:hidden"
        >
            {ds.map((m, i) => (
                <button
                    key={m.ma}
                    type="button"
                    tabIndex={-1}
                    aria-current={i === k || undefined}
                    aria-label={`${m.nhan}. ${m.ten}`}
                    onClick={() => onChon(i)}
                    className={`lb-yen relative aspect-video w-[var(--o)] shrink-0 snap-center overflow-hidden rounded-[16px] transition-[scale] duration-300 motion-reduce:transition-none ${i === k ? 'shadow-sheet' : 'scale-[0.94]'}`}
                >
                    <BiaLon b={m.bia} nhan={m.nhan} sizes="(min-width: 38rem) 23rem, 60vw" uuTien={Math.abs(i - k) <= 1} mo={i !== k} />
                    {m.bia && (
                        <span
                            aria-hidden="true"
                            className={`absolute top-2.5 left-2.5 grid h-7.5 min-w-7.5 place-items-center rounded-[8px] px-2 font-display font-extrabold tabular-nums shadow-[0_1px_5px_rgb(15_18_28/0.3)] ${xongMuc(m) ? 'bg-gp-meo-nen text-success-ink' : 'bg-paper text-ink'}`}
                        >
                            {m.nhan}
                        </span>
                    )}
                </button>
            ))}
        </div>
    );
}
