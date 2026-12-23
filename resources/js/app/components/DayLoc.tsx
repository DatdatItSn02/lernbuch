import { useEffect, useRef, type ReactNode } from 'react';

/** Lớp của một ô lọc vuông bo (đợt 27g). */
export const LOP_O_LOC = (on: boolean) =>
    `flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-md border px-3 text-label font-semibold whitespace-nowrap transition-colors duration-200 ${
        on ? 'border-ink bg-tim-tint text-ink' : 'border-line bg-sheet text-ink-2 hover:border-line-strong hover:text-ink'
    }`;

/**
 * Hàng ô lọc một dòng, không đủ chỗ thì vuốt ngang; không bao giờ xuống hàng thứ hai (đợt 27g). Ô đang chọn nằm ngoài mép (mở thẳng một
 * mục ở cuối hàng) thì hàng tự cuộn cho thấy ô đó.
 */
export function DayLoc({ children, className = '' }: { children: ReactNode; className?: string }) {
    const khung = useRef<HTMLDivElement>(null);
    const daThay = useRef<Element | null>(null);
    useEffect(() => {
        const el = khung.current;
        const chon = el?.querySelector('[aria-current="page"], :checked') ?? null;
        // Chỉ cuộn khi ô được chọn vừa đổi, để không giật lại chỗ người dùng đang vuốt
        if (!el || !chon || chon === daThay.current) return;
        daThay.current = chon;
        const o = (chon.closest('a, label') ?? chon).getBoundingClientRect();
        const k = el.getBoundingClientRect();
        if (o.right > k.right) el.scrollLeft += o.right - k.right + 20;
        else if (o.left < k.left) el.scrollLeft -= k.left - o.left + 20;
    });
    return <div ref={khung} className={`flex items-center gap-1.5 overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}>{children}</div>;
}

/** Một nhóm chọn một trong hàng ô lọc (radio thường: chuột, chạm, phím mũi tên). */
export function NhomLoc<T extends string>({ ten, name, value, options, onChange }: { ten: string; name: string; value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void }) {
    return (
        <fieldset className="flex shrink-0 gap-1.5">
            <legend className="sr-only">{ten}</legend>
            {options.map((o) => (
                <label key={o.value} className={`relative ${LOP_O_LOC(o.value === value)} has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-focus`}>
                    <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} className="absolute inset-0 cursor-pointer appearance-none opacity-0" />
                    {o.label}
                </label>
            ))}
        </fieldset>
    );
}
