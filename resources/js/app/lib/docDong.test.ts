import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chuTheoViTri, MS_MOI_KY_TU, useDoc, useGiongMay } from './docDong';
import type { MayPhat } from './youtube';
import { fakeSpeech } from '../../test/fakeSpeech';

// Giao diện L, đợt 18b: vị trí đang đọc theo giọng máy (có và không có onboundary) và theo mốc thời gian.

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

const CAU = [
    { start_ms: 0, end_ms: 2000, text: 'Guten Tag.' },
    { start_ms: 2000, end_ms: null, text: 'Wie geht es dir?' },
];
const mayGia = (ms: () => number | null) => ({ current: { viTriMs: ms } as unknown as MayPhat });
const chay = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe('useDoc', () => {
    it('có mốc thời gian: chia đều khoảng của câu; câu không có mốc cuối thì theo độ dài', () => {
        let ms: number | null = null;
        const may = mayGia(() => ms);
        const { result } = renderHook(() => useDoc({ cau: CAU, may, dangPhat: true, cham: false }));
        chay(200);
        expect(result.current.nay).toEqual({ i: 0, kyTu: 0 });
        ms = 1000;
        chay(100);
        expect(result.current.nay).toEqual({ i: 0, kyTu: 5 });
        ms = 2000 + 4 * MS_MOI_KY_TU;
        chay(100);
        expect(result.current.nay).toEqual({ i: 1, kyTu: 4 });
    });

    it('không có onboundary: ước tính theo đồng hồ, chậm hơn khi nghe chậm, không quá độ dài câu', () => {
        const may = mayGia(() => null);
        const { result, rerender } = renderHook(({ cham }) => useDoc({ cau: CAU, may, dangPhat: true, cham }), { initialProps: { cham: false } });
        act(() => result.current.onDoc(1, null));
        chay(650);
        const thuong = result.current.nay.kyTu;
        expect(thuong).toBeGreaterThan(7);
        chay(5000);
        expect(result.current.nay).toEqual({ i: 1, kyTu: CAU[1].text.length });
        rerender({ cham: true });
        act(() => result.current.onDoc(1, null));
        chay(650);
        expect(result.current.nay.kyTu).toBeLessThan(thuong);
    });

    it('có onboundary: theo trình duyệt, đồng hồ không ghi đè', () => {
        const may = mayGia(() => null);
        const { result } = renderHook(() => useDoc({ cau: CAU, may, dangPhat: true, cham: false }));
        act(() => result.current.onDoc(1, null));
        act(() => result.current.onDoc(1, 4));
        chay(3000);
        expect(result.current.nay).toEqual({ i: 1, kyTu: 4 });
    });
});

describe('useGiongMay', () => {
    it('phát từ câu bất kỳ, dừng, phát tiếp đúng câu, đổi tốc độ', async () => {
        const s = fakeSpeech();
        const lines = [{ speaker: 'A', text: 'Eins.' }, { speaker: 'B', text: 'Zwei.' }, { speaker: 'A', text: 'Drei.' }];
        const { result } = renderHook(() => useGiongMay(lines));
        await act(async () => result.current.phatTu(1));
        expect(result.current.dangPhat).toBe(true);
        expect(result.current.nay.i).toBe(1);
        await act(async () => result.current.phatDung());
        expect(result.current.dangPhat).toBe(false);
        act(() => result.current.doiCham());
        await act(async () => result.current.phatDung());
        expect(s.spoken.map((u) => u.text)).toEqual(['Zwei.', 'Zwei.']);
        expect(s.spoken[1].rate).toBeLessThan(s.spoken[0].rate);
        await act(async () => result.current.phatTu(9));
        expect(s.spoken).toHaveLength(2);
    });
});

it('chuTheoViTri: chữ đã đọc, đang đọc, chưa tới', () => {
    expect(chuTheoViTri('Wie geht es', 4).filter((x) => x.o !== 'trang')).toEqual([
        { chu: 'Wie', o: 'da' },
        { chu: 'geht', o: 'nay' },
        { chu: 'es', o: 'chua' },
    ]);
    expect(chuTheoViTri('Ja.', 3)).toEqual([{ chu: 'Ja.', o: 'da' }]);
});
