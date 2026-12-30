// Giao diện L, đợt 18b (docs/viec-giao-dien-l-dot-18.md mục 4, 12.5): biết đang đọc tới câu nào, chữ nào của lời thoại.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { phanDaPhat } from './amThanh';
import { mayGiongMay, MOC_AO, type CauDoc } from './mayGiongMay';
import { cauDangPhat } from './nghe';
import type { TocDo } from './tocDo';
import type { MayPhat, TrangThaiPhat } from './youtube';

/** Câu có mốc thời gian (file, YouTube) hoặc mốc ảo (giọng máy). */
export type CauCoMoc = { start_ms: number | null; end_ms?: number | null; text: string };
/** Đang ở câu i, đã đọc kyTu ký tự của câu. */
export type ViTriDoc = { i: number; kyTu: number };

/** Ước tính khi trình duyệt không báo từng chữ: mỗi ký tự 65 ms ở tốc độ thường. */
export const MS_MOI_KY_TU = 65;
const NHIP_MS = 100;

/**
 * Vị trí đang đọc. Đọc theo câu: gọi onDoc(i, null) lúc bắt đầu câu; câu phát từ file giọng Lernbuch thì chia đều độ dài thật của file;
 * giọng của máy thì gọi onDoc(i, k) khi trình duyệt báo tới ký tự k (Chrome máy tính, Safari), không báo thì ước tính theo độ dài.
 * File cả bài, YouTube: chia đều khoảng thời gian của câu.
 */
export function useDoc({ cau, may, dangPhat, tocDo }: { cau: readonly CauCoMoc[]; may: RefObject<MayPhat | null>; dangPhat: boolean; tocDo: TocDo }) {
    const [nay, setNay] = useState<ViTriDoc>({ i: 0, kyTu: 0 });
    const moc = useRef<{ i: number; luc: number; coChu: boolean } | null>(null);

    const onDoc = useCallback((i: number, kyTu: number | null) => {
        if (kyTu === null) moc.current = { i, luc: Date.now(), coChu: false };
        else if (moc.current) moc.current.coChu = true;
        setNay({ i, kyTu: kyTu ?? 0 });
    }, []);

    useEffect(() => {
        if (!dangPhat) return;
        const h = setInterval(() => {
            const m = moc.current;
            if (m) {
                const phan = phanDaPhat();
                if (phan !== null) setNay({ i: m.i, kyTu: Math.floor(phan * (cau[m.i]?.text.length ?? 0)) });
                else if (!m.coChu) setNay({ i: m.i, kyTu: Math.min(cau[m.i]?.text.length ?? 0, Math.floor(((Date.now() - m.luc) * tocDo) / MS_MOI_KY_TU)) });
                return;
            }
            const ms = may.current?.viTriMs();
            if (ms === null || ms === undefined) return;
            const i = cauDangPhat(cau, ms);
            const c = cau[i];
            if (!c || c.start_ms === null) return;
            const het = c.end_ms ?? cau[i + 1]?.start_ms ?? c.start_ms + c.text.length * MS_MOI_KY_TU;
            setNay({ i, kyTu: Math.floor(Math.max(0, Math.min(1, (ms - c.start_ms) / Math.max(1, het - c.start_ms))) * c.text.length) });
        }, NHIP_MS);
        return () => clearInterval(h);
    }, [dangPhat, tocDo, cau, may]);

    return { nay, onDoc };
}

/** Đưa mốc đang chọn vào máy phát: lúc đổi mốc, lúc máy sẵn sàng, và mỗi lần bắt đầu phát (YouTube phát bằng nút của nó). */
export function useMocVaoMay(may: RefObject<MayPhat | null>, trangThai: TrangThaiPhat | null, tocDo: TocDo) {
    useEffect(() => {
        if (trangThai !== 'dang-tai' && trangThai !== 'loi') may.current?.datTocDo(tocDo);
    }, [may, trangThai, tocDo]);
}

/** Máy đọc lời thoại theo câu (mayGiongMay.ts): hội thoại khoá học, nghe hiểu của bài không có file cả bài. */
export function useGiongMay(lines: readonly CauDoc[], tocDo: TocDo = 1) {
    const may = useRef<MayPhat | null>(null);
    const [trangThai, setTrangThai] = useState<TrangThaiPhat>('san-sang');
    const [daPhat, setDaPhat] = useState(false);
    // Dựng lại máy chỉ khi lời thoại đổi thật (mảng mới cùng nội dung sau mỗi lần cha vẽ lại thì giữ máy, không ngắt giọng)
    const khoa = JSON.stringify(lines.map((c) => [c.speaker ?? '', c.text]));
    const [cau, setCau] = useState(() => coMocAo(khoa));
    const khoaCu = useRef(khoa);
    const dangPhat = trangThai === 'dang-phat';
    const { nay, onDoc } = useDoc({ cau, may, dangPhat, tocDo });

    // useLayoutEffect: máy dựng xong trước khi nút Phát hiện ra. Để ở useEffect thì cú bấm đầu rơi vào khoảng trống khi máy đang bận.
    useLayoutEffect(() => {
        const ds = coMocAo(khoa);
        if (khoaCu.current !== khoa) {
            khoaCu.current = khoa;
            setCau(ds);
        }
        const m = mayGiongMay(ds, setTrangThai, onDoc);
        may.current = m;
        return () => {
            m.huy();
            may.current = null;
        };
    }, [khoa, onDoc]);

    // Sau hiệu ứng dựng máy ở trên: máy mới cũng nhận mốc đang chọn
    useLayoutEffect(() => may.current?.datTocDo(tocDo), [tocDo, khoa]);

    const phatTu = (i: number) => {
        if (!cau[i]) return;
        setDaPhat(true);
        may.current?.phat(i * MOC_AO, null);
    };
    return {
        so: cau.length,
        cau,
        trangThai,
        dangPhat,
        /** Đã bấm nghe lần nào chưa. */
        daPhat,
        nay,
        phatTu,
        phatDung: () => {
            if (dangPhat) may.current?.dung();
            else if (daPhat && trangThai !== 'loi') may.current?.tiepTuc();
            else phatTu(0);
        },
        dung: () => {
            if (dangPhat) may.current?.dung();
        },
    };
}

const coMocAo = (khoa: string) => (JSON.parse(khoa) as [string, string][]).map(([speaker, text], i) => ({ speaker, text, start_ms: i * MOC_AO, end_ms: i * MOC_AO + MOC_AO - 1 }));

/** Chia câu thành chữ và khoảng trắng; mỗi chữ: đã đọc, đang đọc, chưa tới (theo số ký tự đã đọc). */
export function chuTheoViTri(text: string, kyTu: number): { chu: string; o: 'da' | 'nay' | 'chua' | 'trang' }[] {
    let vt = 0;
    return text
        .split(/(\s+)/)
        .filter((x) => x !== '')
        .map((chu) => {
            const dau = vt;
            vt += chu.length;
            if (/^\s+$/.test(chu)) return { chu, o: 'trang' as const };
            return { chu, o: kyTu >= vt ? ('da' as const) : kyTu >= dau ? ('nay' as const) : ('chua' as const) };
        });
}
