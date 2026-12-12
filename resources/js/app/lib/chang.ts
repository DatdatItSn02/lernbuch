import { useEffect, useState } from 'react';
import { t } from '../i18n';

/**
 * Giao diện L, đợt 5c: sáu mức thẻ là sáu chặng leo núi Alps, độ cao tăng dần (docs/viec-giao-dien-l-dot-5c.md 1.1).
 * tam: điểm giữ khi cắt ảnh chặng (object-position), chọn sau khi xem ảnh.
 */
export type Chang = { muc: number; ma: 'tal' | 'wald' | 'wiese' | 'fels' | 'schnee' | 'gipfel'; duc: string; cao: number; tam: string };

export const CHANG: Chang[] = [
    { muc: 0, ma: 'tal', duc: 'das Tal', cao: 700, tam: '50% 60%' },
    { muc: 1, ma: 'wald', duc: 'der Wald', cao: 1200, tam: '50% 55%' },
    { muc: 2, ma: 'wiese', duc: 'die Wiese', cao: 1700, tam: '50% 50%' },
    { muc: 3, ma: 'fels', duc: 'der Fels', cao: 2200, tam: '50% 70%' },
    { muc: 4, ma: 'schnee', duc: 'der Schnee', cao: 2600, tam: '50% 60%' },
    { muc: 5, ma: 'gipfel', duc: 'der Gipfel', cao: 2962, tam: '50% 70%' },
];

export const tenChang = (i: number) => t(`chang.ten.${CHANG[i].ma}`);
export const moTaChang = (i: number) => t(`chang.moTa.${CHANG[i].ma}`);
export const anhChang = (i: number, co: 800 | 1600) => `/img/chang/${i}-${co}.jpg`;

const MOC = [10, 25, 50, 100, 250, 500, 1000];

/** Mốc kế tiếp của số từ ở đỉnh: mốc nhỏ nhất lớn hơn n trong 10, 25, 50, 100, 250, 500, 1000, rồi mỗi 1000. */
export function mocKe(n: number): number {
    return MOC.find((m) => m > n) ?? (Math.floor(n / 1000) + 1) * 1000;
}

/** Có nên giảm chuyển động không: theo máy (prefers-reduced-motion) hoặc Cài đặt (data-motion="reduce"). */
export function giamChuyenDong(): boolean {
    if (document.documentElement.dataset.motion === 'reduce') return true;
    if (typeof window.matchMedia !== 'function') return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Số chạy từ 0 tới đích khi vẽ lần đầu; giảm chuyển động thì trả đích ngay. */
export function useDemLen(dich: number, ms = 600): number {
    const [n, setN] = useState(0);
    const giam = giamChuyenDong();
    useEffect(() => {
        if (giam) return;
        let khung = 0;
        const dau = performance.now();
        const buoc = (luc: number) => {
            const p = Math.min(1, (luc - dau) / ms);
            setN(Math.round(dich * (1 - (1 - p) ** 3)));
            if (p < 1) khung = requestAnimationFrame(buoc);
        };
        khung = requestAnimationFrame(buoc);
        return () => cancelAnimationFrame(khung);
    }, [dich, ms, giam]);
    return giam ? dich : n;
}
