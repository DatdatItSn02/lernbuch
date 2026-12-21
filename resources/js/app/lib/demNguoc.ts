// Giao diện L, đợt 17b: đếm ngược thời gian giữ đơn ở màn Thanh toán.
import { useCallback, useEffect, useState } from 'react';

/** Số giây còn lại → chữ đồng hồ: từ một giờ trở lên "HH:MM:SS", dưới một giờ "MM:SS". */
export function chuConLai(giay: number): string {
    const s = Math.max(0, Math.floor(giay));
    const hai = (n: number) => String(n).padStart(2, '0');
    const g = Math.floor(s / 3600);
    return (g > 0 ? `${hai(g)}:` : '') + `${hai(Math.floor((s % 3600) / 60))}:${hai(s % 60)}`;
}

/** Giây còn lại tới mốc `het` (giây Unix), cập nhật mỗi giây; null khi không có mốc. */
export function useConLai(het: number | null): number | null {
    const tinh = useCallback(() => (het === null ? null : Math.max(0, het - Math.floor(Date.now() / 1000))), [het]);
    const [con, setCon] = useState(tinh);
    useEffect(() => {
        const hen = setInterval(() => setCon(tinh()), 1000);
        return () => clearInterval(hen);
    }, [tinh]);
    return con;
}
