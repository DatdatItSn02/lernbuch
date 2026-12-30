// Giao diện L, đợt 27h (docs/viec-giao-dien-l-dot-27.md mục 8): dãy chọn một trong vài giá trị ở Cài đặt.
import type { ReactNode } from 'react';

/**
 * Tên bên trái, các giá trị bên phải trên cùng một hàng; điện thoại thì các giá trị xuống dòng dưới. Chỉ có chữ: mục đang chọn đậm, màu
 * nhấn, có gạch chân (người dùng 30/12: bỏ khung, thu gọn Cài đặt). Là nhóm radio thường nên chuột, chạm, phím mũi tên đều dùng được.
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
    return (
        <fieldset className="min-w-0 sm:flex sm:items-center sm:gap-6">
            {/* legend trôi bên trái để nằm cùng hàng với các giá trị */}
            <legend className={anTen ? 'sr-only' : `sm:float-left sm:min-w-0 sm:flex-1 ${to ? 'font-bold' : 'font-semibold'}`}>{ten}</legend>
            <div data-day-chon className="-ml-2 flex flex-wrap sm:-mr-2 sm:ml-0 sm:justify-end">
                {options.map((x) => {
                    const on = x.value === value;
                    return (
                        <label
                            key={String(x.value)}
                            data-chon={on || undefined}
                            className={`relative flex min-h-11 min-w-11 cursor-pointer items-center justify-center px-2 text-center text-label leading-tight whitespace-nowrap transition-colors duration-200 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-focus ${
                                on ? 'font-extrabold text-pen underline decoration-2 underline-offset-8' : 'font-semibold text-ink-2 hover:text-ink'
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
