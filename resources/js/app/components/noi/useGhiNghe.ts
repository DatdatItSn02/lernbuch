// Ghi âm bằng micro rồi nghe lại, cạnh bài mẫu (đợt 18e; tách khỏi GhiNgheLai ở đợt 27f để thẻ từ có khung gọn). Bản ghi chỉ ở
// trong bộ nhớ trình duyệt: không gửi đi, không lưu; gỡ màn thì tắt micro và thu hồi địa chỉ blob.
import { useEffect, useMemo, useRef, useState } from 'react';
import { dungPhat, nghe as ngheChu } from '../../lib/amThanh';
import { useGiongMay } from '../../lib/docDong';
import { batDauGhi, LoiGhiAm, type LoiMicro, type PhienGhi } from '../../lib/ghiAm';
import type { Khoa } from '../../i18n';

export const SO_COT = 44;
export const CHU_MICRO: Record<LoiMicro, Khoa> = { 'tu-choi': 'phatAm.tuChoiMicro', 'khong-co': 'phatAm.khongCoMicro', loi: 'phatAm.loiGhi' };
export const dongHo = (giay: number) => `${Math.floor(giay / 60)}:${String(Math.floor(giay) % 60).padStart(2, '0')}`;

export type TrangThaiGhi = { o: 'san' } | { o: 'xin' } | { o: 'ghi'; giay: number } | { o: 'xong'; url: string; giay: number } | { o: 'loi'; loai: LoiMicro };
/** Bài mẫu; null: chưa cho xem hay không có. url: file âm thanh có sẵn. */
export type BaiMau = { chu: string; url?: string | null } | null;

/** Gom dãy mức âm về đúng số cột (lấy mức cao nhất của mỗi khoảng). */
export function gomSong(muc: number[], cot = SO_COT): number[] {
    if (muc.length === 0) return Array<number>(cot).fill(0);
    return Array.from({ length: cot }, (_, i) => {
        const a = Math.floor((i * muc.length) / cot);
        return Math.max(...muc.slice(a, Math.max(a + 1, Math.floor(((i + 1) * muc.length) / cot))));
    });
}

/** Chia bài mẫu thành câu: giọng của máy đọc từng câu (đoạn dài bị một số trình duyệt cắt giữa chừng). */
export const tachCau = (chu: string) =>
    chu
        .split(/(?<=[.!?…])\s+|\n+/)
        .map((x) => x.trim())
        .filter(Boolean);

export function useGhiNghe({ toiDaGiay, mau = null, onGhiXong }: { toiDaGiay: number; mau?: BaiMau; onGhiXong?: () => void }) {
    const [tt, setTt] = useState<TrangThaiGhi>({ o: 'san' });
    const [muc, setMuc] = useState<number[]>([]);
    const [ngheMinh, setNgheMinh] = useState(false);
    const [phan, setPhan] = useState(0);
    const [ngheFile, setNgheFile] = useState(false);
    const phien = useRef<PhienGhi | null>(null);
    const luot = useRef(0);
    const giay = useRef(0);
    const url = useRef<string | null>(null);
    const audio = useRef<HTMLAudioElement>(null);
    const mauChu = mau?.chu ?? '';
    const cauMau = useMemo(() => tachCau(mauChu).map((text) => ({ text })), [mauChu]);
    const may = useGiongMay(cauMau);

    const boUrl = () => {
        if (url.current) URL.revokeObjectURL(url.current);
        url.current = null;
    };
    useEffect(
        () => () => {
            luot.current++;
            phien.current?.huy();
            phien.current = null;
            boUrl();
            dungPhat();
        },
        [],
    );

    const imHet = () => {
        audio.current?.pause();
        may.dung();
        dungPhat();
        setNgheFile(false);
    };

    const xong = async (ma: number) => {
        const p = phien.current;
        if (!p || ma !== luot.current) return;
        phien.current = null;
        try {
            const blob = await p.dung();
            if (ma !== luot.current) return;
            boUrl();
            url.current = URL.createObjectURL(blob);
            setPhan(0);
            setTt({ o: 'xong', url: url.current, giay: Math.max(1, giay.current) });
            onGhiXong?.();
        } catch {
            if (ma === luot.current) setTt({ o: 'loi', loai: 'loi' });
        }
    };

    const ghi = async () => {
        imHet();
        const ma = ++luot.current;
        giay.current = 0;
        setMuc([]);
        setTt({ o: 'xin' });
        try {
            const p = await batDauGhi({
                toiDaGiay,
                onGiay: (g) => {
                    giay.current = g;
                    if (ma === luot.current) setTt((cu) => (cu.o === 'ghi' ? { o: 'ghi', giay: g } : cu));
                },
                onTuDung: () => void xong(ma),
                onMuc: (m) => {
                    if (ma === luot.current) setMuc((cu) => [...cu, m]);
                },
            });
            if (ma !== luot.current) return p.huy();
            phien.current = p;
            setTt({ o: 'ghi', giay: 0 });
        } catch (e) {
            if (ma === luot.current) setTt({ o: 'loi', loai: e instanceof LoiGhiAm ? e.loai : 'loi' });
        }
    };

    const bamMinh = () => {
        const a = audio.current;
        if (!a) return;
        if (ngheMinh) return a.pause();
        imHet();
        void a.play().catch(() => setNgheMinh(false));
    };
    const bamMau = async () => {
        if (may.dangPhat || ngheFile) return imHet();
        imHet();
        if (!mau?.url) return may.phatTu(0);
        setNgheFile(true);
        await ngheChu(mau.chu, { url: mau.url });
        setNgheFile(false);
    };

    return {
        tt,
        /** Mức âm đã nghe được của lượt ghi này (0 đến 1). */
        muc,
        cauMau,
        may,
        /** Đang nghe bản của mình, đang nghe bài mẫu; phan: đã nghe tới đâu của bản mình (0 đến 1). */
        ngheMinh,
        ngheMau: may.dangPhat || ngheFile,
        phan,
        ghi: () => void ghi(),
        dung: () => void xong(luot.current),
        bamMinh,
        bamMau: () => void bamMau(),
        /** Cho thẻ <audio> ẩn của bản vừa ghi. */
        audio: {
            ref: audio,
            preload: 'auto' as const,
            onPlay: () => setNgheMinh(true),
            onPause: () => setNgheMinh(false),
            onEnded: () => {
                setNgheMinh(false);
                setPhan(1);
            },
            // Bản ghi của Chrome không có độ dài trong file: tính theo số giây đã ghi
            onTimeUpdate: (e: { currentTarget: HTMLAudioElement }) => setPhan(tt.o === 'xong' ? Math.min(1, e.currentTarget.currentTime / tt.giay) : 0),
        },
    };
}
