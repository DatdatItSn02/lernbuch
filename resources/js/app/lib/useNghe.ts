import { useCallback, useRef, useState } from 'react';
import { nghe } from './amThanh';
import { SPEAK_MESSAGES, type SpeakResult } from './speech';

/**
 * Bấm nghe một chữ hay câu tiếng Đức (đợt 27f): dang là khoá của nút đang đọc (để nút đó nhấp nháy), loi là câu báo khi máy không
 * đọc được. Bấm lại, hay bấm nút khác, thì lần bấm mới thay lần cũ.
 */
export function useNghe() {
    const [dang, setDang] = useState<string | null>(null);
    const [ketQua, setKetQua] = useState<SpeakResult>('ok');
    const lan = useRef(0);
    const phat = useCallback(async (chu: string, { khoa = chu, url = null, cham = false }: { khoa?: string; url?: string | null; cham?: boolean } = {}) => {
        const nay = ++lan.current;
        setDang(khoa);
        setKetQua('ok');
        const r = await nghe(chu, { url, cham });
        if (nay !== lan.current) return;
        setDang(null);
        setKetQua(r);
    }, []);
    return { dang, phat, loi: ketQua === 'ok' || ketQua === 'interrupted' ? null : SPEAK_MESSAGES[ketQua] };
}
