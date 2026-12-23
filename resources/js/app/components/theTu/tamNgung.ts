import { useState } from 'react';
import { suaHoacCho } from '../../lib/ghiSau';
import { tamNgungTrenMay } from '../../lib/offline';
import { quenDaTai } from '../../lib/useApi';

/** Tạm ngưng hay học lại một thẻ (G3 tuần 5). doi trả true khi đã đổi (mất mạng thì cất vào hàng ghi sau, cũng tính là đã đổi). */
export function useTamNgung(theId: number, dangNgung: boolean) {
    const [ngung, setNgung] = useState(dangNgung);
    const [loi, setLoi] = useState(false);
    const [dangGui, setDangGui] = useState(false);
    const doi = async (): Promise<boolean> => {
        setLoi(false);
        setDangGui(true);
        try {
            const r = await suaHoacCho<{ data: { suspended: boolean } }>(`/the/${theId}/tam-ngung`, { suspended: !ngung });
            const moi = r === 'cho' ? !ngung : r.data.suspended;
            setNgung(moi);
            void tamNgungTrenMay(theId, moi);
            if (r !== 'cho') quenDaTai();
            return true;
        } catch {
            setLoi(true);
            return false;
        } finally {
            setDangGui(false);
        }
    };
    return { ngung, doi, loi, dangGui };
}
