// G5 tuần 1, mục tự kiểm 10: trang một bộ thẻ.
import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import * as offline from '../lib/offline';
import type { TheChiTiet } from '../lib/noiDung';
import type { Tuyen } from '../../test/fakeApi';
import { chiTiet, giaNoiDung } from '../../test/noiDungGia';
import { renderApp } from '../../test/render';

const where = () => screen.getByTestId('duong-dan').textContent;
const brot = chiTiet(2) as TheChiTiet;
const rieng = {
    ...(chiTiet(10) as TheChiTiet),
    id: 90,
    front: 'die Brezel',
    word: 'Brezel',
    own: true as const,
    meanings: { vi: 'bánh xoắn' },
    examples: [],
    note: null,
};
const deck = (count: number) => ({ id: 7, slug: 'bo-7', name: 'Bánh mì', description: 'Từ ở tiệm', count, updated_at: 1 });
const trang =
    (cards: unknown[], doi = {}): Tuyen =>
    () => ({
        json: {
            data: { deck: deck(cards.length), progress: { due: 1, new: 1, levels: [1, 1, 0, 0, 0, 0] }, cards, ...doi },
            meta: { page: 1, per_page: 20, total: cards.length, pages: 1 },
        },
    });

describe('Trang một bộ thẻ', () => {
    it('có thẻ: nút học tới phiên của bộ, thẻ tự viết có nhãn và nút sửa', async () => {
        giaNoiDung({ 'GET /api/v1/bo-cua-toi/7': trang([brot, rieng]) });
        renderApp('/bo-the/7');
        expect(await screen.findByRole('heading', { name: 'Bánh mì' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Ôn 1 · học 1 từ mới' }).getAttribute('href')).toBe('/hoc?chu-de=bo-7');
        expect(screen.getByRole('img', { name: '2 mục: 0 đã thuộc, 1 đang học, 1 chưa học, 1 đến hạn ôn' })).toBeTruthy();
        const ds = screen.getByRole('region', { name: 'Bộ thẻ của tôi' });
        expect(within(ds).getAllByText('Thẻ tự viết')).toHaveLength(1);
        expect(within(ds).getAllByRole('button', { name: 'Sửa thẻ' })).toHaveLength(1);
        expect(within(ds).getByRole('heading', { level: 2, name: '2 thẻ' })).toBeTruthy();
        expect(within(ds).getByText('bánh xoắn')).toBeTruthy();
    });

    it('G5 tuần 4: thẻ AI rút từ bài nghe có nhãn "AI, chưa duyệt"; thẻ tự viết thường thì không', async () => {
        giaNoiDung({ 'GET /api/v1/bo-cua-toi/7': trang([{ ...rieng, ai: true as const }, { ...rieng, id: 91, front: 'der Kaffee', word: 'Kaffee' }]) });
        renderApp('/bo-the/7');
        const ds = await screen.findByRole('region', { name: 'Bộ thẻ của tôi' });
        expect(within(ds).getAllByText('AI, chưa duyệt')).toHaveLength(1);
        expect(within(ds).getAllByText('Thẻ tự viết')).toHaveLength(2);
    });

    it('bộ trống: không có ô học, có câu chỉ cách thêm thẻ', async () => {
        giaNoiDung({ 'GET /api/v1/bo-cua-toi/7': trang([]) });
        renderApp('/bo-the/7');
        expect(await screen.findByText(/Bộ này chưa có thẻ/)).toBeTruthy();
        expect(screen.queryByRole('link', { name: /^(Ôn|Học) \d/ })).toBeNull();
    });

    it('bỏ thẻ có sẵn thì gửi ngay; bỏ thẻ tự viết phải xác nhận', async () => {
        const goi = giaNoiDung({
            'GET /api/v1/bo-cua-toi/7': trang([brot, rieng]),
            'DELETE /api/v1/bo-cua-toi/7/the/2': () => ({ json: { data: { deleted_card: false, count: 1 } } }),
            'DELETE /api/v1/bo-cua-toi/7/the/90': () => ({ json: { data: { deleted_card: true, count: 0 } } }),
        });
        renderApp('/bo-the/7');
        fireEvent.click(await screen.findByRole('button', { name: 'Bỏ “das Brot” khỏi bộ' }));
        await waitFor(() => expect(goi.some((g) => g.method === 'DELETE' && g.url === '/api/v1/bo-cua-toi/7/the/2')).toBe(true));

        fireEvent.click(screen.getByRole('button', { name: 'Bỏ “die Brezel” khỏi bộ' }));
        expect(goi.some((g) => g.url === '/api/v1/bo-cua-toi/7/the/90')).toBe(false);
        expect(await screen.findByText(/sẽ bị xoá hẳn/)).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Xoá' }));
        await waitFor(() => expect(goi.some((g) => g.url === '/api/v1/bo-cua-toi/7/the/90')).toBe(true));
    });

    // Đợt 5b: form nằm sau một nút; đợt 27i: nút mở phiếu
    it('viết thẻ mới trong phiếu: ô đầu có tiêu điểm; gửi ô, ô rỗng thành null; lỗi 422 hiện dưới đúng ô; lưu xong viết tiếp được', async () => {
        let lan = 0;
        const goi = giaNoiDung({
            'GET /api/v1/bo-cua-toi/7': trang([brot]),
            'POST /api/v1/bo-cua-toi/7/the-rieng': () =>
                ++lan === 1 ? { status: 422, json: { message: 'sai', errors: { front: ['Mặt trước cần có chữ.'] } } } : { status: 201, json: { data: rieng } },
        });
        renderApp('/bo-the/7');
        const nut = await screen.findByRole('button', { name: 'Viết thẻ mới' });
        expect(screen.queryByRole('form')).toBeNull();
        fireEvent.click(nut);
        const form = await screen.findByRole('form', { name: 'Viết thẻ mới' });
        await waitFor(() => expect(document.activeElement).toBe(within(form).getByLabelText('Từ hoặc câu tiếng Đức')));
        fireEvent.change(within(form).getByLabelText('Từ hoặc câu tiếng Đức'), { target: { value: 'Brezel' } });
        fireEvent.change(within(form).getByLabelText('Mạo từ'), { target: { value: 'die' } });
        fireEvent.change(within(form).getByLabelText('Nghĩa'), { target: { value: 'bánh xoắn' } });
        fireEvent.click(within(form).getByRole('button', { name: 'Lưu' }));
        expect(await within(form).findByText('Mặt trước cần có chữ.')).toBeTruthy();
        expect(within(form).getByLabelText('Từ hoặc câu tiếng Đức').getAttribute('aria-invalid')).toBe('true');

        fireEvent.click(within(form).getByRole('button', { name: 'Lưu' }));
        await waitFor(() => expect(lan).toBe(2));
        expect(goi.filter((g) => g.method === 'POST').at(-1)?.body).toEqual({
            front: 'Brezel',
            article: 'die',
            forms: null,
            meaning: 'bánh xoắn',
            example: null,
            example_meaning: null,
            note: null,
        });
        await waitFor(() => expect((within(form).getByLabelText('Nghĩa') as HTMLInputElement).value).toBe(''));
        // Phiếu vẫn mở, báo đã thêm, tiêu điểm về ô đầu để viết thẻ kế; đóng thì tiêu điểm về nút đã mở
        const phieu = screen.getByRole('dialog', { name: 'Viết thẻ mới' });
        expect(within(phieu).getByRole('status').textContent).toBe('Đã thêm “Brezel”. Bạn có thể viết tiếp thẻ khác.');
        expect(document.activeElement).toBe(within(form).getByLabelText('Từ hoặc câu tiếng Đức'));
        fireEvent.keyDown(document, { key: 'Escape' });
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(document.activeElement).toBe(nut);
    });

    it('ô không bắt buộc nằm sau một nút; máy chủ báo lỗi ở ô đang giấu thì ô tự hiện ra', async () => {
        const goi = giaNoiDung({
            'GET /api/v1/bo-cua-toi/7': trang([brot]),
            'POST /api/v1/bo-cua-toi/7/the-rieng': () => ({ status: 422, json: { message: 'sai', errors: { note: ['Ghi chú đã quá dài.'] } } }),
        });
        renderApp('/bo-the/7');
        fireEvent.click(await screen.findByRole('button', { name: 'Viết thẻ mới' }));
        const form = await screen.findByRole('form', { name: 'Viết thẻ mới' });
        const them = within(form).getByRole('button', { name: 'Thêm dạng từ, ví dụ, ghi chú' });
        expect(them.getAttribute('aria-expanded')).toBe('false');
        expect(within(form).queryByRole('textbox', { name: 'Câu ví dụ' })).toBeNull();
        fireEvent.click(them);
        expect(within(form).getByRole('textbox', { name: 'Câu ví dụ' })).toBeTruthy();
        fireEvent.click(them);
        fireEvent.change(within(form).getByLabelText('Từ hoặc câu tiếng Đức'), { target: { value: 'Brezel' } });
        fireEvent.change(within(form).getByLabelText('Nghĩa'), { target: { value: 'bánh xoắn' } });
        fireEvent.click(within(form).getByRole('button', { name: 'Lưu' }));
        expect(await within(form).findByText('Ghi chú đã quá dài.')).toBeTruthy();
        expect(within(form).getByRole('textbox', { name: 'Ghi chú' }).getAttribute('aria-invalid')).toBe('true');
        expect(goi.filter((g) => g.method === 'POST')).toHaveLength(1);
    });

    it('sửa thẻ tự viết: tải đủ thẻ, chỉ gửi ô đã đổi', async () => {
        const goi = giaNoiDung({
            'GET /api/v1/bo-cua-toi/7': trang([rieng]),
            'GET /api/v1/the/90': () => ({
                json: {
                    data: { ...rieng, article: 'die', note: 'Bayern', examples: [{ id: 3, sentence: 'Die Brezel ist gut.', translations: { vi: 'Ngon.' } }] },
                },
            }),
            'PUT /api/v1/the-rieng/90': () => ({ json: { data: rieng } }),
        });
        renderApp('/bo-the/7');
        fireEvent.click(await screen.findByRole('button', { name: 'Sửa thẻ' }));
        const form = await screen.findByRole('form', { name: 'Sửa thẻ' });
        expect((within(form).getByLabelText('Từ hoặc câu tiếng Đức') as HTMLInputElement).value).toBe('Brezel');
        // Thẻ đã có câu ví dụ, ghi chú thì các ô thêm mở sẵn, không có nút để giấu
        expect((within(form).getByLabelText('Câu ví dụ') as HTMLInputElement).value).toBe('Die Brezel ist gut.');
        expect(within(form).queryByRole('button', { name: 'Thêm dạng từ, ví dụ, ghi chú' })).toBeNull();
        fireEvent.change(within(form).getByLabelText('Nghĩa'), { target: { value: 'bánh mì xoắn' } });
        fireEvent.click(within(form).getByRole('button', { name: 'Lưu' }));
        await waitFor(() => expect(goi.some((g) => g.method === 'PUT')).toBe(true));
        expect(goi.find((g) => g.method === 'PUT')?.body).toEqual({ meaning: 'bánh mì xoắn' });
    });

    it('xoá bộ: hỏi lại, xoá cả bản tải trên máy, về danh sách bộ', async () => {
        const xoaTai = vi.spyOn(offline, 'xoaChuDeTai');
        giaNoiDung({
            'GET /api/v1/bo-cua-toi/7': trang([brot]),
            'DELETE /api/v1/bo-cua-toi/7': () => ({ json: null }),
            'GET /api/v1/bo-cua-toi': () => ({ json: { data: [], meta: { limit: 50, can_create: true, own_cards: 0 } } }),
        });
        renderApp('/bo-the/7');
        fireEvent.click(await screen.findByRole('button', { name: 'Thêm lựa chọn' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Xoá bộ' }));
        expect(screen.getByText(/Xoá bộ “Bánh mì”\?/)).toBeTruthy();
        // Việc không lấy lại được: tiêu điểm nằm ở Huỷ
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Huỷ' }));
        fireEvent.click(screen.getByRole('button', { name: 'Xoá' }));
        await waitFor(() => expect(where()).toBe('/bo-the'));
        expect(xoaTai).toHaveBeenCalledWith('bo-7');
    });

    it('xoá bộ mà máy chủ lỗi: báo trong phiếu, còn ở trang bộ', async () => {
        giaNoiDung({ 'GET /api/v1/bo-cua-toi/7': trang([brot]), 'DELETE /api/v1/bo-cua-toi/7': () => ({ status: 500, json: { message: '' } }) });
        renderApp('/bo-the/7');
        fireEvent.click(await screen.findByRole('button', { name: 'Thêm lựa chọn' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Xoá bộ' }));
        fireEvent.click(screen.getByRole('button', { name: 'Xoá' }));
        expect(await within(screen.getByRole('dialog', { name: 'Xoá bộ' })).findByRole('alert')).toBeTruthy();
        expect(where()).toBe('/bo-the/7');
    });

    it('đổi tên trong phiếu: lỗi 422 hiện dưới ô tên; được thì phiếu đóng và trang có tên mới', async () => {
        let ten = 'Bánh mì';
        let lan = 0;
        const goi = giaNoiDung({
            'GET /api/v1/bo-cua-toi/7': (b, u) => trang([brot], { deck: { ...deck(1), name: ten } })(b, u),
            'PUT /api/v1/bo-cua-toi/7': (b) => {
                if (++lan === 1) return { status: 422, json: { message: 'sai', errors: { name: ['Tên bộ đã quá dài.'] } } };
                ten = (b as { name: string }).name;
                return { json: { data: { ...deck(1), name: ten } } };
            },
        });
        renderApp('/bo-the/7');
        fireEvent.click(await screen.findByRole('button', { name: 'Thêm lựa chọn' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Đổi tên' }));
        const o = screen.getByLabelText('Tên bộ') as HTMLInputElement;
        expect(o.value).toBe('Bánh mì');
        expect((screen.getByLabelText('Mô tả (không bắt buộc)') as HTMLInputElement).value).toBe('Từ ở tiệm');
        fireEvent.change(o, { target: { value: 'Ở tiệm bánh' } });
        fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
        expect(await screen.findByText('Tên bộ đã quá dài.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Ở tiệm bánh' })).toBeTruthy();
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(goi.filter((g) => g.method === 'PUT').at(-1)?.body).toEqual({ name: 'Ở tiệm bánh', description: 'Từ ở tiệm' });
    });

    it('nhiều trang thẻ: có hàng sang trang', async () => {
        giaNoiDung({ 'GET /api/v1/bo-cua-toi/7': () => ({ json: { data: { deck: deck(45), progress: { due: 0, new: 0, levels: [0, 45, 0, 0, 0, 0] }, cards: [brot] }, meta: { page: 2, per_page: 20, total: 45, pages: 3 } } }) });
        renderApp('/bo-the/7?trang=2');
        const nav = await screen.findByRole('navigation', { name: 'Phân trang' });
        expect(within(nav).getByRole('link', { name: 'Trang trước' }).getAttribute('href')).toBe('/bo-the/7');
        expect(within(nav).getByRole('link', { name: 'Trang sau' }).getAttribute('href')).toBe('/bo-the/7?trang=3');
    });

    it('máy chủ lỗi 500 khi bỏ thẻ: báo lỗi, giữ nguyên danh sách', async () => {
        giaNoiDung({
            'GET /api/v1/bo-cua-toi/7': trang([brot]),
            'DELETE /api/v1/bo-cua-toi/7/the/2': () => ({ status: 500, json: { message: '' } }),
        });
        renderApp('/bo-the/7');
        fireEvent.click(await screen.findByRole('button', { name: 'Bỏ “das Brot” khỏi bộ' }));
        expect(await screen.findByRole('alert')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'das Brot' })).toBeTruthy();
    });

    it('bộ không có: trang không tìm thấy', async () => {
        giaNoiDung({ 'GET /api/v1/bo-cua-toi/7': () => ({ status: 404, json: { code: 'khong_thay', message: 'Không tìm thấy.' } }) });
        renderApp('/bo-the/7');
        expect(await screen.findByRole('link', { name: 'Bộ thẻ của tôi' })).toBeTruthy();
    });
});
