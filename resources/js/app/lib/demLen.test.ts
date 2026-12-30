import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDemLen } from './demLen';

// Giao diện L, đợt 12: số đếm lên ở màn Hoàn thành buổi học.
describe('useDemLen', () => {
    beforeEach(() => vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] }));
    afterEach(() => {
        vi.useRealTimers();
        delete document.documentElement.dataset.motion;
    });

    it('bắt đầu từ tu, tới đích sau thời gian chờ và thời gian chạy', () => {
        const { result } = renderHook(() => useDemLen(16, { tu: 2, cho: 100, ms: 300 }));
        expect(result.current).toBe(2);
        act(() => vi.advanceTimersByTime(250));
        expect(result.current).toBeGreaterThan(2);
        expect(result.current).toBeLessThan(16);
        act(() => vi.advanceTimersByTime(400));
        expect(result.current).toBe(16);
    });

    it('giảm chuyển động thì trả đích ngay', () => {
        document.documentElement.dataset.motion = 'reduce';
        const { result } = renderHook(() => useDemLen(9));
        expect(result.current).toBe(9);
    });

    it('gỡ component thì huỷ khung hình', () => {
        const huy = vi.spyOn(globalThis, 'cancelAnimationFrame');
        const { unmount } = renderHook(() => useDemLen(5));
        unmount();
        expect(huy).toHaveBeenCalled();
    });
});
