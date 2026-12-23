import { useId } from 'react';

/** Công tắc bật tắt (đợt 27h), vuông bo như mọi nút của giao diện L: tên và một câu tả bên trái, công tắc bên phải; bấm cả hàng cũng được. */
export function CongTac({ ten, moTa, bat, onDoi, tat = false }: { ten: string; moTa?: string; bat: boolean; onDoi: (bat: boolean) => void; tat?: boolean }) {
    const id = useId();
    return (
        <label className={`flex min-h-14 items-center gap-4 py-2 ${tat ? 'cursor-wait opacity-60' : 'cursor-pointer'}`}>
            <span className="min-w-0 flex-1">
                <span className="block font-semibold break-words">{ten}</span>
                {moTa && (
                    <span id={id} className="mt-0.5 block text-label text-ink-2">
                        {moTa}
                    </span>
                )}
            </span>
            <span className="relative h-8 w-13 shrink-0">
                <input
                    type="checkbox"
                    role="switch"
                    checked={bat}
                    disabled={tat}
                    aria-label={ten}
                    aria-describedby={moTa ? id : undefined}
                    onChange={(e) => onDoi(e.target.checked)}
                    className="peer absolute inset-0 size-full cursor-[inherit] appearance-none rounded-[10px] opacity-0"
                />
                <span
                    aria-hidden="true"
                    className="pointer-events-none block size-full rounded-[10px] bg-line-strong transition-colors duration-200 peer-checked:bg-success-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus"
                />
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1 left-1 size-6 rounded-[7px] bg-sheet transition-transform duration-300 ease-[var(--ease-lo-xo)] peer-checked:translate-x-5 motion-reduce:transition-none"
                />
            </span>
        </label>
    );
}
