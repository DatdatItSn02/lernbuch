import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AnhBia } from './AnhBia';
import { ThanhDoan } from './ThanhDoan';
import { bia } from '../lib/bia';

// Đợt 27: thanh chia đoạn (Hôm nay, Lộ trình, trang chương, trình học) và ảnh bìa nhỏ của chương, chủ đề.
const doan = () => [...document.querySelectorAll('[data-doan]')].map((x) => x.getAttribute('data-doan'));

describe('ThanhDoan', () => {
    it('mỗi đoạn một việc: xong, đang, chờ; trình đọc màn hình nghe một câu', () => {
        render(<ThanhDoan xong={[true, false, false]} dang={1} nhan="Xong 1 trên 3 bài" />);
        expect(screen.getByRole('img', { name: 'Xong 1 trên 3 bài' })).toBeTruthy();
        expect(doan()).toEqual(['xong', 'dang', 'cho']);
    });

    it('đoạn đang học đã xong thì vẫn là xong; không có đoạn đang học, không có đoạn nào thì không lỗi', () => {
        const { rerender } = render(<ThanhDoan xong={[true, true]} dang={1} nhan="Xong 2 trên 2 bài" />);
        expect(doan()).toEqual(['xong', 'xong']);
        rerender(<ThanhDoan xong={[false]} nhan="Chưa bắt đầu" />);
        expect(doan()).toEqual(['cho']);
        rerender(<ThanhDoan xong={[]} nhan="Chưa có bài" />);
        expect(doan()).toEqual([]);
    });

    it('đợt 27g: đoạn đang xem luôn đậm và dài hơn, kể cả khi đã xong', () => {
        render(<ThanhDoan xong={[true, true, false]} chon={1} nhan="Chương 2 trên 3" />);
        expect(doan()).toEqual(['xong', 'chon', 'cho']);
        const o = [...document.querySelectorAll('[data-doan]')].map((x) => x.className);
        expect(o[1]).toContain('bg-ink');
        expect(o[1]).toContain('flex-[2.6]');
        expect(o[0]).toContain('flex-1');
    });
});

describe('AnhBia', () => {
    it('có ảnh: ảnh trang trí, tải chậm, đúng điểm giữ; chưa có ảnh: ô mang số', () => {
        const { container, rerender } = render(<AnhBia b={bia('ch-02')} chu={2} />);
        const anh = container.querySelector('img')!;
        expect(anh.getAttribute('alt')).toBe('');
        expect(anh.getAttribute('loading')).toBe('lazy');
        expect(anh.getAttribute('src')).toContain('ch-02-600.jpg');
        expect(anh.style.objectPosition).toBe('100% 100%');
        expect(container.textContent).toBe('');
        rerender(<AnhBia b={null} chu={13} />);
        expect(container.querySelector('img')).toBeNull();
        expect(container.textContent).toBe('13');
        expect(container.firstElementChild!.getAttribute('aria-hidden')).toBe('true');
    });
});
