import { useEffect, useRef, useState } from 'react';
import { giamChuyenDong } from '../state/store';

/**
 * Giao diện L, đợt 12: số đếm lên từ `tu` tới `den` (đường cong 1 - (1 - p)^3), chờ `cho` ms rồi chạy trong `ms` ms.
 * Giảm chuyển động thì trả `den` ngay. `den` đổi thì đếm tiếp từ số đang hiện.
 */
export function useDemLen(den: number, tuyChon: { tu?: number; ms?: number; cho?: number } = {}): number {
    const { tu = 0, ms = 750, cho = 450 } = tuyChon;
    const giam = giamChuyenDong();
    const [so, setSo] = useState(tu);
    const dangHien = useRef(tu);

    useEffect(() => {
        if (giam) return;
        const batDau = dangHien.current;
        if (batDau === den) return;
        let khung = 0;
        const t0 = performance.now() + cho;
        const buoc = (luc: number) => {
            const p = Math.min(1, Math.max(0, (luc - t0) / ms));
            const q = 1 - Math.pow(1 - p, 3);
            const moi = Math.round(batDau + (den - batDau) * q);
            dangHien.current = moi;
            setSo(moi);
            if (p < 1) khung = requestAnimationFrame(buoc);
        };
        khung = requestAnimationFrame(buoc);
        return () => cancelAnimationFrame(khung);
    }, [den, ms, cho, giam]);

    return giam ? den : so;
}
