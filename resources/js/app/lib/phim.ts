// Phím tắt dùng chung (việc từ, nghe, đọc A1).
import { useEffect, useRef } from 'react';

/**
 * Bấm rồi nhả riêng phím Ctrl (không kèm phím nào, không bấm chuột giữa chừng) thì gọi goi. Ctrl+C, Ctrl+Enter, Ctrl+bấm
 * chuột, giữ Ctrl (lặp phím) hay cửa sổ mất tiêu điểm giữa chừng đều không tính. bat false thì không làm gì.
 */
export function usePhimCtrl(goi: () => void, bat: boolean): void {
    const ham = useRef(goi);
    useEffect(() => {
        ham.current = goi;
    });

    useEffect(() => {
        if (!bat) return;
        let co = false;
        const xuong = (e: KeyboardEvent) => {
            co = e.key === 'Control' && !e.repeat && !e.shiftKey && !e.altKey && !e.metaKey;
        };
        const len = (e: KeyboardEvent) => {
            if (e.key === 'Control' && co) {
                co = false;
                ham.current();
            }
        };
        const bo = () => {
            co = false;
        };
        window.addEventListener('keydown', xuong);
        window.addEventListener('keyup', len);
        window.addEventListener('pointerdown', bo);
        window.addEventListener('blur', bo);
        return () => {
            window.removeEventListener('keydown', xuong);
            window.removeEventListener('keyup', len);
            window.removeEventListener('pointerdown', bo);
            window.removeEventListener('blur', bo);
        };
    }, [bat]);
}
