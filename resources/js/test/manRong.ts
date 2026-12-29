import { vi } from 'vitest';

/** Giả màn máy tính (jsdom không có matchMedia nên mặc định là điện thoại): mọi câu hỏi min-width từ 1280px trở xuống đều khớp. */
export function giaManRong() {
    vi.stubGlobal('matchMedia', (cau: string) => ({
        matches: /min-width:\s*(\d+(?:\.\d+)?)rem/.test(cau) && Number(/min-width:\s*(\d+(?:\.\d+)?)rem/.exec(cau)![1]) <= 80,
        media: cau,
        addEventListener: () => {},
        removeEventListener: () => {},
    }));
}
