// Giao diện L, đợt 5e: Gói của tôi (bảng so sánh xếp lại, gói bán thành ô, đơn thành dòng).
import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { BangGoi } from '../lib/goi';
import { giaApi } from '../../test/fakeApi';
import { bangGoi, toiFree } from '../../test/goiGia';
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

    it('gói đang bán là ô có giá; giá cũ có chữ cho trình đọc màn hình; Mua gọi POST rồi sang màn Đơn', async () => {
        const goi = mo(bangGoi({ offers: BAN, can_buy: true, pending_order: null }), {
            'POST /api/v1/don': () => ({ status: 201, json: { data: { id: '01JF0000000000000000000ABC' } } }),
            'GET /api/v1/don/01JF0000000000000000000ABC': () => ({ status: 404, json: { code: 'khong_thay', message: '' } }),
        });
        const nut = await screen.findByRole('button', { name: 'Mua Premium 1 tháng' });
        const o = nut.closest('li') as HTMLElement;
        expect(o.textContent).toContain('Premium 1 tháng');
        expect(o.textContent).toContain('99.000 đ / 1 tháng');
        expect((o.querySelector('s') as HTMLElement).textContent).toBe('Giá cũ 129.000 đ');
        expect(screen.getByRole('button', { name: 'Mua Premium 12 tháng' })).toBeTruthy();
        fireEvent.click(nut);
        await waitFor(() => expect(screen.getByTestId('duong-dan').textContent).toBe('/don/01JF0000000000000000000ABC'));
        expect(goi.find((g) => g.method === 'POST')?.body).toEqual({ plan: 'premium_1m' });
    });

    it('lỗi: Mua bị 409 thì hiện câu của máy chủ và nút bật lại', async () => {
        mo(bangGoi({ offers: BAN, can_buy: true, pending_order: null }), {
            'POST /api/v1/don': () => ({ status: 409, json: { code: 'da_tron_doi', message: 'Bạn đã có gói trọn đời.' } }),
        });
        const nut = await screen.findByRole('button', { name: 'Mua Premium 12 tháng' });
        fireEvent.click(nut);
        expect((await screen.findByRole('alert')).textContent).toBe('Bạn đã có gói trọn đời.');
        expect(screen.getAllByRole('button', { name: /^Mua Premium/ }).every((b) => !b.hasAttribute('disabled'))).toBe(true);
    });

    it('không được mua: không có nút Mua, còn câu "sắp có"', async () => {
        mo(bangGoi({ offers: BAN, can_buy: false, pending_order: null }));
        expect(await screen.findByText('Mua gói ngay trong app: sắp có.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /^Mua/ })).toBeNull();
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
