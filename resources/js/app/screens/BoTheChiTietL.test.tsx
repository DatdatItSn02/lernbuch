import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { TheChiTiet } from '../lib/noiDung';
import { chiTiet, giaNoiDung } from '../../test/noiDungGia';
import { renderApp } from '../../test/render';

// Giao diện L, đợt 5b (docs/viec-giao-dien-l-dot-5b.md 1.4): form viết thẻ mới nằm sau một nút.
const brot = chiTiet(2) as TheChiTiet;
const rieng = { ...(chiTiet(10) as TheChiTiet), id: 90, front: 'die Brezel', word: 'Brezel', own: true as const, meanings: { vi: 'bánh xoắn' }, examples: [], note: null };
const mo = () =>
    giaNoiDung({
        'GET /api/v1/bo-cua-toi/7': () => ({
            json: {
                data: { deck: { id: 7, slug: 'bo-7', name: 'Bánh mì', description: null, count: 1, updated_at: 1 }, progress: { due: 1, new: 1, levels: [1, 1, 0, 0, 0, 0] }, cards: [brot] },
                meta: { page: 1, per_page: 20, total: 1, pages: 1 },
            },
        }),
        'POST /api/v1/bo-cua-toi/7/the-rieng': () => ({ status: 201, json: { data: rieng } }),
    });

beforeEach(() => {
    document.documentElement.dataset.skin = 'l';
});
afterEach(() => {
    delete document.documentElement.dataset.skin;
});

describe('Viết thẻ mới ở giao diện L', () => {
    it('ẩn sau nút; mở thì ô đầu giữ tiêu điểm; lưu xong form vẫn mở', async () => {
        const goi = mo();
        renderApp('/bo-the/7');
        const nut = await screen.findByRole('button', { name: 'Viết thẻ mới' });
        expect(screen.queryByLabelText('Từ hoặc câu tiếng Đức')).toBeNull();
        fireEvent.click(nut);
        expect(nut.getAttribute('aria-expanded')).toBe('true');
        const o = screen.getByLabelText('Từ hoặc câu tiếng Đức');
        await waitFor(() => expect(document.activeElement).toBe(o));
        const form = screen.getByRole('form', { name: 'Viết thẻ mới' });
        fireEvent.change(o, { target: { value: 'Brezel' } });
        fireEvent.change(within(form).getByLabelText('Nghĩa'), { target: { value: 'bánh xoắn' } });
        fireEvent.click(within(form).getByRole('button', { name: 'Lưu' }));
        await waitFor(() => expect(goi.some((g) => g.method === 'POST' && g.url === '/api/v1/bo-cua-toi/7/the-rieng')).toBe(true));
        expect(screen.getByRole('form', { name: 'Viết thẻ mới' })).toBeTruthy();
    });

    it('giao diện cũ: form hiện sẵn, không có nút mở', async () => {
        delete document.documentElement.dataset.skin;
        mo();
        renderApp('/bo-the/7');
        await screen.findByRole('form', { name: 'Viết thẻ mới' });
        expect(screen.queryByRole('button', { name: 'Viết thẻ mới' })).toBeNull();
    });
});
