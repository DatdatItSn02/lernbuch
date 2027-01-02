import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { TrangThaiAi } from '../../lib/ai';
import { toiMau, type LanGoi, type Tuyen } from '../../../test/fakeApi';
import { giaNoiDung, tuyenThe } from '../../../test/noiDungGia';
import { renderAppCoTaiKhoan } from '../../../test/render';

// Cổng vào AI khi bấm "Giải thích từ này" ở thẻ từ (mục tự kiểm 6): khai ngày sinh, chưa đủ tuổi, xin đồng ý, rồi mới dùng được. Từ 26/12
// các bước nằm trong một phiếu; qua cổng thì phiếu đóng và AI viết luôn.

const SAN_SANG: TrangThaiAi = { state: 'ready', consent_version: '2026-11', limit: 50, used: 3, reset_at: 1764262800 };
const CAN_DONG_Y: TrangThaiAi = { state: 'need_consent', min_age: 18, consent_version: '2026-11' };

const GIAI_THICH = { id: 9, meaning: 'Bánh mì nhỏ, ổ tròn.', usage: '', examples: [], common_mistakes: [], reviewed: false };
const DUONG = '/api/v1/ai/giai-thich-tu';

function moThe(ai: TrangThaiAi, doi: Record<string, Tuyen> = {}, toi: object = {}): LanGoi[] {
    const goi = giaNoiDung({
        ...tuyenThe(1),
        'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai, ...toi }) } }),
        [`POST ${DUONG}`]: () => ({ json: { data: GIAI_THICH, meta: { cached: false, limit: 50, used: 4, remaining: 46, reset_at: 1764262800 } } }),
        ...doi,
    });
    renderAppCoTaiKhoan('/tu/1');
    return goi;
}

async function moCong(ai: TrangThaiAi, doi: Record<string, Tuyen> = {}, toi: object = {}): Promise<LanGoi[]> {
    const goi = moThe(ai, doi, toi);
    fireEvent.click(await screen.findByRole('button', { name: /^AI phân tích từ này/ }));
    expect(screen.getByRole('dialog', { name: 'AI phân tích từ này' })).toBeTruthy();
    return goi;
}
const phieu = () => screen.getByRole('dialog');

const chon = (nhan: string, giaTri: string) => fireEvent.change(screen.getByLabelText(nhan), { target: { value: giaTri } });

describe('Cổng AI', () => {
    it.each([
        ['AI chưa mở cho tài khoản (hidden)', { state: 'hidden' } as TrangThaiAi],
        ['chưa đủ tuổi từ trước', { state: 'underage', min_age: 18 } as TrangThaiAi],
    ])('%s: thẻ từ không mời dùng AI', async (_ten, ai) => {
        const goi = moThe(ai);
        await screen.findByRole('heading', { level: 1 });
        await waitFor(() => expect(goi.map((g) => g.url)).toContain('/api/v1/toi'));
        await act(async () => {});
        expect(screen.getAllByRole('tab').map((tb) => tb.textContent)).toEqual(['Nghĩa và ví dụ', 'Ngữ pháp', 'Ghi chú']);
        expect(screen.queryByRole('button', { name: /^AI phân tích từ này/ })).toBeNull();
    });

    it('khai ngày sinh: chọn thiếu hay ngày không có thật thì báo ngay, không gọi API', async () => {
        const goi = await moCong({ state: 'need_birth_date', min_age: 18 });
        expect(screen.getByRole('heading', { name: 'Ngày sinh của bạn' })).toBeTruthy();
        expect(screen.getByText(/AI chỉ dành cho người từ 18 tuổi/)).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }));
        expect(screen.getByRole('alert').textContent).toBe('Chọn đủ ngày, tháng, năm.');

        chon('Ngày', '31');
        chon('Tháng', '2');
        chon('Năm', '2000');
        fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }));
        expect(screen.getByRole('alert').textContent).toBe('Ngày này không tồn tại.');
        expect(goi.some((g) => g.url === '/api/v1/toi/ngay-sinh')).toBe(false);
    });

    it('khai xong thì sang bước đồng ý, tiêu điểm ở tiêu đề mới; đồng ý thì gửi đúng phiên bản, phiếu đóng và AI viết luôn', async () => {
        const goi = await moCong(
            { state: 'need_birth_date', min_age: 18 },
            {
                'PUT /api/v1/toi/ngay-sinh': () => ({ json: { data: toiMau({ ai: CAN_DONG_Y }) } }),
                'PUT /api/v1/toi/dong-y-ai': () => ({ json: { data: toiMau({ ai: SAN_SANG }) } }),
            },
        );
        chon('Ngày', '5');
        chon('Tháng', '3');
        chon('Năm', '2000');
        fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }));

        const tieuDe = await screen.findByRole('heading', { name: 'Trước khi dùng AI' });
        expect(goi.find((g) => g.url === '/api/v1/toi/ngay-sinh')?.body).toEqual({ birth_date: '2000-03-05' });
        await waitFor(() => expect(document.activeElement).toBe(tieuDe));

        for (const y of ['Google (dịch vụ Gemini)', 'gói miễn phí của Google', 'không gửi tên, email', 'Microsoft (Azure Speech)', 'AI có thể trả lời sai', 'rút lại đồng ý']) {
            expect(screen.getByText(new RegExp(y.replace(/[()]/g, '\\$&')))).toBeTruthy();
        }
        expect(within(phieu()).getAllByRole('listitem')).toHaveLength(6);
        expect(goi.some((g) => g.url === DUONG)).toBe(false);

        fireEvent.click(screen.getByRole('button', { name: 'Tôi đồng ý' }));
        expect(await within(screen.getByRole('tabpanel')).findByText('Bánh mì nhỏ, ổ tròn.')).toBeTruthy();
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(goi.find((g) => g.url === '/api/v1/toi/dong-y-ai')?.body).toEqual({ granted: true, version: '2026-11' });
        expect(goi.filter((g) => g.url === DUONG).map((g) => g.body)).toEqual([{ card_id: 1 }]);
    });

    it('khai xong mà chưa đủ tuổi: phiếu nói rõ, không hỏi AI; đóng phiếu thì thẻ không còn mời dùng AI', async () => {
        const goi = await moCong({ state: 'need_birth_date', min_age: 18 }, { 'PUT /api/v1/toi/ngay-sinh': () => ({ json: { data: toiMau({ ai: { state: 'underage', min_age: 18 } }) } }) });
        chon('Ngày', '1');
        chon('Tháng', '1');
        chon('Năm', '2015');
        fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }));

        expect(await within(phieu()).findByText('AI chỉ dành cho người từ 18 tuổi. Các phần học khác bạn vẫn dùng bình thường.')).toBeTruthy();
        fireEvent.click(within(phieu()).getByRole('button', { name: 'Đóng' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        expect(screen.queryByRole('button', { name: /^AI phân tích từ này/ })).toBeNull();
        expect(goi.some((g) => g.url === DUONG)).toBe(false);
    });

    it('lỗi của máy chủ khi khai ngày sinh hiện dưới các ô', async () => {
        await moCong(
            { state: 'need_birth_date', min_age: 18 },
            { 'PUT /api/v1/toi/ngay-sinh': () => ({ status: 422, json: { message: 'x', errors: { birth_date: ['Ngày sinh không được ở tương lai.'] } } }) },
        );
        chon('Ngày', '1');
        chon('Tháng', '1');
        chon('Năm', '2001');
        fireEvent.click(screen.getByRole('button', { name: 'Tiếp tục' }));

        expect((await screen.findByRole('alert')).textContent).toBe('Ngày sinh không được ở tương lai.');
        expect((screen.getByRole('button', { name: 'Tiếp tục' }) as HTMLButtonElement).disabled).toBe(false);
    });

    it('G5 việc lẻ 0: bậc trả tiền hiện câu của bậc trả tiền và gửi đúng phiên bản máy chủ đưa; thiếu tier là bậc miễn phí', async () => {
        const goi = await moCong(
            { state: 'need_consent', min_age: 18, consent_version: '2026-12-paid', tier: 'paid' },
            { 'PUT /api/v1/toi/dong-y-ai': () => ({ json: { data: toiMau({ ai: { ...SAN_SANG, consent_version: '2026-12-paid', tier: 'paid' } }) } }) },
        );
        expect(screen.getByText(/gói trả phí của Google/)).toBeTruthy();
        expect(screen.queryByText(/gói miễn phí của Google/)).toBeNull();
        expect(screen.getByText(/link video và lời thoại/)).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: 'Tôi đồng ý' }));
        expect(await screen.findByText('Bánh mì nhỏ, ổ tròn.')).toBeTruthy();
        expect(goi.find((g) => g.url === '/api/v1/toi/dong-y-ai')?.body).toEqual({ granted: true, version: '2026-12-paid' });
    });

    it('G5 việc lẻ 0: need_consent không có tier thì hiện câu bậc miễn phí', async () => {
        await moCong(CAN_DONG_Y);
        expect(await screen.findByText(/gói miễn phí của Google/)).toBeTruthy();
        expect(screen.queryByText(/gói trả phí của Google/)).toBeNull();
    });

    it('đóng phiếu giữa chừng: không hỏi AI, dòng mời còn đó và nhận lại tiêu điểm', async () => {
        const goi = await moCong(CAN_DONG_Y);
        fireEvent.keyDown(document, { key: 'Escape' });
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(screen.getByRole('button', { name: /^AI phân tích từ này/ })));
        expect(goi.some((g) => g.url === DUONG)).toBe(false);
    });

    it('khách đủ tính năng (shared): bước đồng ý có thêm lời dặn tài khoản dùng chung; tài khoản thật thì không', async () => {
        await moCong(CAN_DONG_Y, {}, { shared: true });
        expect(await screen.findByText(/tài khoản dùng chung, nên người xem thử khác cũng thấy bài viết và đoạn trò chuyện bạn gửi/)).toBeTruthy();
        cleanup();

        await moCong(CAN_DONG_Y);
        expect(screen.getByRole('heading', { name: 'Trước khi dùng AI' })).toBeTruthy();
        expect(screen.queryByText(/tài khoản dùng chung/)).toBeNull();
    });
});
