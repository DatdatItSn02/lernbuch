import { useId } from 'react';

/** Công tắc bật tắt, kiểu YouTube (người dùng 30/12: rãnh mảnh, núm tròn nằm trên rãnh, bật thì đổi màu): tên và một câu tả bên trái, công tắc bên phải; bấm cả hàng cũng được. */
export function CongTac({ ten, moTa, bat, onDoi, tat = false }: { ten: string; moTa?: string; bat: boolean; onDoi: (bat: boolean) => void; tat?: boolean }) {
    const id = useId();
    return (
        <label className={`flex min-h-12 items-center gap-4 py-1.5 ${tat ? 'cursor-wait opacity-60' : 'cursor-pointer'}`}>
            <span className="min-w-0 flex-1">
                <span className="block font-semibold break-words">{ten}</span>
                {moTa && (
                    <span id={id} className="mt-0.5 block text-label text-ink-2">
                        {moTa}
                    </span>
                )}
            </span>
            <span className="relative grid h-6 w-10 shrink-0 items-center">
                <input
                    type="checkbox"
                    role="switch"
                    checked={bat}
                    disabled={tat}
                    aria-label={ten}
                    aria-describedby={moTa ? id : undefined}
                    onChange={(e) => onDoi(e.target.checked)}
                    className="peer absolute inset-0 size-full cursor-[inherit] appearance-none opacity-0"
                />
                <span
                    aria-hidden="true"
                    className="pointer-events-none mx-0.5 block h-3.5 rounded-full bg-line-strong/60 transition-colors duration-200 peer-checked:bg-pen/50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus"
                />
                <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0.5 left-0 size-5 rounded-full bg-paper shadow-[0_1px_4px_rgb(0_0_0/0.45)] transition-[translate,background-color] duration-200 peer-checked:translate-x-5 peer-checked:bg-pen dark:bg-ink-2 motion-reduce:transition-none"
                />
            </span>
        </label>
    );
}
