// Giao diện L, đợt 27e: mốc tốc độ nghe, một mốc chung cho mọi bài nghe, nhớ trên từng máy.
import { useSyncExternalStore } from 'react';
import { so } from '../i18n';

export const CAC_TOC_DO = [0.5, 0.75, 1, 1.25, 1.5] as const;
export type TocDo = (typeof CAC_TOC_DO)[number];

const KHOA = 'lb-toc-do-nghe';
const nguoiNghe = new Set<() => void>();
/** Mốc đang dùng khi trình duyệt chặn lưu: còn tới lúc tải lại trang. */
let tam: TocDo = 1;

const laTocDo = (x: number): x is TocDo => (CAC_TOC_DO as readonly number[]).includes(x);

export function docTocDo(): TocDo {
    try {
        const x = Number(window.localStorage.getItem(KHOA) ?? 1);
        return laTocDo(x) ? x : 1;
    } catch {
        return tam;
    }
}

export function ghiTocDo(x: TocDo): void {
    tam = x;
    try {
        window.localStorage.setItem(KHOA, String(x));
    } catch {
        // Trình duyệt chặn lưu: dùng biến tạm ở trên
    }
    nguoiNghe.forEach((f) => f());
}

const nghe = (f: () => void) => {
    nguoiNghe.add(f);
    return () => void nguoiNghe.delete(f);
};

/** Mốc đang chọn và hàm đổi mốc; mọi máy phát trên màn cùng đổi theo. */
export function useTocDo(): [TocDo, (x: TocDo) => void] {
    return [useSyncExternalStore(nghe, docTocDo), ghiTocDo];
}

/** Mốc của nút "nghe chậm": 0,75×; đang ở 0,75× trở xuống thì chậm thêm một bậc. */
export const chamHon = (x: TocDo): TocDo => (x > 0.75 ? 0.75 : 0.5);

/** "0,75×" (theo cách viết số của tiếng đang dùng). */
export const tenTocDo = (x: TocDo): string => `${so(x, 2)}×`;
