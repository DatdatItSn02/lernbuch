// Giao diện L, đợt 5e: Lộ trình (ô bấm chọn nhánh, nút Học tiếp, dòng module bấm được) và một module.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { BanDo, ModuleChiTiet } from '../../lib/loTrinh';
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

const moduleMau = (): ModuleChiTiet => ({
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
});

function mo(d: BanDo, them: Record<string, Tuyen> = {}, toi = toiMau({ path: true })) {
    return giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toi } }), 'GET /api/v1/lo-trinh': () => ({ json: { data: d } }), ...them });
}

const nhom = () => screen.getByRole('group', { name: 'Nhánh' });
const nut = (ten: string) => within(nhom()).getByRole('button', { name: ten });
const ketQua = (a: HTMLElement) => a.querySelector('[data-ket-qua]');

describe('Lộ trình ở giao diện L', () => {
    beforeEach(() => {
        document.documentElement.dataset.skin = 'l';
    });
    afterEach(() => {
        delete document.documentElement.dataset.skin;
    });

    it('ô bấm chỉ có nhánh có module; bấm nhánh khác gọi PUT; bấm lại nhánh đang chọn thì không', async () => {
        const goi = mo(banDo(), {
            'PUT /api/v1/lo-trinh/nhanh': () => ({
                json: { data: banDo({ track: 'exam', chosen: true, summary: { modules: 1, done: 0, percent: 29 }, levels: [{ level: 'A1', modules: [banDo().levels[0].modules[0]] }] }) },
            }),
        });
        renderAppCoTaiKhoan('/lo-trinh');
        await screen.findByRole('heading', { level: 1, name: 'Lộ trình học' });
        expect(screen.queryByRole('combobox')).toBeNull();
        expect(within(nhom()).getAllByRole('button').map((b) => b.textContent)).toEqual(['Tổng quát', 'Đời sống', 'Luyện thi']);
        expect(within(nhom()).getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent)).toEqual(['Tổng quát']);

        fireEvent.click(nut('Tổng quát'));
        expect(goi.filter((g) => g.method === 'PUT')).toHaveLength(0);

        fireEvent.click(nut('Luyện thi'));
        expect(await screen.findByText('Đã xong 0/1 module · 29% nội dung')).toBeTruthy();
        expect(goi.find((g) => g.method === 'PUT')?.body).toEqual({ track: 'exam' });
        expect(nut('Luyện thi').getAttribute('aria-pressed')).toBe('true');
    });

    it('lỗi: PUT 500 thì báo và giữ nhánh cũ', async () => {
        mo(banDo(), { 'PUT /api/v1/lo-trinh/nhanh': () => ({ status: 500, json: { message: 'x' } }) });
        renderAppCoTaiKhoan('/lo-trinh');
        await screen.findByRole('group', { name: 'Nhánh' });
        fireEvent.click(nut('Đời sống'));
        expect((await screen.findByRole('alert')).textContent).toBe('Chưa đổi được nhánh, bạn thử lại nhé.');
        await waitFor(() => expect(nut('Tổng quát').getAttribute('aria-pressed')).toBe('true'));
    });

    it('khách xem thử: các nút bị khoá', async () => {
        mo(banDo(), {}, toiMau({ guest: true, path: true }));
        renderAppCoTaiKhoan('/lo-trinh');
        await screen.findByRole('group', { name: 'Nhánh' });
        for (const b of within(nhom()).getAllByRole('button')) expect((b as HTMLButtonElement).disabled).toBe(true);
    });

    it('chỉ một nhánh có module thì không có nhóm Nhánh', async () => {
        mo(banDo({ tracks: banDo().tracks.map((x) => ({ ...x, modules: x.code === 'general' ? 2 : 0 })) }));
        renderAppCoTaiKhoan('/lo-trinh');
        await screen.findByText('Đã xong 1/2 module · 63% nội dung');
        expect(screen.queryByRole('group', { name: 'Nhánh' })).toBeNull();
    });

    it('nhánh đang dùng 0 module: nút của nó có mặt và đang chọn; câu chọn nhánh khác', async () => {
        mo(banDo({ track: 'work', summary: { modules: 0, done: 0, percent: 0 }, next: null, levels: [], skills: [] }));
        renderAppCoTaiKhoan('/lo-trinh');
        expect(await screen.findByText('Nhánh này chưa có module nào. Hãy chọn nhánh khác.')).toBeTruthy();
        expect(nut('Công việc').getAttribute('aria-pressed')).toBe('true');
    });

    it('Tiếp theo: nút Học tiếp có mô tả là mục tiếp', async () => {
        mo(banDo());
        renderAppCoTaiKhoan('/lo-trinh');
        const hoc = await screen.findByRole('link', { name: 'Học tiếp' });
        expect(hoc.getAttribute('href')).toBe('/doc/5');
        expect(document.getElementById(hoc.getAttribute('aria-describedby')!)?.textContent).toBe('Đọc: Im Supermarkt');
    });

    it('lỗi: không có next thì không có nút Học tiếp', async () => {
        mo(banDo({ next: null }));
        renderAppCoTaiKhoan('/lo-trinh');
        await screen.findByText('Đã xong 1/2 module · 63% nội dung');
        expect(screen.queryByRole('link', { name: 'Học tiếp' })).toBeNull();
    });

    it('module là dòng bấm được: tiến độ, ô Xong, lang; trang chỉ còn thanh tổng', async () => {
        mo(banDo());
        renderAppCoTaiKhoan('/lo-trinh');
        const a = await screen.findByRole('link', { name: /^Thông tin cá nhân và giới thiệu/ });
        expect(a.getAttribute('href')).toBe('/lo-trinh/7');
        expect(a.textContent).toContain('2/7 mục · 29%');
        expect(ketQua(a)).toBeNull();
        const b = screen.getByRole('link', { name: /^Food, shopping and money/ });
        expect(ketQua(b)?.getAttribute('data-ket-qua')).toBe('dat');
        expect(ketQua(b)?.textContent).toBe('Xong');
        expect(within(b).getByText('Food, shopping and money').getAttribute('lang')).toBe('en');
        expect(screen.getAllByRole('progressbar')).toHaveLength(1);
    });

    it('một module: mục là dòng bấm được; chưa làm thì không có ô và không có chữ "Chưa làm"', async () => {
        giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiMau({ path: true }) } }),
            'GET /api/v1/lo-trinh/7': () => ({ json: { data: moduleMau() } }),
        });
        const { container } = renderAppCoTaiKhoan('/lo-trinh/7');
        const g = await screen.findByRole('link', { name: /^Genus: der, die, das/ });
        expect(g.getAttribute('href')).toBe('/ngu-phap/g-A1-22');
        expect(ketQua(g)?.getAttribute('data-ket-qua')).toBe('dat');
        const tu = screen.getByRole('link', { name: /^Bánh mì · bánh ngọt/ });
        expect(ketQua(tu)?.textContent).toBe('2/5 từ đã học');
        expect(ketQua(tu)?.getAttribute('data-ket-qua')).toBe('chua');
        expect(within(tu).getByText('Bánh mì · bánh ngọt').hasAttribute('lang')).toBe(false);
        expect(ketQua(screen.getByRole('link', { name: /^Im Café/ }))?.textContent).toBe('1/3 câu đã đạt');
        expect(ketQua(screen.getByRole('link', { name: /^Übungstest A1/ }))).toBeNull();
        expect(container.textContent).not.toContain('Chưa làm');
    });
});

describe('Lộ trình ở giao diện cũ', () => {
    it('còn ô chọn Nhánh, không có nút Học tiếp', async () => {
        mo(banDo());
        renderAppCoTaiKhoan('/lo-trinh');
        expect(await screen.findByRole('combobox', { name: 'Nhánh' })).toBeTruthy();
        expect(screen.queryByRole('link', { name: 'Học tiếp' })).toBeNull();
    });
});
