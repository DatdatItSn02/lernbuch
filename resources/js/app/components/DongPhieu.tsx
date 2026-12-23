import type { LucideIcon } from 'lucide-react';

/** Một việc trong phiếu của nút ba chấm (thẻ từ, bộ thẻ): hình trong ô vuông, tên việc, câu nói thêm khi cần. nguy: việc xoá. */
export function DongPhieu({ Hinh, chu, phu, khoa = false, nguy = false, onClick }: { Hinh: LucideIcon; chu: string; phu?: string; khoa?: boolean; nguy?: boolean; onClick: () => void }) {
    return (
        <li>
            <button type="button" disabled={khoa} onClick={onClick} className="lb-hang flex min-h-14 w-full items-center gap-3 rounded-md px-2 py-2 text-left transition-colors duration-200 hover:bg-sunken disabled:opacity-60">
                <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-md ${nguy ? 'bg-danger-tint text-danger-ink' : 'bg-sunken'}`}>
                    <Hinh size={20} />
                </span>
                <span className="min-w-0">
                    <span className={`block leading-tight font-bold ${nguy ? 'text-danger-ink' : ''}`}>{chu}</span>
                    {phu && <span className="mt-0.5 block text-label text-ink-2">{phu}</span>}
                </span>
            </button>
        </li>
    );
}
