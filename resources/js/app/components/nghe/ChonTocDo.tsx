// Giao diện L, đợt 27e: dãy năm mốc tốc độ nghe (bản mẫu design/mau/dot-27/nghe.html), thay cho công tắc "0,75×".
import { Gauge } from 'lucide-react';
import { useId, useRef, type KeyboardEvent, type SyntheticEvent } from 'react';
import { t } from '../../i18n';
import { rung } from '../../lib/rung';
import { CAC_TOC_DO, tenTocDo, type TocDo } from '../../lib/tocDo';

const BUOC: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
const khongMatO = (e: SyntheticEvent) => e.preventDefault();

/**
 * nen: nằm trên nền tối của máy phát hay trên nền sáng của trang. giuO: bấm một mốc thì ô đang gõ vẫn giữ tiêu điểm
 * (chép chính tả: bàn phím điện thoại không đóng lại).
 */
export function ChonTocDo({
    tocDo,
    onDoi,
    nen = 'sang',
    giuO = false,
    className = '',
}: {
    tocDo: TocDo;
    onDoi: (x: TocDo) => void;
    nen?: 'sang' | 'toi';
    giuO?: boolean;
    className?: string;
}) {
    const id = useId();
    const nut = useRef<(HTMLButtonElement | null)[]>([]);
    const vt = CAC_TOC_DO.indexOf(tocDo);
    const toi = nen === 'toi';

    const doi = (i: number) => {
        if (i !== vt) rung('chon');
        onDoi(CAC_TOC_DO[i]);
    };
    const phim = (e: KeyboardEvent) => {
        const b = BUOC[e.key];
        const i = b ? (vt + b + CAC_TOC_DO.length) % CAC_TOC_DO.length : e.key === 'Home' ? 0 : e.key === 'End' ? CAC_TOC_DO.length - 1 : null;
        if (i === null) return;
        e.preventDefault();
        e.stopPropagation();
        doi(i);
        nut.current[i]?.focus();
    };

    return (
        <div data-toc-do className={`@container ${className}`}>
            <div className="flex items-center gap-2.5">
                {/* Chỗ hẹp dưới 19rem thì chỉ còn hình đồng hồ, chữ vẫn là tên đọc của dãy */}
                <span id={`${id}-ten`} className={`flex shrink-0 items-center gap-2 text-label font-semibold ${toi ? 'text-on-box-2' : 'text-ink-2'}`}>
                    <Gauge size={18} aria-hidden="true" />
                    <span className="@max-[19rem]:sr-only">{t('nghe.tocDo')}</span>
                </span>
                <div
                    role="radiogroup"
                    aria-labelledby={`${id}-ten`}
                    onKeyDown={phim}
                    className={`relative isolate grid min-w-0 flex-1 grid-cols-5 rounded-md p-0.5 ${toi ? 'bg-on-box/8' : 'bg-sunken'}`}
                >
                    {/* Ô nền trượt tới mốc vừa chọn */}
                    <span
                        aria-hidden="true"
                        style={{ transform: `translateX(${vt * 100}%)` }}
                        className={`absolute inset-y-0.5 left-0.5 -z-1 w-[calc((100%-0.25rem)/5)] rounded-[8px] transition-transform duration-300 ease-[var(--ease-lo-xo)] motion-reduce:transition-none ${toi ? 'bg-on-box' : 'bg-sheet shadow-raised'}`}
                    />
                    {CAC_TOC_DO.map((x, i) => (
                        <button
                            key={x}
                            ref={(el) => {
                                nut.current[i] = el;
                            }}
                            type="button"
                            role="radio"
                            aria-checked={i === vt}
                            tabIndex={i === vt ? 0 : -1}
                            onClick={() => doi(i)}
                            {...(giuO ? { onPointerDown: khongMatO, onMouseDown: khongMatO } : {})}
                            className={`min-h-11 min-w-0 rounded-[8px] text-label font-bold whitespace-nowrap tabular-nums transition-colors duration-200 ${
                                i === vt ? (toi ? 'text-box' : 'text-ink') : toi ? 'text-on-box-2 hover:text-on-box' : 'text-ink-2 hover:text-ink'
                            }`}
                        >
                            {tenTocDo(x)}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
