import { fireEvent, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bia } from '../lib/bia';
import { AnhPhu, nenBia } from './OAnh';

// Ảnh bìa phủ kín khung (đợt 11, 12): hai cỡ theo điểm nhìn, mờ dần vào khi tải xong, lỗi thì báo cho nơi gọi.
const ve = (ten: string, doi: { uuTien?: boolean; onLoi?: () => void } = {}) =>
    render(<AnhPhu b={bia(ten)!} sizes="50vw" uuTien={doi.uuTien} onLoi={doi.onLoi ?? (() => {})} />).container.querySelector('img')!;

afterEach(() => {
    delete document.documentElement.dataset.motion;
});

describe('AnhPhu', () => {
    it('hai cỡ, điểm nhìn, không mô tả ảnh; ảnh thường tải khi cần, ảnh ưu tiên tải ngay', () => {
        const thuong = ve('lt-doc');
        expect(thuong.getAttribute('alt')).toBe('');
        expect(thuong.getAttribute('srcset')).toBe('/anh/bia/lt-doc-600.jpg 600w, /anh/bia/lt-doc-1200.jpg 1200w');
        expect(thuong.style.objectPosition).toBe('50% 60%');
        expect([thuong.getAttribute('loading'), thuong.getAttribute('fetchpriority')]).toEqual(['lazy', null]);
        const dau = ve('ch-01', { uuTien: true });
        expect([dau.getAttribute('loading'), dau.getAttribute('fetchpriority')]).toEqual(['eager', 'high']);
    });

    it('mờ rồi hiện khi tải xong; giảm chuyển động thì hiện ngay', () => {
        const img = ve('lt-doc');
        expect(img.className).toContain('opacity-0');
        fireEvent.load(img);
        expect(img.className).toContain('opacity-100');
        document.documentElement.dataset.motion = 'reduce';
        expect(ve('ch-02').className).toContain('opacity-100');
    });

    it('lỗi tải: gọi onLoi để nơi gọi đổi sang dạng khác', () => {
        const onLoi = vi.fn();
        fireEvent.error(ve('ch-01', { onLoi }));
        expect(onLoi).toHaveBeenCalledOnce();
    });

    it('nền khung lúc chờ là màu trung bình của ảnh; không có ảnh thì không có nền', () => {
        expect(nenBia(bia('lt-doc'))).toEqual({ backgroundColor: expect.stringMatching(/^(#|rgb)/) as string });
        expect(nenBia(null)).toBeUndefined();
    });
});
