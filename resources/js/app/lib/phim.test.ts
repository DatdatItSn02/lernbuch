// Việc từ, nghe, đọc A4: Ctrl bấm rồi nhả riêng mới tính.
import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePhimCtrl } from './phim';

const bam = (loai: 'keydown' | 'keyup', key: string, doi: KeyboardEventInit = {}) => window.dispatchEvent(new KeyboardEvent(loai, { key, ...doi }));
const ctrl = () => {
    bam('keydown', 'Control', { ctrlKey: true });
    bam('keyup', 'Control');
};

describe('usePhimCtrl', () => {
    it('Ctrl bấm rồi nhả thì gọi, mỗi lần một lần', () => {
        const goi = vi.fn();
        renderHook(() => usePhimCtrl(goi, true));
        ctrl();
        ctrl();
        expect(goi).toHaveBeenCalledTimes(2);
    });

    it('Ctrl+C, Ctrl+Enter, Ctrl rồi bấm chuột, giữ Ctrl, mất tiêu điểm: không gọi', () => {
        const goi = vi.fn();
        renderHook(() => usePhimCtrl(goi, true));
        for (const phim of ['c', 'Enter']) {
            bam('keydown', 'Control', { ctrlKey: true });
            bam('keydown', phim, { ctrlKey: true });
            bam('keyup', 'Control');
        }
        bam('keydown', 'Control', { ctrlKey: true });
        window.dispatchEvent(new Event('pointerdown'));
        bam('keyup', 'Control');
        bam('keydown', 'Control', { ctrlKey: true, repeat: true });
        bam('keyup', 'Control');
        bam('keydown', 'Control', { ctrlKey: true });
        window.dispatchEvent(new Event('blur'));
        bam('keyup', 'Control');
        bam('keydown', 'Control', { ctrlKey: true, shiftKey: true });
        bam('keyup', 'Control');
        expect(goi).not.toHaveBeenCalled();
    });

    it('bat false: không gọi; đổi sang true thì gọi; gỡ thì thôi', () => {
        const goi = vi.fn();
        const { rerender, unmount } = renderHook(({ b }) => usePhimCtrl(goi, b), { initialProps: { b: false } });
        ctrl();
        expect(goi).not.toHaveBeenCalled();
        rerender({ b: true });
        ctrl();
        expect(goi).toHaveBeenCalledTimes(1);
        unmount();
        ctrl();
        expect(goi).toHaveBeenCalledTimes(1);
    });
});
