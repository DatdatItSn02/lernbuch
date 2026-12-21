// Giao diện L, đợt 17b: đếm ngược thời gian giữ đơn.
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { chuConLai, useConLai } from './demNguoc';

afterEach(() => vi.useRealTimers());

describe('chuConLai', () => {
    it('từ một giờ trở lên HH:MM:SS, dưới một giờ MM:SS', () => {
        expect(chuConLai(85268)).toBe('23:41:08');
        expect(chuConLai(3600)).toBe('01:00:00');
        expect(chuConLai(3599)).toBe('59:59');
        expect(chuConLai(5.9)).toBe('00:05');
    });

    it('lỗi: số âm là 00:00', () => {
        expect(chuConLai(-30)).toBe('00:00');
    });
});

describe('useConLai', () => {
    it('giảm theo giây và dừng ở 0; gỡ thì dọn setInterval', () => {
        vi.useFakeTimers();
        vi.setSystemTime(1_800_000_000_000);
        const { result, unmount } = renderHook(() => useConLai(1_800_000_003));
        expect(result.current).toBe(3);
        act(() => vi.advanceTimersByTime(2000));
        expect(result.current).toBe(1);
        act(() => vi.advanceTimersByTime(5000));
        expect(result.current).toBe(0);
        unmount();
        expect(vi.getTimerCount()).toBe(0);
    });

    it('lỗi: không có mốc thì null', () => {
        const { result } = renderHook(() => useConLai(null));
        expect(result.current).toBeNull();
    });
});
