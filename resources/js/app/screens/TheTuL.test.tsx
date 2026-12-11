import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { toiMau } from '../../test/fakeApi';
import { giaNoiDung, tuyenThe } from '../../test/noiDungGia';
import { renderAppCoTaiKhoan } from '../../test/render';

// Giao diện L, đợt 5a (docs/viec-giao-dien-l-dot-5a.md B.1): đầu trang Thẻ từ gọn lại; giao diện cũ giữ thứ tự cũ.
async function mo() {
    const goi = giaNoiDung({
        ...tuyenThe(1),
        'GET /api/v1/toi': () => ({ json: { data: toiMau() } }),
        'PUT /api/v1/the/1/so-tay': (b) => ({ json: { data: { starred: (b as { starred: boolean }).starred, note: null } } }),
    });
    renderAppCoTaiKhoan('/tu/1');
    await screen.findByRole('heading', { level: 1, name: 'das Brötchen' });
    await screen.findByRole('button', { name: /Tạm ngưng thẻ này/ });
    return goi;
}
const truoc = (a: Element, b: Element) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

beforeEach(() => {
    document.documentElement.dataset.skin = 'l';
});

afterEach(() => {
    delete document.documentElement.dataset.skin;
});

describe('Đầu trang Thẻ từ ở giao diện L', () => {
    it('nghe và sao cạnh từ, đứng trước nút Tạm ngưng; danh từ có dòng Số nhiều', async () => {
        await mo();
        expect(document.querySelector('[data-dau-the-l]')).toBeTruthy();
        const nghe = screen.getByRole('button', { name: 'Nghe' });
        expect(screen.getByRole('button', { name: 'Nghe chậm' })).toBeTruthy();
        expect(truoc(nghe, screen.getByRole('button', { name: /Tạm ngưng thẻ này/ }))).toBe(true);
        expect(screen.getByText('Số nhiều:', { exact: false })).toBeTruthy();
    });

    it('nút sao vẫn gửi PUT so-tay và đổi aria-pressed', async () => {
        const goi = await mo();
        const sao = screen.getByRole('button', { name: 'Đánh dấu sao' });
        fireEvent.click(sao);
        expect(sao.getAttribute('aria-pressed')).toBe('true');
        await waitFor(() => expect(goi.find((g) => g.method === 'PUT')?.url).toBe('/api/v1/the/1/so-tay'));
    });

    it('giao diện cũ: thứ tự cũ (Tạm ngưng trước Nghe), không có đầu trang L', async () => {
        delete document.documentElement.dataset.skin;
        await mo();
        expect(document.querySelector('[data-dau-the-l]')).toBeNull();
        expect(truoc(screen.getByRole('button', { name: /Tạm ngưng thẻ này/ }), screen.getByRole('button', { name: 'Nghe' }))).toBe(true);
    });
});
