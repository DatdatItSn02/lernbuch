// Giao diện L, đợt 14: ảnh chụp thật của thẻ từ.
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AnhNho, AnhThe } from './AnhTu';

describe('AnhThe, AnhNho', () => {
    it('có đường dẫn: khung 4:3 giữ chỗ, ảnh nhỏ 48px tải lười; ảnh là trang trí (alt rỗng)', () => {
        const { container } = render(
            <>
                <AnhThe the={{ image_url: '/anh-tu/abc.jpg' }} />
                <AnhNho the={{ image_thumb: '/anh-tu/abc-v.jpg' }} />
            </>,
        );
        const khung = container.querySelector('[data-anh-the]') as HTMLElement;
        expect(khung.className).toContain('aspect-[4/3]');
        expect(khung.querySelector('img')?.getAttribute('src')).toBe('/anh-tu/abc.jpg');
        const nho = container.querySelector('[data-anh-nho]') as HTMLImageElement;
        expect([nho.getAttribute('src'), nho.getAttribute('loading'), nho.getAttribute('alt'), nho.width]).toEqual(['/anh-tu/abc-v.jpg', 'lazy', '', 48]);
    });

    it('lỗi: không có đường dẫn thì không có ô; ảnh tải lỗi (mất mạng) thì ô biến mất', () => {
        const { container } = render(
            <>
                <AnhThe the={{}} />
                <AnhNho the={{}} />
            </>,
        );
        expect(container.innerHTML).toBe('');

        const lan2 = render(<AnhThe the={{ image_url: '/anh-tu/hong.jpg' }} />);
        fireEvent.error(lan2.container.querySelector('img') as HTMLImageElement);
        expect(lan2.container.querySelector('[data-anh-the]')).toBeNull();
    });
});
