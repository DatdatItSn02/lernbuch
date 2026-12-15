import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { laGiaoDienL } from '../lib/giaoDien';

/** Giao diện L: nội dung nằm sau một nút; mở thì tiêu điểm vào ô nhập đầu tiên, đóng lại vẫn giữ điều đã gõ. Giao diện cũ: hiện luôn. */
export function SauNut({ nhan, children }: { nhan: string; children: ReactNode }) {
    const [mo, setMo] = useState(false);
    const [daMo, setDaMo] = useState(false);
    const vung = useId();
    const khung = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (mo) khung.current?.querySelector<HTMLElement>('input, textarea, select')?.focus();
    }, [mo]);

    if (!laGiaoDienL()) return <>{children}</>;
    return (
        <>
            <button
                type="button"
                aria-expanded={mo}
                aria-controls={vung}
                onClick={() => {
                    setMo((x) => !x);
                    setDaMo(true);
                }}
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken"
            >
                {nhan}
            </button>
            <div id={vung} ref={khung} hidden={!mo} className="mt-4">
                {daMo && children}
            </div>
        </>
    );
}
