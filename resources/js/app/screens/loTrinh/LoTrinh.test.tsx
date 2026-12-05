// G5 tuần 9, mục tự kiểm 9, 11: màn Lộ trình (nhánh, tổng, tiếp theo, các cấp, bảng kỹ năng) và mục Lộ trình ở thanh điều hướng.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { BanDo } from '../../lib/loTrinh';
import { giaApi, toiMau, type Tuyen } from '../../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../../test/render';

const banDo = (doi: Partial<BanDo> = {}): BanDo => ({
    track: 'general',
    chosen: false,
    tracks: [
        { code: 'general', modules: 2 },
        { code: 'daily', modules: 1 },
        { code: 'work', modules: 0 },
        { code: 'academic', modules: 0 },
        { code: 'exam', modules: 1 },
    ],
    summary: { modules: 2, done: 1, percent: 63 },
    next: { module_id: 7, module_title: 'Thông tin cá nhân và giới thiệu', kind: 'read', title: 'Im Supermarkt', de: true, to: '/doc/5' },
    levels: [
        {
            level: 'A1',
            modules: [
                { id: 7, code: 'A1-M01', title: 'Thông tin cá nhân và giới thiệu', title_lang: 'vi', summary: null, items: 7, done: 2, percent: 29 },
                { id: 8, code: 'A1-M04', title: 'Food, shopping and money', title_lang: 'en', summary: null, items: 2, done: 2, percent: 100 },
            ],
        },
    ],
    skills: [
        { skill: 'grammar', level: 'A1', done: 1, total: 2 },
        { skill: 'read', level: 'A1', done: 1, total: 1 },
    ],
    ...doi,
});

function mo(d: BanDo, them: Record<string, Tuyen> = {}, toi = toiMau({ path: true })) {
    return giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toi } }), 'GET /api/v1/lo-trinh': () => ({ json: { data: d } }), ...them });
}

describe('Lộ trình học', () => {
    it('nhánh, tổng có thanh tiến độ, tiếp theo, các cấp, module xong, bảng kỹ năng; không nói đạt cấp', async () => {
        mo(banDo());
        const { container } = renderAppCoTaiKhoan('/lo-trinh');
        expect(await screen.findByRole('heading', { level: 1, name: 'Lộ trình học' })).toBeTruthy();
        const chon = screen.getByLabelText('Nhánh') as HTMLSelectElement;
        expect(chon.value).toBe('general');
        expect(Array.from(chon.options).map((o) => o.textContent)).toEqual([
            'Tiếng Đức tổng quát (2 module)',
            'Tiếng Đức đời sống (1 module)',
            'Tiếng Đức công việc (0 module)',
            'Tiếng Đức học thuật (0 module)',
            'Luyện thi (1 module)',
        ]);
        expect(screen.getByText('Đã xong 1/2 module · 63% nội dung')).toBeTruthy();
        expect(screen.getByRole('progressbar', { name: 'Tiến độ: 63%' }).getAttribute('aria-valuenow')).toBe('63');

        const tiep = screen.getByRole('region', { name: 'Tiếp theo' });
        const a = within(tiep).getByRole('link');
        expect(a.textContent).toBe('Đọc: Im Supermarkt');
        expect(a.getAttribute('href')).toBe('/doc/5');
        expect(within(a).getByText('Im Supermarkt').getAttribute('lang')).toBe('de');

        const cap = screen.getByRole('region', { name: 'A1 · 1/2 module đã xong' });
        expect(within(cap).getByRole('link', { name: 'Thông tin cá nhân và giới thiệu' }).getAttribute('href')).toBe('/lo-trinh/7');
        expect(within(cap).getByRole('link', { name: 'Thông tin cá nhân và giới thiệu' }).hasAttribute('lang')).toBe(false);
        expect(within(cap).getByRole('link', { name: 'Food, shopping and money' }).getAttribute('lang')).toBe('en');
        expect(within(cap).getByText('2/7 mục · 29%')).toBeTruthy();
        expect(within(cap).getByText('· Xong')).toBeTruthy();

        const kn = screen.getByRole('table', { name: 'Theo kỹ năng' });
        expect(within(kn).getByRole('rowheader', { name: 'Ngữ pháp' })).toBeTruthy();
        expect(within(kn).getAllByText('Nội dung A1')).toHaveLength(2);
        expect(within(kn).getByText('1/2')).toBeTruthy();
        expect(screen.getByText(/Đây không phải chứng nhận trình độ/)).toBeTruthy();
        expect(container.textContent).not.toMatch(/Trình độ:|bạn đã đạt/i);
    });

    it('đổi nhánh gọi PUT và hiện dữ liệu mới; lỗi thì báo và giữ nhánh cũ', async () => {
        let hong = false;
        const goi = mo(banDo(), {
            'PUT /api/v1/lo-trinh/nhanh': () =>
                hong
                    ? { status: 500, json: { message: 'x' } }
                    : { json: { data: banDo({ track: 'exam', chosen: true, summary: { modules: 1, done: 0, percent: 29 }, levels: [{ level: 'A1', modules: [banDo().levels[0].modules[0]] }] }) } },
        });
        renderAppCoTaiKhoan('/lo-trinh');
        const chon = (await screen.findByLabelText('Nhánh')) as HTMLSelectElement;
        fireEvent.change(chon, { target: { value: 'exam' } });
        expect(await screen.findByText('Đã xong 0/1 module · 29% nội dung')).toBeTruthy();
        expect((screen.getByLabelText('Nhánh') as HTMLSelectElement).value).toBe('exam');
        expect(goi.find((g) => g.method === 'PUT')?.body).toEqual({ track: 'exam' });

        hong = true;
        fireEvent.change(screen.getByLabelText('Nhánh'), { target: { value: 'daily' } });
        expect(await screen.findByRole('alert')).toBeTruthy();
        expect(screen.getByRole('alert').textContent).toBe('Chưa đổi được nhánh. Thử lại.');
        await waitFor(() => expect((screen.getByLabelText('Nhánh') as HTMLSelectElement).value).toBe('exam'));
    });

    it('khách xem thử: hộp chọn bị khoá', async () => {
        mo(banDo(), {}, toiMau({ guest: true, path: true }));
        renderAppCoTaiKhoan('/lo-trinh');
        await screen.findByRole('heading', { level: 1, name: 'Lộ trình học' });
        await waitFor(() => expect((screen.getByLabelText('Nhánh') as HTMLSelectElement).disabled).toBe(true));
    });

    it('mọi nhánh 0 module: câu "đang được soạn"; nhánh đang dùng 0 module: câu chọn nhánh khác', async () => {
        const rong = banDo({ tracks: banDo().tracks.map((x) => ({ ...x, modules: 0 })), summary: { modules: 0, done: 0, percent: 0 }, next: null, levels: [], skills: [] });
        mo(rong);
        const { unmount } = renderAppCoTaiKhoan('/lo-trinh');
        expect(await screen.findByText('Lộ trình đang được soạn.')).toBeTruthy();
        expect(screen.queryByLabelText('Nhánh')).toBeNull();
        unmount();

        mo(banDo({ track: 'work', summary: { modules: 0, done: 0, percent: 0 }, next: null, levels: [], skills: [] }));
        renderAppCoTaiKhoan('/lo-trinh');
        expect(await screen.findByText('Nhánh này chưa có module nào. Hãy chọn nhánh khác.')).toBeTruthy();
        expect(screen.queryByRole('progressbar')).toBeNull();
    });

    it('thanh điều hướng có mục Lộ trình chỉ khi toi.path', async () => {
        mo(banDo());
        const { unmount } = renderAppCoTaiKhoan('/lo-trinh');
        const nav = (await screen.findAllByRole('navigation', { name: 'Điều hướng chính' }))[0];
        await waitFor(() => expect(within(nav).getByRole('link', { name: 'Lộ trình' }).getAttribute('href')).toBe('/lo-trinh'));
        unmount();

        mo(banDo(), {}, toiMau());
        renderAppCoTaiKhoan('/lo-trinh');
        await screen.findByRole('heading', { level: 1, name: 'Lộ trình học' });
        for (const nav2 of screen.getAllByRole('navigation', { name: 'Điều hướng chính' })) expect(within(nav2).queryByRole('link', { name: 'Lộ trình' })).toBeNull();
    });
});
