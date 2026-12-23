// Giao diện L, đợt 27e: mốc tốc độ nghe nhớ trên máy.
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CAC_TOC_DO, chamHon, docTocDo, ghiTocDo, tenTocDo, useTocDo } from './tocDo';

const KHOA = 'lb-toc-do-nghe';

describe('mốc tốc độ nghe', () => {
    it('chưa chọn thì 1; chọn rồi thì nhớ trên máy; giá trị lạ trong máy thì về 1', () => {
        expect(docTocDo()).toBe(1);
        ghiTocDo(1.25);
        expect(window.localStorage.getItem(KHOA)).toBe('1.25');
        expect(docTocDo()).toBe(1.25);
        for (const la of ['2', '0', 'nhanh', '', '0.75x']) {
            window.localStorage.setItem(KHOA, la);
            expect(docTocDo()).toBe(1);
        }
    });

    it('mọi chỗ dùng trên màn cùng đổi', () => {
        const a = renderHook(() => useTocDo());
        const b = renderHook(() => useTocDo());
        act(() => a.result.current[1](0.5));
        expect(a.result.current[0]).toBe(0.5);
        expect(b.result.current[0]).toBe(0.5);
    });

    it('trình duyệt chặn lưu: vẫn đổi được trong lúc mở trang', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('chặn');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('chặn');
        });
        ghiTocDo(1);
        const { result } = renderHook(() => useTocDo());
        expect(result.current[0]).toBe(1);
        act(() => result.current[1](1.5));
        expect(result.current[0]).toBe(1.5);
        act(() => result.current[1](1));
    });

    it('nút nghe chậm: 0,75; đang chậm sẵn thì thêm một bậc; tên mốc theo cách viết số của tiếng đang dùng', () => {
        expect(CAC_TOC_DO.map(chamHon)).toEqual([0.5, 0.5, 0.75, 0.75, 0.75]);
        expect(CAC_TOC_DO.map(tenTocDo)).toEqual(['0,5×', '0,75×', '1×', '1,25×', '1,5×']);
    });
});
