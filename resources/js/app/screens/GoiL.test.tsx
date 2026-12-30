// Giao diện L, đợt 5e: Gói của tôi (bảng so sánh xếp lại, gói bán thành ô, đơn thành dòng).
import 'fake-indexeddb/auto';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { BangGoi } from '../lib/goi';
import { giaApi } from '../../test/fakeApi';
import { bangGoi, GOI_BETA, GOI_PREMIUM, toiFree } from '../../test/goiGia';
import { renderAppCoTaiKhoan } from '../../test/render';

const BAN = [
    { code: 'premium_1m', name: 'Premium 1 tháng', price: 99000, compare_at_price: 129000, period_unit: 'month', period_count: 1, trial_days: 0 },
    { code: 'premium_12m', name: 'Premium 12 tháng', price: 990000, compare_at_price: null, period_unit: 'year', period_count: 1, trial_days: 0 },
];
const DON = { id: '01JF0000000000000000000ABC', code: 'LB2612090042', status: 'paid', total: 89100, created_at: 1796785200, paid_at: 1796785800, plan_name: 'Premium 1 tháng' };

function mo(bang: BangGoi, them = {}) {
    const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiFree() } }), 'GET /api/v1/goi': () => ({ json: { data: bang } }), ...them });
    renderAppCoTaiKhoan('/goi');
    return goi;
}

const ketQua = (a: HTMLElement) => a.querySelector('[data-ket-qua]');

describe('Gói của tôi ở giao diện L', () => {
    beforeEach(() => {
        document.documentElement.dataset.skin = 'l';
    });
    afterEach(() => {
        delete document.documentElement.dataset.skin;
    });

    it('bảng so sánh: 13 hàng, đầu bảng ba cột, hàng có rowheader và hai cell; không còn thẻ table', async () => {
        mo(bangGoi());
        const bang = await screen.findByRole('table', { name: 'Free và Premium' });
        const hang = within(bang).getAllByRole('row');
        expect(hang).toHaveLength(13);
        expect(within(hang[0]).getAllByRole('columnheader').map((o) => o.textContent)).toEqual(['Quyền lợi', 'Free', 'Premium']);
        const cheDo = hang.find((r) => within(r).queryByRole('rowheader')?.textContent === 'Chế độ học')!;
        expect(within(cheDo).getAllByRole('cell').map((o) => o.textContent)).toEqual(['4 chế độ', '7 chế độ']);
        expect(document.querySelector('table')).toBeNull();
    });

    it('không có Premium công khai: mỗi hàng một cell, đầu bảng hai cột', async () => {
        mo(bangGoi({ compare: { free: { name: 'Free', entitlements: bangGoi().compare.free.entitlements }, premium: null } }));
        const hang = within(await screen.findByRole('table', { name: 'Free và Premium' })).getAllByRole('row');
        expect(within(hang[0]).getAllByRole('columnheader')).toHaveLength(2);
        for (const r of hang.slice(1)) expect(within(r).getAllByRole('cell')).toHaveLength(1);
    });

    it('hai kỳ: kỳ dài chọn sẵn, có "Tiết kiệm 17%" và giá mỗi tháng; giá cũ có chữ cho trình đọc màn hình; Mua gọi POST kỳ đang chọn', async () => {
        const goi = mo(bangGoi({ offers: BAN, can_buy: true, pending_order: null }), {
            'POST /api/v1/don': () => ({
                status: 201,
                json: { data: { id: '01JF0000000000000000000ABC' } },
            }),
            'GET /api/v1/don/01JF0000000000000000000ABC': () => ({
                status: 404,
                json: { code: 'khong_thay', message: '' },
            }),
        });
        const ky = await screen.findByRole('radiogroup', { name: 'Chọn kỳ hạn' }).catch(() => screen.findByRole('group', { name: 'Chọn kỳ hạn' }));
        const radio = within(ky).getAllByRole('radio') as HTMLInputElement[];
        expect(radio.map((r) => r.checked)).toEqual([false, true]);
        const o1 = document.querySelector('[data-ky="premium_1m"]') as HTMLElement;
        expect((o1.querySelector('s') as HTMLElement).textContent).toBe('Giá cũ 129.000 đ');
        expect(o1.querySelector('[data-tiet-kiem]')).toBeNull();
        const o12 = document.querySelector('[data-ky="premium_12m"]') as HTMLElement;
        expect(o12.querySelector('[data-tiet-kiem]')?.textContent).toBe('Tiết kiệm 17%');
        expect(o12.textContent).toContain('83.000 đ mỗi tháng');

        const thanh = document.querySelector('[data-thanh-mua]') as HTMLElement;
        expect(thanh.textContent).toContain('Premium 12 tháng');
        expect(within(thanh).getAllByRole('button')).toHaveLength(1);
        fireEvent.click(radio[0]);
        expect(thanh.textContent).toContain('99.000 đ');
        fireEvent.click(within(thanh).getByRole('button', { name: 'Mua Premium 1 tháng' }));
        await waitFor(() => expect(screen.getByTestId('duong-dan').textContent).toBe('/don/01JF0000000000000000000ABC'));
        expect(goi.find((g) => g.method === 'POST')?.body).toEqual({
            plan: 'premium_1m',
        });
    });

    it('ba kỳ: kỳ giữa chọn sẵn, tiết kiệm 16% và 24%; một kỳ: không có ô chọn; dưới 5% thì không có nhãn tiết kiệm', async () => {
        const g = (code: string, price: number, n: number) => ({
            code,
            name: `Premium ${n} tháng`,
            price,
            compare_at_price: null,
            period_unit: 'month',
            period_count: n,
            trial_days: 0,
        });
        mo(
            bangGoi({
                offers: [g('p1', 99000, 1), g('p6', 499000, 6), g('p12', 899000, 12)],
                can_buy: true,
            }),
        );
        await screen.findByRole('button', { name: 'Mua Premium 6 tháng' });
        expect([...document.querySelectorAll('[data-tiet-kiem]')].map((x) => x.textContent)).toEqual(['Tiết kiệm 16%', 'Tiết kiệm 24%']);
        expect(document.querySelector('[data-ky="p12"]')?.textContent).toContain('75.000 đ mỗi tháng');
        cleanup();

        mo(bangGoi({ offers: [g('p1', 99000, 1)], can_buy: true }));
        await screen.findByRole('button', { name: 'Mua Premium 1 tháng' });
        expect(screen.queryAllByRole('radio')).toHaveLength(0);
        cleanup();

        mo(
            bangGoi({
                offers: [g('p1', 99000, 1), g('p2', 196000, 2)],
                can_buy: true,
            }),
        );
        await screen.findByRole('button', { name: 'Mua Premium 2 tháng' });
        expect(document.querySelector('[data-tiet-kiem]')).toBeNull();
    });

    it('lỗi: Mua bị 409 thì hiện câu của máy chủ và nút bật lại', async () => {
        mo(bangGoi({ offers: BAN, can_buy: true, pending_order: null }), {
            'POST /api/v1/don': () => ({
                status: 409,
                json: {
                    code: 'da_tron_doi',
                    message: 'Bạn đã có gói trọn đời.',
                },
            }),
        });
        const nut = await screen.findByRole('button', {
            name: 'Mua Premium 12 tháng',
        });
        fireEvent.click(nut);
        expect((await screen.findByRole('alert')).textContent).toBe('Bạn đã có gói trọn đời.');
        expect(nut.hasAttribute('disabled')).toBe(false);
    });

    it('mã giảm giá gập sau "Có mã giảm giá?"; lỗi: mã sai báo câu của máy chủ; mã đúng gửi kèm', async () => {
        let lan = 0;
        const goi = mo(bangGoi({ offers: BAN, can_buy: true }), {
            'POST /api/v1/don': () =>
                lan++ === 0
                    ? {
                          status: 422,
                          json: {
                              code: 'ma_sai',
                              message: 'Mã giảm giá không đúng.',
                          },
                      }
                    : {
                          status: 201,
                          json: { data: { id: '01JF0000000000000000000ABC' } },
                      },
            'GET /api/v1/don/01JF0000000000000000000ABC': () => ({
                status: 404,
                json: { code: 'khong_thay', message: '' },
            }),
        });
        const mo1 = await screen.findByRole('button', {
            name: 'Có mã giảm giá?',
        });
        expect(mo1.getAttribute('aria-expanded')).toBe('false');
        expect(screen.queryByLabelText('Mã giảm giá (nếu có)')).toBeNull();
        fireEvent.click(mo1);
        expect(mo1.getAttribute('aria-expanded')).toBe('true');
        fireEvent.change(screen.getByLabelText('Mã giảm giá (nếu có)'), {
            target: { value: 'sai' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Mua Premium 12 tháng' }));
        expect((await screen.findByRole('alert')).textContent).toBe('Mã giảm giá không đúng.');
        fireEvent.change(screen.getByLabelText('Mã giảm giá (nếu có)'), {
            target: { value: 'thu10' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Mua Premium 12 tháng' }));
        await waitFor(() => expect(goi.filter((g) => g.method === 'POST')).toHaveLength(2));
        expect(goi.filter((g) => g.method === 'POST')[1].body).toEqual({
            plan: 'premium_12m',
            coupon: 'thu10',
        });
    });

    it('không được mua: không có nút Mua, còn câu "sắp có"', async () => {
        mo(bangGoi({ offers: BAN, can_buy: false, pending_order: null }));
        expect(await screen.findByText('Sắp có thể mua gói ngay trong app.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /^Mua/ })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Có mã giảm giá?' })).toBeNull();
    });

    it('đầu trang Free: nhãn, h1 theo cấp cao nhất, năm điều, ô tin cậy có số ngày hoàn; bảng so sánh gập', async () => {
        mo(bangGoi({ offers: BAN, can_buy: true, refund_days: 7 }));
        expect(
            await screen.findByRole('heading', {
                level: 1,
                name: 'Đi hết lộ trình, đến B2',
            }),
        ).toBeTruthy();
        expect(screen.getByText('Bạn đang dùng gói Free')).toBeTruthy();
        const dieu = [...document.querySelectorAll('[data-nam-dieu] li b')].map((x) => x.textContent);
        expect(dieu).toEqual([
            'Mọi chương từ A1 đến B2',
            'Đủ 7 chế độ học',
            'Tải về máy, học khi mất mạng',
            'Bộ thẻ, bài nghe riêng, đề luyện không giới hạn',
            'Hỏi AI 50 lượt mỗi ngày',
        ]);
        expect(document.querySelector('[data-nam-dieu]')?.textContent).toContain('Free: 5 lượt');
        expect(screen.getByText(/Hoàn tiền trong 7 ngày theo/)).toBeTruthy();
        expect(screen.getByText('Xem bảng so sánh đầy đủ').closest('details')?.querySelector('[role="table"]')).toBeTruthy();
    });

    it('lỗi: API chưa trả refund_days thì ô tin cậy không có câu hoàn tiền', async () => {
        mo(bangGoi({ offers: BAN, can_buy: true }));
        await screen.findByText('Thanh toán bằng chuyển khoản, quét mã QR.');
        expect(screen.queryByText(/Hoàn tiền trong/)).toBeNull();
    });

    it('đang Premium: h1 "Bạn đang dùng Premium", hạn dùng và số ngày còn lại; đang beta: nhãn beta; khách: câu xem thử', async () => {
        mo(
            bangGoi({
                plan: {
                    ...GOI_PREMIUM,
                    ends_at: Math.floor(Date.now() / 1000) + 10 * 86400 + 60,
                },
                offers: BAN,
            }),
        );
        expect(
            await screen.findByRole('heading', {
                level: 1,
                name: 'Bạn đang dùng Premium',
            }),
        ).toBeTruthy();
        expect(screen.getByText('Còn 11 ngày')).toBeTruthy();
        expect(screen.getByText(/^Premium đến /)).toBeTruthy();
        cleanup();

        mo(bangGoi({ plan: GOI_BETA, offers: BAN }));
        expect(await screen.findByText('Miễn phí trong thời gian beta')).toBeTruthy();
        cleanup();

        giaApi({
            'GET /api/v1/toi': () => ({
                json: { data: toiFree({ guest: true }) },
            }),
            'GET /api/v1/goi': () => ({
                json: { data: bangGoi({ offers: BAN }) },
            }),
        });
        renderAppCoTaiKhoan('/goi');
        expect(await screen.findByText('Bạn đang xem thử. Tạo tài khoản để lưu tiến độ.')).toBeTruthy();
        cleanup();

        // Khách đủ tính năng: không mời tạo tài khoản, không mời nâng cấp; nói đúng điều đang có
        giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiFree({ shared: true }) } }),
            'GET /api/v1/goi': () => ({ json: { data: bangGoi({ offers: BAN }) } }),
        });
        renderAppCoTaiKhoan('/goi');
        expect(await screen.findByText('Bạn đang xem thử với đủ tính năng của Premium.')).toBeTruthy();
        expect(screen.queryByText('Bạn đang xem thử. Tạo tài khoản để lưu tiến độ.')).toBeNull();
        expect(screen.queryByText('Premium mở mọi chương, mọi chế độ học.')).toBeNull();
    });

    it('có đơn chờ: dải "đơn LB… đang chờ" và link Tiếp tục thanh toán', async () => {
        mo(
            bangGoi({
                offers: BAN,
                can_buy: true,
                pending_order: {
                    id: '01JF0000000000000000000ABC',
                    code: 'LB2612090042',
                    total: 99000,
                    expires_at: null,
                },
            }),
        );
        expect(await screen.findByText('Bạn có đơn LB2612090042 đang chờ thanh toán.')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Tiếp tục thanh toán' }).getAttribute('href')).toBe('/don/01JF0000000000000000000ABC');
    });

    it('đơn của tôi là dòng bấm được: phụ đề gói và tiền, ô trạng thái; không còn bảng', async () => {
        mo(bangGoi({ offers: BAN, orders: [DON, { ...DON, id: '01JF0000000000000000000ABD', code: 'LB2612080001', status: 'expired', total: 99000 }] }));
        const a = await screen.findByRole('link', { name: /^LB2612090042/ });
        expect(a.getAttribute('href')).toBe('/don/01JF0000000000000000000ABC');
        expect(a.textContent).toContain('Premium 1 tháng · 89.100 đ');
        expect(ketQua(a)?.textContent).toBe('Đã thanh toán');
        expect(ketQua(a)?.getAttribute('data-ket-qua')).toBe('dat');
        const b = screen.getByRole('link', { name: /^LB2612080001/ });
        expect(ketQua(b)?.textContent).toBe('Hết hạn');
        expect(ketQua(b)?.getAttribute('data-ket-qua')).toBe('chua');
        expect(screen.queryByRole('table', { name: 'Đơn của tôi' })).toBeNull();
        expect(screen.getByRole('list', { name: 'Đơn của tôi' })).toBeTruthy();
    });

    it('không có đơn thì không có tiêu đề "Đơn của tôi"', async () => {
        mo(bangGoi({ offers: BAN, orders: [] }));
        await screen.findByRole('table', { name: 'Free và Premium' });
        expect(screen.queryByRole('heading', { name: 'Đơn của tôi' })).toBeNull();
    });
});
