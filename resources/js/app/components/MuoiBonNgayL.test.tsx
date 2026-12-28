import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { homNayMau } from '../../test/noiDungGia';
import { datNgonNgu, themBanDich } from '../i18n';
import { en } from '../i18n/en';
import { DEN_HAN_SAN, DenHanTheoChuDe, MuoiBonNgay } from './HomNayChung';

// Giao diện L, đợt 5c: lịch 14 ngày vẽ thành cột; vẫn là tablist như cũ.
const ve = () => {
    const days = homNayMau().days;
    render(
        <MemoryRouter>
            <MuoiBonNgay days={days} />
        </MemoryRouter>,
    );
    return days;
};

afterEach(() => {
    delete document.documentElement.dataset.skin;
    datNgonNgu('vi');
});

/** Chữ thứ của từng cột: [bản hẹp (dưới 640px), bản đủ (từ 640px)]; CSS ẩn một trong hai. */
const chuThu = () =>
    [...document.querySelectorAll<HTMLElement>('[role="tab"] [data-thu]')].map((o) => [...o.children].map((c) => [c.textContent, c.className] as const));

describe('14 ngày ở giao diện L', () => {
    it('14 tab, mỗi tab một cột, ngày nhiều nhất cao 100%; mũi tên đổi tab', () => {
        document.documentElement.dataset.skin = 'l';
        const days = ve();
        const ds = screen.getByRole('tablist', { name: 'Chọn ngày' });
        const tab = within(ds).getAllByRole('tab');
        expect(tab).toHaveLength(14);
        expect(ds.querySelectorAll('[data-cot]')).toHaveLength(14);
        const max = Math.max(...days.map((d) => d.count));
        const i = days.findIndex((d) => d.count === max);
        expect((tab[i].querySelector('[data-cot]') as HTMLElement).style.height).toBe('100%');
        const chon = tab.findIndex((x) => x.getAttribute('aria-selected') === 'true');
        fireEvent.keyDown(ds, { key: 'ArrowLeft' });
        expect(within(ds).getAllByRole('tab')[chon - 1].getAttribute('aria-selected')).toBe('true');
    });

    it('điện thoại (người dùng 25/12: chữ đè nhau): mỗi cột có tên thứ hẹp cho màn dưới 640px và tên đủ cho màn rộng; hôm nay hẹp vẫn là thứ, rộng là Nay', () => {
        document.documentElement.dataset.skin = 'l';
        ve();
        const thu = chuThu();
        expect(thu).toHaveLength(14);
        // 17/11/2026 là thứ Ba; hôm nay 27/11 là thứ Sáu
        expect(thu.map(([hep]) => hep[0])).toEqual(['T3', 'T4', 'T5', 'T6', 'T7', 'CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN', 'T2']);
        expect(thu.map(([, du]) => du[0])).toEqual(['T3', 'T4', 'T5', 'T6', 'T7', 'CN', 'T2', 'T3', 'T4', 'T5', 'Nay', 'T7', 'CN', 'T2']);
        for (const [hep, du] of thu) {
            expect(hep[1]).toBe('sm:hidden');
            expect(du[1]).toBe('max-sm:hidden');
        }
        // Hôm nay nhận ra không cần chữ: ô số ngày nền đậm, đúng một ô
        const nay = document.querySelectorAll('[data-so-ngay="nay"]');
        expect(nay).toHaveLength(1);
        expect(nay[0].textContent).toBe('27');
        expect(nay[0].className).toContain('bg-tim');
        expect(nay[0].closest('[role="tab"]')?.getAttribute('aria-selected')).toBe('true');
    });

    it('tiếng Anh: tên thứ hẹp chỉ một chữ (Wed, Today rộng hơn cột 18px của điện thoại)', () => {
        document.documentElement.dataset.skin = 'l';
        themBanDich('en', en);
        datNgonNgu('en');
        ve();
        const thu = chuThu();
        expect(thu.map(([hep]) => hep[0]).join(' ')).toBe('T W T F S S M T W T F S S M');
        expect(thu.map(([, du]) => du[0]).join(' ')).toBe('Tue Wed Thu Fri Sat Sun Mon Tue Wed Thu Today Sat Sun Mon');
        expect(Math.max(...thu.map(([hep]) => hep[0]?.length ?? 9))).toBe(1);
    });

    it('giao diện cũ: không có cột', () => {
        ve();
        expect(document.querySelector('[data-cot]')).toBeNull();
        expect(document.querySelector('[data-so-ngay]')).toBeNull();
    });
});

describe('đến hạn theo chủ đề ở giao diện L (28/12)', () => {
    const cd = (n: number) => Array.from({ length: n }, (_, i) => ({ slug: `s${i}`, collection: 'vocab', name: `Chủ đề ${i} — Topic ${i}`, due: 20 - i, new: 3, levels: [3, 2, 1, 0, 0, 0] }));
    const veDs = (n: number) => {
        document.documentElement.dataset.skin = 'l';
        render(
            <MemoryRouter>
                <DenHanTheoChuDe topics={cd(n)} />
            </MemoryRouter>,
        );
    };

    it('chỉ hiện ba chủ đề đầu, nút mở hết rồi thu lại', () => {
        veDs(5);
        expect(screen.getAllByRole('link')).toHaveLength(DEN_HAN_SAN);
        const nut = screen.getByRole('button', { name: 'Xem cả 5' });
        expect(nut.getAttribute('aria-expanded')).toBe('false');
        fireEvent.click(nut);
        expect(screen.getAllByRole('link')).toHaveLength(5);
        fireEvent.click(screen.getByRole('button', { name: 'Thu gọn' }));
        expect(screen.getAllByRole('link')).toHaveLength(DEN_HAN_SAN);
        expect(screen.getAllByRole('link')[0].getAttribute('href')).toBe('/hoc?chu-de=s0');
    });

    it('từ ba chủ đề trở xuống thì không có nút; không có chủ đề nào thì có câu báo', () => {
        veDs(3);
        expect(screen.getAllByRole('link')).toHaveLength(3);
        expect(screen.queryByRole('button')).toBeNull();
        veDs(0);
        expect(screen.getAllByText(/Chưa có thẻ nào đến hạn/)).toHaveLength(1);
    });
});
