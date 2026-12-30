import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AnhBia } from './AnhBia';
import { ThanhDoan } from './ThanhDoan';
import { bia } from '../lib/bia';

// Đợt 27: thanh chia đoạn (Hôm nay, Lộ trình, trang chương, trình học) và ảnh bìa nhỏ của chương, chủ đề.
const doan = () => [...document.querySelectorAll('[data-doan]')].map((x) => x.getAttribute('data-doan'));

const day = () => document.querySelector<HTMLElement>('[data-day]')!.style.width;

describe('ThanhDoan', () => {
    it('một thanh liền, không chia đoạn: phần đầy là số bài đã xong; trình đọc màn hình nghe một câu', () => {
        const { rerender } = render(<ThanhDoan xong={[true, false, false]} dang={1} nhan="Xong 1/3 bài" />);
        expect(screen.getByRole('img', { name: 'Xong 1/3 bài' })).toBeTruthy();
        expect(doan()).toEqual([]);
        expect(day()).toBe('33.3%');
        rerender(<ThanhDoan xong={[true, true]} nhan="Xong 2/2 bài" />);
        expect(day()).toBe('100%');
        rerender(<ThanhDoan xong={[]} nhan="Chưa có bài" />);
        expect(day()).toBe('0%');
    });

    it('chỉ chỗ đang xem: một vệt trượt đúng chỗ, không phải tiến độ', () => {
        render(<ThanhDoan xong={[true, true, false, false]} chon={2} nhan="Chương 3/4" />);
        const vet = document.querySelector<HTMLElement>('[data-vet]')!;
        expect([vet.style.width, vet.style.marginLeft]).toEqual(['25%', '50%']);
        expect(document.querySelector('[data-day]')).toBeNull();
    });

    it('trang Hôm nay giữ kiểu chia đoạn (ngat)', () => {
        const { rerender } = render(<ThanhDoan ngat xong={[true, false, false]} dang={1} nhan="Xong 1/3 bài" />);
        expect(doan()).toEqual(['xong', 'dang', 'cho']);
        rerender(<ThanhDoan ngat xong={[true, true]} dang={1} nhan="Xong 2/2 bài" />);
        expect(doan()).toEqual(['xong', 'xong']);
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
