// Giao diện L, đợt 5d: DongThuVien, SauNut.
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SauNut } from './SauNut';
import { DongThuVien } from './ThuVienL';

beforeEach(() => {
    document.documentElement.dataset.skin = 'l';
});
afterEach(() => {
    delete document.documentElement.dataset.skin;
});

describe('DongThuVien', () => {
    const ve = (el: React.ReactNode) => render(<MemoryRouter>{el}</MemoryRouter>);

    it('href đúng, tên tiếng Đức có lang="de"; không có kết quả thì không có ô', () => {
        ve(<DongThuVien to="/doc/1" ten="Im Supermarkt" phu="A1 · Truyện" />);
        const link = screen.getByRole('link', { name: /^Im Supermarkt/ });
        expect(link.getAttribute('href')).toBe('/doc/1');
        expect(screen.getByText('Im Supermarkt').getAttribute('lang')).toBe('de');
        expect(link.querySelector('[data-ket-qua]')).toBeNull();
    });

    it('duc=false thì không có lang; khoá có chữ "Thuộc gói Premium"', () => {
        ve(<DongThuVien to="/de-luyen/2" ten="Übungstest" duc={false} khoa phu="A1" />);
        expect(screen.getByText('Übungstest').getAttribute('lang')).toBeNull();
        expect(screen.getByRole('link').textContent).toContain('Thuộc gói Premium');
    });

    it('kết quả: dat cho "dat", không dat cho "chua"', () => {
        ve(
            <>
                <DongThuVien to="/a" ten="A" phu="" ketQua="82%" dat />
                <DongThuVien to="/b" ten="B" phu="" ketQua="Đang làm" />
            </>,
        );
        const [a, b] = screen.getAllByRole('link');
        expect(a.querySelector('[data-ket-qua]')?.getAttribute('data-ket-qua')).toBe('dat');
        expect(a.textContent).toContain('82%');
        expect(b.querySelector('[data-ket-qua]')?.getAttribute('data-ket-qua')).toBe('chua');
    });
});

describe('DongThuVien: ngon, thanh (đợt 5e)', () => {
    const ve = (el: React.ReactNode) => render(<MemoryRouter>{el}</MemoryRouter>);
    const ruot = () => (document.querySelector('[data-thanh] > span') as HTMLElement).style.width;

    it('ngon="en" thì tên có lang="en" dù duc mặc định', () => {
        ve(<DongThuVien to="/lo-trinh/8" ten="Food" ngon="en" phu="" />);
        expect(screen.getByText('Food').getAttribute('lang')).toBe('en');
    });

    it('thanh: aria-hidden, làm tròn; quá 100 ra 100%, âm ra 0%; không truyền thì không có', () => {
        const { unmount } = ve(<DongThuVien to="/a" ten="A" phu="" thanh={29.4} />);
        expect(document.querySelector('[data-thanh]')?.getAttribute('aria-hidden')).toBe('true');
        expect(ruot()).toBe('29%');
        unmount();
        const b = ve(<DongThuVien to="/a" ten="A" phu="" thanh={140} />);
        expect(ruot()).toBe('100%');
        b.unmount();
        const c = ve(<DongThuVien to="/a" ten="A" phu="" thanh={-5} />);
        expect(ruot()).toBe('0%');
        c.unmount();
        ve(<DongThuVien to="/a" ten="A" phu="" />);
        expect(document.querySelector('[data-thanh]')).toBeNull();
    });
});

function O() {
    const [v, setV] = useState('');
    return <input aria-label="Link YouTube" value={v} onChange={(e) => setV(e.target.value)} />;
}

describe('SauNut', () => {
    it('L: chưa bấm thì chưa có ô nhập; bấm thì ô đầu giữ tiêu điểm; đóng rồi mở lại vẫn còn chữ', async () => {
        render(
            <SauNut nhan="Thêm đường dẫn">
                <O />
            </SauNut>,
        );
        const nut = screen.getByRole('button', { name: 'Thêm đường dẫn' });
        expect(nut.getAttribute('aria-expanded')).toBe('false');
        expect(screen.queryByRole('textbox')).toBeNull();
        fireEvent.click(nut);
        expect(nut.getAttribute('aria-expanded')).toBe('true');
        const o = screen.getByRole('textbox', { name: 'Link YouTube' });
        expect(document.activeElement).toBe(o);
        fireEvent.change(o, { target: { value: 'https://youtu.be/x' } });
        fireEvent.click(nut);
        expect(screen.queryByRole('textbox')).toBeNull();
        fireEvent.click(nut);
        expect((screen.getByRole('textbox', { name: 'Link YouTube' }) as HTMLInputElement).value).toBe('https://youtu.be/x');
    });

    it('giao diện cũ: không có nút, ô nhập hiện sẵn', () => {
        delete document.documentElement.dataset.skin;
        render(
            <SauNut nhan="Thêm đường dẫn">
                <O />
            </SauNut>,
        );
        expect(screen.queryByRole('button')).toBeNull();
        expect(screen.getByRole('textbox', { name: 'Link YouTube' })).toBeTruthy();
    });
});
