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

    // Đợt 27i: mỗi bộ một dòng như một chủ đề; con số đủ ý nằm trong tên đọc của link, mô tả của bộ ở trang bộ
    it('có bộ: cả dòng mở trang bộ; đã học trên tất cả, số đến hạn trong tên đọc; form tạo bộ nằm trong phiếu', async () => {
        giaNoiDung({
            'GET /api/v1/bo-cua-toi': danhSach([bo(4, 'Bánh mì', { description: 'Từ ở tiệm' }), bo(2, 'Số đếm', { due: 0, new: 0 }), bo(3, 'Rỗng', { count: 0, due: 0, new: 0 })]),
        });
        renderApp('/bo-the');
        const ds = await screen.findByRole('region', { name: 'Bộ thẻ của tôi' });
        const link = await within(ds).findByRole('link', { name: 'Bánh mì, 3 thẻ, 1 đến hạn, 2 chưa học' });
        expect(
            within(ds)
                .getAllByRole('link')
                .map((a) => a.getAttribute('href')),
        ).toEqual(['/bo-the/4', '/bo-the/2', '/bo-the/3']);
        expect(link.closest('li')?.textContent).toContain('1/3');
        // Bộ đã học hết và không còn thẻ đến hạn thì có dấu tích thay cho con số
        expect(within(ds).getByRole('link', { name: 'Số đếm, 3 thẻ, 0 đến hạn, 0 chưa học' }).closest('li')?.textContent).not.toContain('3/3');
        expect(within(ds).getByRole('link', { name: /^Rỗng/ }).closest('li')?.textContent).toContain('0/0');

        expect(screen.queryByLabelText('Tên bộ')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Tạo bộ' }));
        const phieu = await screen.findByRole('dialog', { name: 'Tạo bộ' });
        expect(within(phieu).getByLabelText('Tên bộ')).toBeTruthy();
    });

    it('tạo bộ trong phiếu: gói đã đủ số bộ thì báo dưới form, phiếu vẫn mở', async () => {
        giaNoiDung({
            'GET /api/v1/bo-cua-toi': danhSach([bo(4, 'Bánh mì')]),
            'POST /api/v1/bo-cua-toi': () => ({ status: 403, json: { code: 'het_bo', message: 'Gói này đã đủ số bộ thẻ.' } }),
        });
        renderApp('/bo-the');
        fireEvent.click(await screen.findByRole('button', { name: 'Tạo bộ' }));
        const phieu = await screen.findByRole('dialog', { name: 'Tạo bộ' });
        fireEvent.change(within(phieu).getByLabelText('Tên bộ'), { target: { value: 'Nữa' } });
        fireEvent.click(within(phieu).getByRole('button', { name: 'Tạo bộ' }));
        expect((await within(phieu).findByRole('alert')).textContent).toContain('Gói này đã đủ số bộ thẻ.');
        expect(where()).toBe('/bo-the');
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

    it('đủ số bộ của gói: không có nút tạo, có câu báo số bộ', async () => {
        giaNoiDung({ 'GET /api/v1/bo-cua-toi': danhSach([bo(1, 'Một')], { limit: 1, can_create: false }) });
        renderApp('/bo-the');
        expect(await screen.findByText('Gói của bạn tạo được tối đa 1 bộ thẻ.')).toBeTruthy();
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
