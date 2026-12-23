import type { LucideIcon } from 'lucide-react';

/** Ô vuông bo góc có biểu tượng, đứng đầu tiêu đề của một khối việc (đợt 27). className: màu nền và màu nét. */
export function OBieuTuong({ icon: Icon, className }: { icon: LucideIcon; className: string }) {
    return (
        <span aria-hidden="true" className={`grid size-8.5 shrink-0 place-items-center rounded-[9px] ${className}`}>
            <Icon size={20} />
        </span>
    );
}
