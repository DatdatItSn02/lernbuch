import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { bia } from '../lib/bia';
import type { NgayHoc } from '../lib/hoc';
import { MungXong, OSoLieu, TheTienDoXong, TuanHoc } from './MungXong';

// Giao diện L, đợt 12 (docs/viec-giao-dien-l-dot-12.md mục 1.3): đầu màn khi học xong và các thẻ số liệu.
const ve = (ui: React.ReactNode) => render(<MemoryRouter>{ui}</MemoryRouter>);

afterEach(() => {
    delete document.documentElement.dataset.motion;
    vi.unstubAllGlobals();
});

describe('MungXong', () => {
    it('h1 nhận tiêu điểm; 30 mẩu giấy (bản lớn 64), ẩn với trình đọc; rung một lần; nút đóng gọi onClick', () => {
        const rung = vi.fn();
        vi.stubGlobal('navigator', { ...navigator, vibrate: rung });
        const dong = vi.fn();
        const { unmount } = ve(<MungXong bia={bia('ch-01')} tua="Hoàn thành buổi học" phu="Hallo!" langPhu="de" dong={{ onClick: dong }} tenDong="Đóng" />);
        expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1, name: 'Hoàn thành buổi học' }));
        const giay = document.querySelector('[data-giay]')!;
        expect(giay.getAttribute('aria-hidden')).toBe('true');
        expect(giay.querySelectorAll('i')).toHaveLength(30);
        expect(rung).toHaveBeenCalledTimes(1);
        expect(rung).toHaveBeenCalledWith([12, 60, 24]);
        expect(screen.getByText('Hallo!').getAttribute('lang')).toBe('de');
        expect(document.querySelector('[data-mung] img')?.getAttribute('loading')).toBe('eager');
        fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
        expect(dong).toHaveBeenCalledTimes(1);
        unmount();
        ve(<MungXong bia={bia('ch-01')} tua="Hoàn thành chủ đề!" kieu="lon" dong={{ to: '/chu-de' }} tenDong="Đóng" />);
        expect(document.querySelectorAll('[data-giay] i')).toHaveLength(64);
        expect(rung).toHaveBeenLastCalledWith([12, 60, 12, 60, 24]);
        expect(screen.getByRole('link', { name: 'Đóng' }).getAttribute('href')).toBe('/chu-de');
    });

    it('đợt 27i: tên và dòng phụ nằm dưới dải ảnh, không đè lên ảnh', () => {
        ve(<MungXong bia={bia('ch-01')} tua="Hoàn thành buổi học" phu="Hallo!" langPhu="de" dong={{ onClick: () => {} }} tenDong="Đóng" />);
        const anh = document.querySelector('[data-mung-anh]')!;
        expect(anh.querySelector('img')).toBeTruthy();
        expect(anh.textContent).toBe('');
        expect(document.querySelector('[data-mung-chu]')?.textContent).toBe('Hoàn thành buổi họcHallo!');
        expect(anh.nextElementSibling).not.toBeNull();
    });

    it('giảm chuyển động: không giấy, không rung', () => {
        document.documentElement.dataset.motion = 'reduce';
        const rung = vi.fn();
        vi.stubGlobal('navigator', { ...navigator, vibrate: rung });
        ve(<MungXong bia={bia('dinh-nui')} tua="Hoàn thành buổi học" dong={{ onClick: () => {} }} tenDong="Đóng" />);
        expect(document.querySelector('[data-giay]')).toBeNull();
        expect(rung).not.toHaveBeenCalled();
    });

    it('không có ảnh hoặc ảnh lỗi: không có img, vẫn có h1', () => {
        const { unmount } = ve(<MungXong bia={null} tua="Xong" dong={{ onClick: () => {} }} tenDong="Đóng" />);
        expect(document.querySelector('[data-mung] img')).toBeNull();
        unmount();
        ve(<MungXong bia={bia('ch-02')} tua="Xong" dong={{ onClick: () => {} }} tenDong="Đóng" />);
        fireEvent.error(document.querySelector('[data-mung] img')!);
        expect(document.querySelector('[data-mung] img')).toBeNull();
        expect(screen.getByRole('heading', { level: 1, name: 'Xong' })).toBeTruthy();
    });
});

describe('OSoLieu, TheTienDoXong, TuanHoc', () => {
    it('ô số liệu: chữ sr-only có giá trị cuối; giảm chuyển động thì số hiện ngay', () => {
        document.documentElement.dataset.motion = 'reduce';
        ve(<OSoLieu ds={[{ so: 16, nhan: 'thẻ đã học' }, { so: 14, sau: '/16', nhan: 'nhớ được' }]} />);
        expect(screen.getByText('16 thẻ đã học').className).toContain('sr-only');
        expect(screen.getByText('14/16 nhớ được')).toBeTruthy();
        expect(document.querySelectorAll('[data-so-lieu] [aria-hidden="true"]')[0].textContent).toBe('16');
    });

    it('thẻ tiến độ: tên cho trình đọc, hai phần của thanh; không vẽ +0', () => {
        const { unmount } = ve(<TheTienDoXong ten="Woher kommst du?" lang="de" tu={23} den={31} n={42} />);
        const the = screen.getByRole('img', { name: 'Woher kommst du?: 31/42 từ, thêm 8' });
        expect(the.querySelector('[data-cong]')?.textContent).toBe('+8');
        expect((the.querySelector('[data-cu]') as HTMLElement).style.width).toMatch(/^54\.76/);
        expect((the.querySelector('[data-moi]') as HTMLElement).style.getPropertyValue('--den')).toMatch(/^73\.80/);
        unmount();
        ve(<TheTienDoXong ten="X" tu={5} den={5} n={10} />);
        expect(document.querySelector('[data-cong]')).toBeNull();
    });

    it('tuần học: bảy ngày gần nhất tới hôm nay (bỏ ngày sau), ô hôm nay; chuỗi 0 thì không vẽ', () => {
        const days: NgayHoc[] = [
            ...Array.from({ length: 9 }, (_, i) => ({ date: `2026-12-${String(11 + i).padStart(2, '0')}`, count: i % 3 === 0 ? 0 : 5, kind: 'past' as const })),
            { date: '2026-12-20', count: 3, kind: 'today' },
            { date: '2026-12-21', count: 1, kind: 'future' },
        ];
        const { unmount } = ve(<TuanHoc streak={6} days={days} />);
        expect(screen.getByText('Chuỗi 6 ngày, Hôm nay đã học')).toBeTruthy();
        const o = [...document.querySelectorAll<HTMLElement>('[data-ngay]')];
        expect(o).toHaveLength(7);
        expect(o.map((x) => x.dataset.ngay)).toEqual(['khong', 'co', 'co', 'khong', 'co', 'co', 'nay']);
        expect(o[6].textContent).toBe('CN');
        unmount();
        ve(<TuanHoc streak={0} days={days} />);
        expect(document.querySelector('[data-tuan-hoc]')).toBeNull();
    });
});
