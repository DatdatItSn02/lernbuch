import { act, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NutDinh } from './NutDinh';

// Đợt 27k (docs/viec-giao-dien-l-dot-27.md mục 14, việc 8).
function Thu() {
    const nut = useRef<HTMLAnchorElement>(null);
    return (
        <>
            <a ref={nut} href="#that">
                Học tiếp
            </a>
            <NutDinh goc={nut}>
                <a href="#dinh" tabIndex={-1}>
                    Học tiếp
                </a>
            </NutDinh>
        </>
    );
}
type Goi = (ds: { isIntersecting: boolean; boundingClientRect: { top: number } }[]) => void;

describe('NutDinh', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('nút thật trôi lên khỏi màn thì hiện bản dính; hiện lại thì bản dính biến mất; nút còn ở dưới màn thì chưa cần', () => {
        let goi: Goi = () => {};
        const thoi = vi.fn();
        vi.stubGlobal(
            'IntersectionObserver',
            class {
                constructor(f: Goi) {
                    goi = f;
                }
                observe() {}
                disconnect = thoi;
            },
        );
        const { unmount } = render(<Thu />);
        const dinh = () => document.querySelector('[data-nut-dinh]');
        expect(dinh()).toBeNull();
        act(() => goi([{ isIntersecting: false, boundingClientRect: { top: 900 } }]));
        expect(dinh()).toBeNull();
        act(() => goi([{ isIntersecting: false, boundingClientRect: { top: -80 } }]));
        expect(dinh()).not.toBeNull();
        // Trình đọc màn hình chỉ thấy một nút
        expect(screen.getAllByRole('link', { name: 'Học tiếp' })).toHaveLength(1);
        act(() => goi([{ isIntersecting: true, boundingClientRect: { top: 120 } }]));
        expect(dinh()).toBeNull();
        unmount();
        expect(thoi).toHaveBeenCalled();
    });

    it('trình duyệt không có IntersectionObserver thì không có bản dính, không lỗi', () => {
        vi.stubGlobal('IntersectionObserver', undefined);
        render(<Thu />);
        expect(document.querySelector('[data-nut-dinh]')).toBeNull();
    });
});
