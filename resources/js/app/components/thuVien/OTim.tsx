import { Search } from 'lucide-react';
import type { Ref } from 'react';

/** Ô tìm của một danh sách (đợt 27i): kính lúp trong ô, tên ô là chữ gợi ý. */
export function OTim({ nhan, value, onChange, oRef, onThoat, className = '' }: { nhan: string; value: string; onChange: (chu: string) => void; oRef?: Ref<HTMLInputElement>; onThoat?: () => void; className?: string }) {
    return (
        <div className={`relative ${className}`}>
            <Search size={18} aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink-2" />
            <input
                ref={oRef}
                type="search"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key !== 'Escape') return;
                    e.preventDefault();
                    if (value) onChange('');
                    else onThoat?.();
                }}
                aria-label={nhan}
                placeholder={nhan}
                autoComplete="off"
                className="min-h-12 w-full rounded-md border border-line-strong bg-sheet pr-3 pl-10.5 placeholder:text-ink-2"
            />
        </div>
    );
}
