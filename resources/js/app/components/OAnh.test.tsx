import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { bia } from '../lib/bia';
import { BannerTrang, OAnh } from './OAnh';
import { ThanhTienDoNho } from './ThanhTienDoNho';

// Giao diện L, đợt 11 (docs/viec-giao-dien-l-dot-11.md 2.1): ô ảnh và banner trang con.
const ve = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>);

describe('OAnh', () => {
    it('có ảnh: link chỉ có tên, ảnh hai cỡ theo điểm nhìn, không mô tả ảnh', () => {
        ve(<OAnh to="/doc" ten="Đọc" bia={bia('lt-doc')} />);
        const a = screen.getByRole('link', { name: 'Đọc' });
        expect(a.getAttribute('href')).toBe('/doc');
        expect(a.dataset.oAnh).toBe('anh');
        const img = a.querySelector('img')!;
        expect(img.getAttribute('alt')).toBe('');
        expect(img.getAttribute('srcset')).toBe('/anh/bia/lt-doc-600.jpg 600w, /anh/bia/lt-doc-1200.jpg 1200w');
        expect(img.style.objectPosition).toBe('50% 60%');
        expect(img.getAttribute('loading')).toBe('lazy');
        expect(a.querySelector('[data-tien-do]')).toBeNull();
    });

    it('không có ảnh, hoặc ảnh lỗi tải: ô chữ, không có img', () => {
        const { unmount } = ve(<OAnh to="/x" ten="Extra vocabulary A1" bia={null} />);
        expect(screen.getByRole('link').dataset.oAnh).toBe('chu');
        expect(screen.getByRole('link').querySelector('img')).toBeNull();
        unmount();
        ve(<OAnh to="/y" ten="Hallo!" bia={bia('k01')} />);
        fireEvent.error(screen.getByRole('link').querySelector('img')!);
        expect(screen.getByRole('link').dataset.oAnh).toBe('chu');
        expect(screen.getByRole('link').querySelector('img')).toBeNull();
    });

    it('tiến độ, xong, khoá, tên cho trình đọc, ô rộng', () => {
        ve(
            <>
                <OAnh to="/a" ten="A" bia={bia('k01')} tienDo={40} nhanDoc="A, đã học 4/10 từ" rong />
                <OAnh to="/b" ten="B" bia={bia('k02')} tienDo={100} xong />
                <OAnh to="/c" ten="C" bia={bia('k03')} khoa />
                <OAnh to="/d" ten="D" bia={bia('k04')} tienDo={0} />
            </>,
        );
        const a = screen.getByRole('link', { name: 'A, đã học 4/10 từ' });
        expect((a.querySelector('[data-tien-do]') as HTMLElement).style.width).toBe('40%');
        expect(a.className).toContain('col-span-2');
        const b = screen.getByRole('link', { name: 'B' });
        expect(b.querySelector('[data-xong]')).toBeTruthy();
        expect(b.querySelector('[data-tien-do]')).toBeNull();
        expect(screen.getByRole('link', { name: /^C/ }).textContent).toContain('Thuộc gói Premium');
        expect(screen.getByRole('link', { name: 'D' }).querySelector('[data-tien-do]')).toBeNull();
    });
});

describe('BannerTrang', () => {
    it('h1 trên ảnh, nút quay lại có tên; không có ảnh thì nền box', () => {
        const { unmount } = ve(<BannerTrang bia={bia('lt-nghe')} ten="Nghe" ve="/bai-tap" tenVe="Luyện tập" />);
        expect(screen.getByRole('heading', { level: 1, name: 'Nghe' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Về Luyện tập' }).getAttribute('href')).toBe('/bai-tap');
        expect(document.querySelector('[data-banner]')?.getAttribute('data-banner')).toBe('anh');
        expect(document.querySelector('[data-banner] img')?.getAttribute('loading')).toBe('eager');
        unmount();
        ve(<BannerTrang bia={null} ten="Wohnen" ve="/chu-de" tenVe="A1" lang="de" />);
        expect(document.querySelector('[data-banner]')?.className).toContain('bg-box');
        expect(screen.getByRole('heading', { level: 1, name: 'Wohnen' }).getAttribute('lang')).toBe('de');
    });
});

describe('ảnh bìa, đợt 12', () => {
    it('khung có nền màu trung bình của ảnh; ảnh mờ rồi hiện khi tải xong; ưu tiên tải khi uuTien', () => {
        ve(
            <>
                <OAnh to="/a" ten="A" bia={bia('lt-doc')} uuTien />
                <OAnh to="/b" ten="B" bia={bia('k01')} />
            </>,
        );
        const a = screen.getByRole('link', { name: 'A' });
        expect(a.style.backgroundColor).toBe('rgb(185, 179, 167)');
        const img = a.querySelector('img')!;
        expect(img.getAttribute('loading')).toBe('eager');
        expect(img.getAttribute('fetchpriority')).toBe('high');
        expect(img.className).toContain('opacity-0');
        fireEvent.load(img);
        expect(img.className).toContain('opacity-100');
        const b = screen.getByRole('link', { name: 'B' }).querySelector('img')!;
        expect(b.getAttribute('loading')).toBe('lazy');
        expect(b.getAttribute('fetchpriority')).toBeNull();
    });

    it('giảm chuyển động: ảnh hiện ngay, không mờ dần; ô chữ không có nền màu ảnh; banner cũng có nền màu', () => {
        document.documentElement.dataset.motion = 'reduce';
        try {
            ve(
                <>
                    <OAnh to="/a" ten="A" bia={bia('k02')} />
                    <OAnh to="/c" ten="C" bia={null} />
                    <BannerTrang bia={bia('xong')} ten="T" ve="/" tenVe="Hôm nay" />
                </>,
            );
            expect(screen.getByRole('link', { name: 'A' }).querySelector('img')!.className).toContain('opacity-100');
            expect(screen.getByRole('link', { name: 'C' }).style.backgroundColor).toBe('');
            expect(document.querySelector<HTMLElement>('[data-banner]')!.style.backgroundColor).toBe('rgb(166, 162, 150)');
        } finally {
            delete document.documentElement.dataset.motion;
        }
    });
});

describe('ThanhTienDoNho', () => {
    it('thanh theo tỉ lệ, tên cho trình đọc; hết thì dấu tích khi hetThiDau', () => {
        const { container } = render(
            <>
                <ThanhTienDoNho x={1} n={4} nhan="1/4" />
                <ThanhTienDoNho x={0} n={4} nhan="0/4" />
                <ThanhTienDoNho x={4} n={4} nhan="4/4" hetThiDau />
                <ThanhTienDoNho x={4} n={4} nhan="4/4 thanh" />
            </>,
        );
        expect(screen.getByRole('img', { name: '1/4' }).dataset.thanhNho).toBe('dang');
        expect((screen.getByRole('img', { name: '1/4' }).firstChild as HTMLElement).style.width).toBe('25%');
        expect(screen.getByRole('img', { name: '0/4' }).dataset.thanhNho).toBe('rong');
        expect(screen.getByRole('img', { name: '4/4' }).dataset.thanhNho).toBe('het');
        expect(screen.getByRole('img', { name: '4/4 thanh' }).dataset.thanhNho).toBe('dang');
        expect(container.querySelectorAll('svg')).toHaveLength(1);
    });
});
