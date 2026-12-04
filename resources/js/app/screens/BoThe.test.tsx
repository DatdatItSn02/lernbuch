// G5 tuần 1, mục tự kiểm 9: trang Bộ thẻ của tôi.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { giaApi, toiMau, type Tuyen } from '../../test/fakeApi';
import { giaNoiDung } from '../../test/noiDungGia';
import { renderApp, renderAppCoTaiKhoan } from '../../test/render';

const where = () => screen.getByTestId('duong-dan').textContent;
const bo = (id: number, name: string, doi = {}) => ({ id, slug: `bo-${id}`, name, description: null, count: 3, updated_at: 1, due: 1, new: 2, ...doi });
const danhSach =
    (data: unknown[], meta = {}): Tuyen =>
    () => ({ json: { data, meta: { limit: 50, can_create: true, own_cards: 0, ...meta } } });

describe('Bộ thẻ của tôi', () => {
    it('trống: câu chỉ cách, form tạo bộ', async () => {
        giaNoiDung({ 'GET /api/v1/bo-cua-toi': danhSach([]) });
        renderApp('/bo-the');
        expect(await screen.findByText(/Chưa có bộ nào/)).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Tạo bộ' })).toBeTruthy();
    });

    it('có bộ: tên dẫn tới trang bộ, số thẻ và số đến hạn nói bằng câu', async () => {
        giaNoiDung({ 'GET /api/v1/bo-cua-toi': danhSach([bo(4, 'Bánh mì', { description: 'Từ ở tiệm' }), bo(2, 'Số đếm')]) });
        renderApp('/bo-the');
        const ds = await screen.findByRole('region', { name: 'Bộ thẻ của tôi' });
        expect(
            within(ds)
                .getAllByRole('link')
                .map((a) => [a.textContent, a.getAttribute('href')]),
        ).toEqual([
            ['Bánh mì', '/bo-the/4'],
            ['Số đếm', '/bo-the/2'],
        ]);
        expect(within(ds).getByText('Từ ở tiệm')).toBeTruthy();
        expect(within(ds).getAllByText('Số thẻ: 3 · 1 đến hạn, 2 chưa học')).toHaveLength(2);
    });

    it('tạo bộ: gửi tên và mô tả, xong thì sang trang bộ; lỗi 422 hiện dưới ô tên', async () => {
        let lan = 0;
        const goi = giaNoiDung({
            'GET /api/v1/bo-cua-toi': danhSach([]),
            'POST /api/v1/bo-cua-toi': () =>
                ++lan === 1
                    ? { status: 422, json: { message: 'sai', errors: { name: ['Tên bộ đã quá dài.'] } } }
                    : { status: 201, json: { data: bo(9, 'Mới', { count: 0 }) } },
            'GET /api/v1/bo-cua-toi/9': () => ({
                json: {
                    data: { deck: bo(9, 'Mới', { count: 0 }), progress: { due: 0, new: 0, levels: [0, 0, 0, 0, 0, 0] }, cards: [] },
                    meta: { page: 1, per_page: 20, total: 0, pages: 1 },
                },
            }),
        });
        renderApp('/bo-the');
        fireEvent.change(await screen.findByLabelText('Tên bộ'), { target: { value: 'Mới' } });
        fireEvent.change(screen.getByLabelText('Mô tả (không bắt buộc)'), { target: { value: 'ghi' } });
        fireEvent.click(screen.getByRole('button', { name: 'Tạo bộ' }));
        expect(await screen.findByText('Tên bộ đã quá dài.')).toBeTruthy();
        expect(screen.getByLabelText('Tên bộ').getAttribute('aria-invalid')).toBe('true');

        fireEvent.click(screen.getByRole('button', { name: 'Tạo bộ' }));
        await waitFor(() => expect(where()).toBe('/bo-the/9'));
        expect(goi.filter((g) => g.method === 'POST').at(-1)?.body).toEqual({ name: 'Mới', description: 'ghi' });
    });

    it('đủ số bộ của gói: không có form, có câu báo số bộ', async () => {
        giaNoiDung({ 'GET /api/v1/bo-cua-toi': danhSach([bo(1, 'Một')], { limit: 1, can_create: false }) });
        renderApp('/bo-the');
        expect(await screen.findByText('Gói đang dùng cho 1 bộ thẻ.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Tạo bộ' })).toBeNull();
    });

    it('khách xem thử: chỉ có câu mời đăng nhập, không gọi danh sách', async () => {
        const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ guest: true }) } }), 'GET /api/v1/bo-cua-toi': danhSach([]) });
        renderAppCoTaiKhoan('/bo-the');
        expect(await screen.findByText('Đăng nhập để tạo bộ thẻ của riêng bạn.')).toBeTruthy();
        expect(goi.some((g) => g.url.startsWith('/api/v1/bo-cua-toi'))).toBe(false);
    });

    it('mất mạng: nút tạo bộ tắt, có câu báo cần mạng', async () => {
        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
        giaNoiDung({ 'GET /api/v1/bo-cua-toi': danhSach([]) });
        renderApp('/bo-the');
        fireEvent.change(await screen.findByLabelText('Tên bộ'), { target: { value: 'Mới' } });
        expect((screen.getByRole('button', { name: 'Tạo bộ' }) as HTMLButtonElement).disabled).toBe(true);
        expect(screen.getByText('Cần có mạng để sửa bộ thẻ.')).toBeTruthy();
    });
});
