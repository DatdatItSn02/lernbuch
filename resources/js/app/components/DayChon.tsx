// Giao diện L, đợt 27h (docs/viec-giao-dien-l-dot-27.md mục 8): dãy chọn một trong vài giá trị ở Cài đặt.
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

type O = { x: number; y: number; w: number; h: number };

/**
 * Các ô liền nhau trên một nền lõm, ô nền trượt tới mục đang chọn. Là nhóm radio thường nên chuột, chạm, phím mũi tên đều dùng được.
 * Không đủ chỗ thì xuống hàng, ô nền vẫn trượt đúng chỗ.
 */
export function DayChon<T extends string | number>({
    ten,
    name,
    value,
    options,
    onChange,
    anTen = false,
    to = false,
}: {
    ten: string;
    name: string;
    value: T | null;
    /** doc: tên đọc đầy đủ khi chữ trên ô viết tắt ("B1" đọc là "B1 · Trung cấp"). */
    options: { value: T; label: ReactNode; doc?: string }[];
    onChange: (v: T) => void;
    /** Tên chỉ cho trình đọc màn hình (ô chứa đã có tiêu đề cùng chữ). */
    anTen?: boolean;
    /** Tên là tiêu đề của cả ô chứa, không phải của một phần trong ô. */
    to?: boolean;
}) {
    const khung = useRef<HTMLDivElement>(null);
    const [o, setO] = useState<O | null>(null);
    // Đo chỗ của ô đang chọn; lần đầu đặt thẳng vào chỗ, từ lần sau mới trượt
    const [truot, setTruot] = useState(false);

    useLayoutEffect(() => {
        const el = khung.current;
        if (!el) return;
        const do_ = () => {
            const chon = el.querySelector<HTMLElement>('[data-chon]');
            setO(chon && chon.offsetWidth > 0 ? { x: chon.offsetLeft, y: chon.offsetTop, w: chon.offsetWidth, h: chon.offsetHeight } : null);
        };
        do_();
        const bat = requestAnimationFrame(() => setTruot(true));
        if (typeof ResizeObserver === 'undefined') return () => cancelAnimationFrame(bat);
        const ro = new ResizeObserver(do_);
        ro.observe(el);
        return () => {
            cancelAnimationFrame(bat);
            ro.disconnect();
        };
    }, [value, options.length]);

    return (
        <fieldset className="min-w-0">
            <legend className={anTen ? 'sr-only' : to ? 'mb-3 text-title leading-tight font-bold' : 'mb-2.5 font-semibold'}>{ten}</legend>
            <div ref={khung} data-day-chon className="relative isolate flex flex-wrap rounded-md bg-sunken p-0.5">
                {o && (
                    <span
                        aria-hidden="true"
                        style={{ width: o.w, height: o.h, transform: `translate(${o.x}px, ${o.y}px)` }}
                        className={`absolute top-0 left-0 -z-1 rounded-[10px] bg-sheet shadow-raised dark:bg-[color-mix(in_oklch,var(--color-ink)_18%,var(--color-sheet))] ${truot ? 'transition-[transform,width] duration-300 ease-[var(--ease-lo-xo)] motion-reduce:transition-none' : ''}`}
                    />
                )}
                {options.map((x) => {
                    const on = x.value === value;
                    return (
                        <label
                            key={String(x.value)}
                            data-chon={on || undefined}
                            className={`relative flex min-h-11 min-w-max flex-1 cursor-pointer items-center justify-center rounded-[10px] px-2 text-center text-label leading-tight font-bold whitespace-nowrap transition-colors duration-200 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-focus ${
                                on ? `text-ink ${o ? '' : 'bg-sheet'}` : 'text-ink-2 hover:text-ink'
                            }`}
                        >
                            <input type="radio" name={name} checked={on} aria-label={x.doc} onChange={() => onChange(x.value)} className="absolute inset-0 cursor-pointer appearance-none opacity-0" />
                            {x.label}
                        </label>
                    );
                })}
            </div>
        </fieldset>
    );
}
