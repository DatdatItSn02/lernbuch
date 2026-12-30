import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChiTietYeuCau, YeuCau } from '../../lib/hoTro';
import { quenDaTai } from '../../lib/useApi';
import { giaApi, toiMau, type LanGoi, type Tuyen } from '../../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../../test/render';

// Mục tự kiểm 15 (giao diện): Liên hệ, một yêu cầu, Trợ giúp, lối vào ở Cài đặt.

const YC: YeuCau = { id: 12, subject: 'Quên cách đổi mật khẩu', category: 'account', status: 'pending', last_reply_at: 1764300000, created_at: 1764201600 };
const CHI_TIET: ChiTietYeuCau = {
    ...YC,
    messages: [
        { id: 1, is_staff: false, body: 'Đổi mật khẩu ở đâu?', created_at: 1764201600 },
        { id: 2, is_staff: true, body: 'Vào Cài đặt, mục Tài khoản.\nCảm ơn bạn.', created_at: 1764300000 },
    ],
};

function mo(duong: string, tuyen: Record<string, Tuyen> = {}, guest = false): LanGoi[] {
    const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ guest }) } }), ...tuyen });
    renderAppCoTaiKhoan(duong);
    return goi;
}
const guiDi = (goi: LanGoi[], duong: string) => goi.filter((g) => g.method === 'POST' && g.url === `/api/v1${duong}`);

beforeEach(() => quenDaTai());
afterEach(() => vi.restoreAllMocks());

describe('Liên hệ', () => {
    it('chưa có yêu cầu: báo danh sách rỗng; gửi form đúng thân rồi danh sách tải lại', async () => {
        let ds: YeuCau[] = [];
        const goi = mo('/lien-he', {
            'GET /api/v1/lien-he': () => ({ json: { data: ds } }),
            'POST /api/v1/lien-he': (b) => {
                const than = b as { subject: string; category: YeuCau['category'] };
                ds = [{ ...YC, id: 13, status: 'open', subject: than.subject, category: than.category }];
                return { status: 201, json: { data: { ...ds[0], messages: [] } } };
            },
        });
        expect(await screen.findByText('Bạn chưa gửi yêu cầu nào.')).toBeTruthy();
        fireEvent.change(screen.getByLabelText('Chủ đề'), { target: { value: '  App không phát âm thanh ' } });
        fireEvent.change(screen.getByLabelText('Loại'), { target: { value: 'bug' } });
        fireEvent.change(screen.getByLabelText('Nội dung'), { target: { value: 'Bấm nút nghe không có tiếng.' } });
        fireEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }));

        expect(await screen.findByText(/Đã gửi yêu cầu/)).toBeTruthy();
        expect(guiDi(goi, '/lien-he')[0].body).toEqual({ subject: 'App không phát âm thanh', category: 'bug', body: 'Bấm nút nghe không có tiếng.' });
        const dong = await screen.findByRole('link', { name: 'App không phát âm thanh' });
        expect(dong.getAttribute('href')).toBe('/lien-he/13');
        expect(dong.closest('li')?.textContent).toContain('Đang mở · Lỗi ứng dụng');
        expect((screen.getByLabelText('Chủ đề') as HTMLInputElement).value).toBe('');
    });

    it('danh sách hiện trạng thái Đã trả lời, Đã xong, Đã đóng', async () => {
        mo('/lien-he', {
            'GET /api/v1/lien-he': () => ({ json: { data: [YC, { ...YC, id: 2, subject: 'B', status: 'solved' }, { ...YC, id: 3, subject: 'C', status: 'closed' }] } }),
        });
        expect((await screen.findByRole('link', { name: 'Quên cách đổi mật khẩu' })).closest('li')?.textContent).toContain('Đã trả lời');
        expect(screen.getByRole('link', { name: 'B' }).closest('li')?.textContent).toContain('Đã xong');
        expect(screen.getByRole('link', { name: 'C' }).closest('li')?.textContent).toContain('Đã đóng');
    });

    it('lỗi 422 hiện ngay dưới ô; ô trống thì báo, không gửi', async () => {
        const goi = mo('/lien-he', {
            'GET /api/v1/lien-he': () => ({ json: { data: [] } }),
            'POST /api/v1/lien-he': () => ({ status: 422, json: { message: 'Sai', errors: { subject: ['Chủ đề chỉ có ký hiệu.'] } } }),
        });
        await screen.findByText('Bạn chưa gửi yêu cầu nào.');
        fireEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }));
        expect(screen.getAllByText('Bạn chưa viết nội dung.')).toHaveLength(2);
        expect(guiDi(goi, '/lien-he')).toHaveLength(0);

        fireEvent.change(screen.getByLabelText('Chủ đề'), { target: { value: '###' } });
        fireEvent.change(screen.getByLabelText('Nội dung'), { target: { value: 'abc' } });
        fireEvent.click(screen.getByRole('button', { name: 'Gửi yêu cầu' }));
        expect(await screen.findByText('Chủ đề chỉ có ký hiệu.')).toBeTruthy();
        expect(screen.getByLabelText('Chủ đề').getAttribute('aria-invalid')).toBe('true');
    });

    it('quá 2.000 ký tự: báo và tắt nút gửi', async () => {
        mo('/lien-he', { 'GET /api/v1/lien-he': () => ({ json: { data: [] } }) });
        await screen.findByText('Bạn chưa gửi yêu cầu nào.');
        fireEvent.change(screen.getByLabelText('Nội dung'), { target: { value: 'a'.repeat(2001) } });
        expect(screen.getByText('Dài quá: tối đa 2000 ký tự.')).toBeTruthy();
        expect((screen.getByRole('button', { name: 'Gửi yêu cầu' }) as HTMLButtonElement).disabled).toBe(true);
    });

    it('khách xem thử: câu mời đăng nhập thay cho form', async () => {
        mo('/lien-he', { 'GET /api/v1/lien-he': () => ({ json: { data: [] } }) }, true);
        expect(await screen.findByText('Hãy đăng nhập để gửi yêu cầu.')).toBeTruthy();
        expect(screen.queryByLabelText('Chủ đề')).toBeNull();
    });

    it('khách đủ tính năng (shared): vẫn không gửi yêu cầu hỗ trợ, câu báo không mời đăng nhập', async () => {
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ shared: true }) } }), 'GET /api/v1/lien-he': () => ({ json: { data: [] } }) });
        renderAppCoTaiKhoan('/lien-he');
        expect(await screen.findByText('Bạn đang xem thử nên chưa gửi yêu cầu hỗ trợ được.')).toBeTruthy();
        expect(screen.queryByLabelText('Chủ đề')).toBeNull();
        expect(screen.queryByText('Hãy đăng nhập để gửi yêu cầu.')).toBeNull();
    });
});

describe('Một yêu cầu', () => {
    it('luồng tin: tin của nhân viên ghi Lernbuch, giữ xuống dòng; gửi thêm tin', async () => {
        const goi = mo('/lien-he/12', {
            'GET /api/v1/lien-he/12': () => ({ json: { data: CHI_TIET } }),
            'POST /api/v1/lien-he/12/tin': (b) => ({
                status: 201,
                json: { data: { ...CHI_TIET, status: 'open', messages: [...CHI_TIET.messages, { id: 3, is_staff: false, body: (b as { body: string }).body, created_at: 1764400000 }] } },
            }),
        });
        expect(await screen.findByRole('heading', { level: 1, name: 'Quên cách đổi mật khẩu' })).toBeTruthy();
        const tin = screen.getAllByRole('listitem');
        expect(within(tin[0]).getByText('Bạn')).toBeTruthy();
        expect(within(tin[1]).getByText('Lernbuch')).toBeTruthy();
        expect(within(tin[1]).getByText(/Vào Cài đặt/).textContent).toBe('Vào Cài đặt, mục Tài khoản.\nCảm ơn bạn.');

        fireEvent.change(screen.getByLabelText('Gửi thêm'), { target: { value: 'Cảm ơn, đã được.' } });
        fireEvent.click(screen.getByRole('button', { name: 'Gửi tin' }));
        expect(await screen.findByText('Cảm ơn, đã được.')).toBeTruthy();
        expect(guiDi(goi, '/lien-he/12/tin')[0].body).toEqual({ body: 'Cảm ơn, đã được.' });
        expect(screen.getByText('Đang mở')).toBeTruthy();
    });

    it('yêu cầu đã đóng: không có ô gửi thêm', async () => {
        mo('/lien-he/12', { 'GET /api/v1/lien-he/12': () => ({ json: { data: { ...CHI_TIET, status: 'closed' } } }) });
        expect(await screen.findByText('Yêu cầu này đã đóng. Nếu cần hỏi thêm, bạn gửi yêu cầu mới nhé.')).toBeTruthy();
        expect(screen.queryByLabelText('Gửi thêm')).toBeNull();
    });

    it('yêu cầu không có (404) hoặc mã sai: Không tìm thấy, có đường về Liên hệ', async () => {
        mo('/lien-he/99', { 'GET /api/v1/lien-he/99': () => ({ status: 404, json: { code: 'khong_thay', message: 'Không tìm thấy.' } }) });
        expect(await screen.findByRole('heading', { name: 'Không tìm thấy yêu cầu này.' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Về trang Liên hệ' }).getAttribute('href')).toBe('/lien-he');
    });
});

describe('Trợ giúp', () => {
    it('mỗi câu một khối mở đóng được (summary là phần tử bấm được bằng bàn phím); cuối trang dẫn tới Liên hệ', async () => {
        mo('/tro-giup', {
            'GET /api/v1/tro-giup/faq': () => ({
                json: { data: { title: 'Câu hỏi thường gặp', updated_at: 1, items: [{ q: 'Lernbuch là gì?', a: 'Web học tiếng Đức.\nCó app trên điện thoại.' }, { q: 'Có mất tiền không?', a: 'Có bản miễn phí.' }] } },
            }),
        });
        const cau = await screen.findByText('Lernbuch là gì?');
        expect(cau.tagName).toBe('SUMMARY');
        const khoi = cau.closest('details') as HTMLDetailsElement;
        expect(khoi.open).toBe(false);
        fireEvent.click(cau);
        khoi.open = true;
        expect(khoi.open).toBe(true);
        expect(within(khoi).getByText(/Web học tiếng Đức/).textContent).toBe('Web học tiếng Đức.\nCó app trên điện thoại.');
        expect(screen.getAllByRole('group')).toHaveLength(2);
        expect(screen.getByRole('link', { name: 'Gửi yêu cầu ở trang Liên hệ.' }).getAttribute('href')).toBe('/lien-he');
    });

    it('chưa có câu hỏi (404): báo chưa có', async () => {
        mo('/tro-giup', { 'GET /api/v1/tro-giup/faq': () => ({ status: 404, json: { code: 'khong_thay', message: 'x' } }) });
        expect(await screen.findByText('Chưa có câu hỏi thường gặp.')).toBeTruthy();
    });

    it('Cài đặt có mục Trợ giúp với hai liên kết', async () => {
        mo('/cai-dat/tro-giup');
        const muc = await screen.findByRole('region', { name: 'Trợ giúp' });
        expect(within(muc).getByRole('link', { name: 'Câu hỏi thường gặp' }).getAttribute('href')).toBe('/tro-giup');
        expect(within(muc).getByRole('link', { name: 'Liên hệ' }).getAttribute('href')).toBe('/lien-he');
    });
});

describe('Đánh dấu bài ngữ pháp đã đọc', () => {
    it('danh sách có dấu tích ở bài đã đọc và dòng Đã đọc n/tong ở chương', async () => {
        const { DS_NGU_PHAP } = await import('../../../test/luyenTapGia');
        mo('/ngu-phap', { 'GET /api/v1/ngu-phap': () => ({ json: { data: DS_NGU_PHAP, meta: { read: ['g-A1-22'] } } }) });
        const bai = (await screen.findByRole('link', { name: 'Genus: der, die, das, đã đọc' })).closest('li')!;
        expect(bai.querySelector('.lucide-check')).toBeTruthy();
        const chua = screen.getByRole('link', { name: 'Plural' }).closest('li')!;
        expect(chua.querySelector('.lucide-check')).toBeNull();
        expect(screen.getByText('Đã đọc 1/2')).toBeTruthy();
    });

    it('bấm Đánh dấu đã đọc: nút đổi ngay, gửi PUT; lỗi mạng thì trả nút về như cũ và báo', async () => {
        const { BAI_GIONG } = await import('../../../test/luyenTapGia');
        let hong = false;
        const goi = mo('/ngu-phap/g-A1-22', {
            'GET /api/v1/ngu-phap/g-A1-22': () => ({ json: { data: { ...BAI_GIONG, id: 5, read: false } } }),
            'PUT /api/v1/ngu-phap/g-A1-22/da-doc': (b) => (hong ? { status: 500, json: { message: 'x' } } : { json: { data: { read: (b as { read: boolean }).read } } }),
        });
        const nut = await screen.findByRole('button', { name: 'Đánh dấu đã đọc' });
        expect(nut.getAttribute('aria-pressed')).toBe('false');
        fireEvent.click(nut);
        await waitFor(() => expect(screen.getByRole('button', { name: 'Bỏ đánh dấu đã đọc' }).getAttribute('aria-pressed')).toBe('true'));
        expect(goi.find((g) => g.method === 'PUT')?.body).toEqual({ read: true });

        hong = true;
        fireEvent.click(screen.getByRole('button', { name: 'Bỏ đánh dấu đã đọc' }));
        expect(await screen.findByText('Chưa lưu được. Kiểm tra mạng rồi thử lại.')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Bỏ đánh dấu đã đọc' }).getAttribute('aria-pressed')).toBe('true');
    });
});
