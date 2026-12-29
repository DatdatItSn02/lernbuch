import { useCallback, useSyncExternalStore } from 'react';

/** Màn đủ rộng cho hai khung cạnh nhau: cùng mốc với min-[56rem]: trong CSS. */
export const MAN_RONG = '(min-width: 56rem)';
/** Màn đủ rộng cho trình học hai vùng (29/12): cùng mốc với lg: trong CSS. */
export const MAN_HOC = '(min-width: 64rem)';
/** Máy đang để nền tối. */
export const MAY_TOI = '(prefers-color-scheme: dark)';

/** Câu hỏi media có khớp lúc này không. Trình duyệt rất cũ (hay jsdom) không có matchMedia: coi như không. */
export const khopMan = (cau: string): boolean => typeof window.matchMedia === 'function' && window.matchMedia(cau).matches;

/** Như trên, vẽ lại khi câu trả lời đổi (xoay máy, kéo cửa sổ, máy tự chuyển sang nền tối lúc tối). */
export function useKhopMan(cau: string): boolean {
    const nghe = useCallback(
        (f: () => void) => {
            const m = typeof window.matchMedia === 'function' ? window.matchMedia(cau) : null;
            m?.addEventListener?.('change', f);
            return () => m?.removeEventListener?.('change', f);
        },
        [cau],
    );
    return useSyncExternalStore(nghe, () => khopMan(cau), () => false);
}
