import { useEffect, useRef, useState } from 'react';
import { dongHo } from '../../lib/deLuyen';

/** Giây hiện tại, đếm lại mỗi giây. */
function useBay(): number {
    const [bay, setBay] = useState(() => Date.now() / 1000);
    useEffect(() => {
        const dem = window.setInterval(() => setBay(Date.now() / 1000), 1000);
        return () => window.clearInterval(dem);
    }, []);
    return bay;
}

/** Số giây còn lại của lượt làm đề; hết giờ thì gọi khiHet đúng một lần. */
export function useConLai(hanChot: number, khiHet?: () => void): number {
    const con = hanChot - useBay();
    const daHet = useRef(false);
    const goiHet = useRef(khiHet);
    useEffect(() => {
        goiHet.current = khiHet;
    });
    useEffect(() => {
        if (con <= 0 && !daHet.current) {
            daHet.current = true;
            goiHet.current?.();
        }
    }, [con]);
    return con;
}

/** Đồng hồ đếm ngược của đề (đợt 21): dùng ở trang đề và ở dải đầu mọi phần. */
export function SoGio({ con, className = '' }: { con: number; className?: string }) {
    return (
        <span role="timer" className={`font-display leading-none font-extrabold tabular-nums ${className}`}>
            {dongHo(con)}
        </span>
    );
}

export const con5Phut = (con: number) => con <= 300 && con > 0;
