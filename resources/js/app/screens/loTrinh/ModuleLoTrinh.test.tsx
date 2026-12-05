// G5 tuần 9, mục tự kiểm 10: màn một module của lộ trình.
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { ModuleChiTiet } from '../../lib/loTrinh';
import { giaApi, toiMau } from '../../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../../test/render';

const moduleMau = (doi: Partial<ModuleChiTiet> = {}): ModuleChiTiet => ({
    id: 7,
    code: 'A1-M01',
    level: 'A1',
    title: 'Thông tin cá nhân và giới thiệu',
    title_lang: 'vi',
    summary: 'Giới thiệu bản thân.',
    tracks: ['general', 'exam'],
    items: 4,
    done: 1,
    percent: 40,
    list: [
        { kind: 'grammar', id: 1, title: 'Genus: der, die, das', de: true, to: '/ngu-phap/g-A1-22', done: true, progress: null },
        { kind: 'topic', id: 2, title: 'Bánh mì · bánh ngọt', de: false, to: '/chu-de/banh-mi-tu-vung', done: false, progress: { x: 2, n: 5 } },
        { kind: 'listen', id: 3, title: 'Im Café', de: true, to: '/nghe/3', done: false, progress: { x: 1, n: 3 } },
        { kind: 'exam', id: 4, title: 'Übungstest A1', de: true, to: '/de-luyen/4', done: false, progress: null },
    ],
    ...doi,
});

function mo(m: ModuleChiTiet | null) {
    giaApi({
        'GET /api/v1/toi': () => ({ json: { data: toiMau({ path: true }) } }),
        'GET /api/v1/lo-trinh/7': () => (m ? { json: { data: m } } : { status: 404, json: { message: 'Not found' } }),
    });
}

describe('Module của lộ trình', () => {
    it('dòng tổng, thanh tiến độ, mô tả, mục đúng thứ tự, link, lang, trạng thái bốn dạng', async () => {
        mo(moduleMau());
        renderAppCoTaiKhoan('/lo-trinh/7');
        expect(await screen.findByRole('heading', { level: 1, name: 'Thông tin cá nhân và giới thiệu' })).toBeTruthy();
        expect(screen.getByText('A1 · 1/4 mục · 40%')).toBeTruthy();
        expect(screen.getByRole('progressbar', { name: 'Tiến độ: 40%' })).toBeTruthy();
        expect(screen.getByText('Giới thiệu bản thân.')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Về lộ trình' }).getAttribute('href')).toBe('/lo-trinh');
        expect(screen.queryByText('Bạn đã xong module này.')).toBeNull();

        const ds = within(screen.getByRole('region', { name: 'Nội dung của module' })).getAllByRole('listitem');
        expect(ds.map((li) => within(li).getByRole('link').textContent)).toEqual(['Genus: der, die, das', 'Bánh mì · bánh ngọt', 'Im Café', 'Übungstest A1']);
        expect(ds.map((li) => within(li).getByRole('link').getAttribute('href'))).toEqual(['/ngu-phap/g-A1-22', '/chu-de/banh-mi-tu-vung', '/nghe/3', '/de-luyen/4']);
        expect(ds.map((li) => within(li).getByRole('link').getAttribute('lang'))).toEqual(['de', null, 'de', 'de']);
        expect(within(ds[0]).getByText('Ngữ pháp')).toBeTruthy();
        expect(within(ds[0]).getByText('Xong')).toBeTruthy();
        expect(within(ds[1]).getByText('2/5 từ đã học')).toBeTruthy();
        expect(within(ds[2]).getByText('1/3 câu đã đạt')).toBeTruthy();
        expect(within(ds[3]).getByText('Chưa làm')).toBeTruthy();
    });

    it('module xong: câu báo xong; tên tiếng Anh có lang', async () => {
        mo(moduleMau({ done: 4, items: 4, percent: 100, title: 'Food, shopping and money', title_lang: 'en', summary: null }));
        renderAppCoTaiKhoan('/lo-trinh/7');
        const h1 = await screen.findByRole('heading', { level: 1 });
        expect(h1.getAttribute('lang')).toBe('en');
        expect(screen.getByText('Bạn đã xong module này.')).toBeTruthy();
    });

    it('404 thì trang không thấy', async () => {
        mo(null);
        renderAppCoTaiKhoan('/lo-trinh/7');
        expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
        expect(screen.queryByText('Nội dung của module')).toBeNull();
    });
});
