import 'fake-indexeddb/auto';
import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { anhMau } from '../../test/anhNgayGia';
import { giaApi, toiMau } from '../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../test/render';
import type { AnhNgay } from '../lib/anhNgay';
import { datLaiChoTest } from '../lib/hangCho';

// Giao diện L, đợt 4: màn Ảnh hôm nay (docs/viec-giao-dien-l-dot-4.md 1.6).
const mo = (anh: AnhNgay | null) => {
    giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau() } }), 'GET /api/v1/anh-hom-nay': () => ({ json: { data: anh } }) });
    renderAppCoTaiKhoan('/anh-hom-nay');
};

beforeEach(async () => {
    document.documentElement.dataset.skin = 'l';
    await datLaiChoTest();
});

afterEach(async () => {
    delete document.documentElement.dataset.skin;
    await datLaiChoTest();
});

describe('Màn Ảnh hôm nay', () => {
    it('danh sách đủ từ theo thứ tự; từ có thẻ là link; nút học chỉ các từ có thẻ', async () => {
        mo(anhMau());
        await screen.findByRole('link', { name: 'Học 2 từ này' });
        const ds = document.querySelector<HTMLElement>('[data-tu-anh-list]')!;
        const dong = within(ds).getAllByRole('listitem');
        expect(dong.map((li) => li.querySelector('[lang="de"]')?.textContent)).toEqual(['das Brötchen', 'das Brot', 'der Ofen']);
        expect(within(dong[0]).getByRole('link', { name: 'das Brötchen' }).getAttribute('href')).toBe('/tu/1');
        expect(within(dong[2]).queryByRole('link')).toBeNull();
        expect(screen.getByRole('link', { name: 'Học 2 từ này' }).getAttribute('href')).toBe('/hoc?the=1,2');
        expect(screen.getByRole('heading', { level: 1, name: 'Ảnh hôm nay' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Về Hôm nay' }).getAttribute('href')).toBe('/hom-nay');
        // Đợt 27i: mạo từ tô màu theo giống như các danh sách từ khác, kể cả từ không có thẻ
        expect(dong[0].querySelector('.text-das')?.textContent).toBe('das');
        expect(dong[2].querySelector('.text-der')?.textContent).toBe('der');
        expect(within(dong[0]).getByRole('button', { name: 'Lưu das Brötchen vào Sổ tay' })).toBeTruthy();
        expect(within(dong[2]).queryByRole('button', { name: /Sổ tay/ })).toBeNull();
    });

    it('không từ nào có thẻ: không có nút học', async () => {
        const a = anhMau();
        mo({ ...a, words: a.words.map((w) => ({ ...w, card: null })) });
        await screen.findByRole('button', { name: 'Nghe từ der Ofen' });
        expect(screen.queryByRole('link', { name: /^Học \d/ })).toBeNull();
    });

    it('chưa có ảnh: câu báo và link về Hôm nay', async () => {
        mo(null);
        expect(await screen.findByText('Hôm nay chưa có ảnh.')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Về Hôm nay' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Quay lại Hôm nay' }).getAttribute('href')).toBe('/hom-nay');
    });
});
