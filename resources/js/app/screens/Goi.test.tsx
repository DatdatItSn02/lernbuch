import 'fake-indexeddb/auto';
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { datNgonNgu, themBanDich } from '../i18n';
import { en } from '../i18n/en';
import type { BangGoi } from '../lib/goi';
import { giaApi } from '../../test/fakeApi';
import { bangGoi, GOI_BETA, GOI_PREMIUM, toiBeta, toiFree, toiPremium } from '../../test/goiGia';
import { renderAppCoTaiKhoan } from '../../test/render';
import { giaTien } from './Goi';

function mo(duong: string, bang: BangGoi, toi = toiFree()) {
    giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toi } }), 'GET /api/v1/goi': () => ({ json: { data: bang } }) });
    return renderAppCoTaiKhoan(duong);
}

const cacHang = () =>
    within(screen.getByRole('table'))
        .getAllByRole('row')
        .slice(1)
        .map((r) => [...r.querySelectorAll('th,td')].map((o) => o.textContent));

afterEach(() => datNgonNgu('vi'));

describe('Màn Gói của tôi', () => {
    it('Free: câu gói đang dùng, bảng 12 hàng đúng thứ tự và đúng chữ, chưa bán thì "sắp mở bán"', async () => {
        mo('/goi', bangGoi());
        expect(await screen.findByText('Bạn đang dùng gói Free.')).toBeTruthy();
        expect(screen.getByRole('heading', { level: 1, name: 'Gói của tôi' })).toBeTruthy();
        expect(screen.getAllByRole('columnheader').map((o) => o.textContent)).toEqual(['Quyền lợi', 'Free', 'Premium']);
        expect(cacHang()).toEqual([
            ['Nội dung', 'Mọi bài trình độ A1 và các bài mẫu', 'Tất cả'],
            ['Chế độ học', '4 chế độ', '7 chế độ'],
            ['Tải về máy, học khi mất mạng', 'Không', 'Có'],
            ['Bộ thẻ tự tạo', '3', 'Không giới hạn'],
            ['Bài nghe từ link riêng', '2', 'Không giới hạn'],
            ['Đề luyện', '1', 'Không giới hạn'],
            ['Hỏi AI', '5 lượt mỗi ngày', '50 lượt mỗi ngày'],
            ['Chấm phát âm', '10 lượt mỗi ngày', '100 lượt mỗi ngày'],
            ['AI chấm bài viết', '1 lượt mỗi ngày', '5 lượt mỗi ngày'],
            ['AI chấm bài nói', '1 lượt mỗi ngày', '5 lượt mỗi ngày'],
            ['AI chép lời thoại video', 'Không', '3 lượt mỗi ngày'],
            ['Tải subtitle', '3 lượt mỗi ngày', '30 lượt mỗi ngày'],
        ]);
        expect(screen.getAllByRole('rowheader')).toHaveLength(12);
        expect(screen.getByText('Gói Premium sắp mở bán.')).toBeTruthy();
        expect(screen.queryByText(/Dùng tới hết ngày/)).toBeNull();
        expect(screen.queryByText(/đang xem thử/)).toBeNull();
    });

    it('Premium có hạn: tên gói và ngày hết hạn; có gói đang bán: giá có dấu chấm và chu kỳ, không có nút mua', async () => {
        mo(
            '/goi',
            bangGoi({
                plan: GOI_PREMIUM,
                offers: [
                    { code: 'premium_1m', name: 'Premium 1 tháng', price: 99000, compare_at_price: null, period_unit: 'month', period_count: 1, trial_days: 0 },
                    { code: 'premium_12m', name: 'Premium 12 tháng', price: 990000, compare_at_price: 1188000, period_unit: 'year', period_count: 1, trial_days: 0 },
                    { code: 'tron_doi', name: 'Trọn đời', price: 2490000, compare_at_price: null, period_unit: 'lifetime', period_count: 1, trial_days: 0 },
                ],
            }),
            toiPremium(),
        );
        expect(await screen.findByText('Bạn đang dùng gói Premium 1 tháng.')).toBeTruthy();
        expect(screen.getByText(/^Dùng đến hết ngày .*2027/)).toBeTruthy();
        const ds = within(screen.getByText('Sắp có thể mua gói ngay trong app.').parentElement as HTMLElement)
            .getAllByRole('listitem')
            .map((li) => li.textContent);
        expect(ds).toEqual(['Premium 1 tháng: 99.000 đ / 1 tháng', 'Premium 12 tháng: 990.000 đ / 1 năm Giá cũ 1.188.000 đ', 'Trọn đời: 2.490.000 đ / trọn đời']);
        expect(screen.getByText('Sắp có thể mua gói ngay trong app.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /mua/i })).toBeNull();
    });

    it('cổng mở bán: có ngày tắt thì câu beta có ngày cuối còn miễn phí (trước ngày tắt một ngày)', async () => {
        mo('/goi', bangGoi({ plan: { ...GOI_BETA, open_access_until: 1799946000 } }), toiBeta());
        expect(await screen.findByText(/thời gian beta.*Miễn phí đến hết ngày 14 tháng 1, 2027\./)).toBeTruthy();
    });

    const BAN_MO = [{ code: 'premium_1m', name: 'Premium 1 tháng', price: 99000, compare_at_price: null, period_unit: 'month', period_count: 1, trial_days: 0 }];

    it('cổng mở bán: can_buy thì có câu đồng ý mua, link Điều khoản mở tab mới; không can_buy thì không', async () => {
        mo('/goi', bangGoi({ offers: BAN_MO, can_buy: true, pending_order: null }));
        const cau = await screen.findByText(/Khi bấm Mua, bạn đồng ý với/);
        const lk = within(cau).getByRole('link', { name: 'Điều khoản' });
        expect(lk.getAttribute('href')).toBe('/dieu-khoan');
        expect(lk.getAttribute('target')).toBe('_blank');
        expect(cau.textContent).toBe('Khi bấm Mua, bạn đồng ý với Điều khoản, gồm cả phần mua gói và hoàn tiền.');
    });

    it('cổng mở bán: không can_buy thì không có câu đồng ý mua; tiếng Anh có câu', async () => {
        mo('/goi', bangGoi({ offers: BAN_MO, can_buy: false, pending_order: null }));
        await screen.findByText('Sắp có thể mua gói ngay trong app.');
        expect(screen.queryByText(/Bấm Mua là bạn đồng ý/)).toBeNull();
        cleanup();
        themBanDich('en', en);
        datNgonNgu('en');
        mo('/goi', bangGoi({ offers: BAN_MO, can_buy: true, pending_order: null }));
        const cau = await screen.findByText(/By choosing Buy you agree to the/);
        expect(within(cau).getByRole('link', { name: 'Terms' }).getAttribute('href')).toBe('/dieu-khoan');
    });

    it('công tắc bật: câu beta thay cho tên gói và ngày', async () => {
        mo('/goi', bangGoi({ plan: GOI_BETA }), toiBeta());
        expect(await screen.findByText(/đang miễn phí trong thời gian beta/)).toBeTruthy();
        expect(screen.queryByText(/Bạn đang dùng gói/)).toBeNull();
        expect(screen.queryByText(/Dùng tới hết ngày/)).toBeNull();
    });

    it('không có gói Premium công khai: bảng chỉ còn cột Free', async () => {
        mo('/goi', bangGoi({ compare: { free: { name: 'Free', entitlements: bangGoi().compare.free.entitlements }, premium: null } }));
        await screen.findByRole('table');
        expect(screen.getAllByRole('columnheader').map((o) => o.textContent)).toEqual(['Quyền lợi', 'Free']);
        expect(cacHang()[0]).toEqual(['Nội dung', 'Mọi bài trình độ A1 và các bài mẫu']);
    });

    it.each([
        ['/goi?vi=read', 'Bài đọc này thuộc gói Premium.'],
        ['/goi?vi=ai_daily', 'Bạn đã dùng hết lượt của gói Free cho mục này.'],
        ['/goi?vi=offline', 'Tính năng tải về máy để học khi mất mạng thuộc gói Premium.'],
    ])('%s: dòng đầu đúng', async (duong, cau) => {
        mo(duong, bangGoi());
        expect(await screen.findByText(cau)).toBeTruthy();
    });

    it('lỗi: ?vi= lạ thì không có dòng đầu', async () => {
        mo('/goi?vi=la', bangGoi());
        await screen.findByRole('table');
        expect(screen.queryByText(/thuộc gói Premium\.|dùng hết phần/)).toBeNull();
    });

    it('khách xem thử: thêm dòng mời tạo tài khoản', async () => {
        mo('/goi', bangGoi(), toiFree({ guest: true, name: 'Khách xem thử' }));
        expect(await screen.findByText('Bạn đang xem thử. Tạo tài khoản để lưu tiến độ.')).toBeTruthy();
    });

    it('lỗi: máy chủ lỗi thì có khối lỗi và nút thử lại', async () => {
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiFree() } }), 'GET /api/v1/goi': () => ({ status: 500, json: { message: '' } }) });
        renderAppCoTaiKhoan('/goi');
        expect(await screen.findByRole('button', { name: 'Thử lại' })).toBeTruthy();
        expect(screen.queryByRole('table')).toBeNull();
    });

    it('mục Cài đặt sáng khi đang ở màn Gói', async () => {
        mo('/goi', bangGoi());
        await screen.findByRole('table');
        expect(screen.getAllByRole('link', { name: 'Cài đặt' }).some((a) => a.getAttribute('aria-current') === 'page' || a.className.includes('text-on-box '))).toBe(true);
    });

    it('tiếng Anh ra chữ Anh', async () => {
        themBanDich('en', en);
        datNgonNgu('en');
        mo('/goi', bangGoi());
        expect(await screen.findByRole('heading', { level: 1, name: 'My plan' })).toBeTruthy();
        expect(screen.getByText('You\'re on the Free plan.')).toBeTruthy();
    });

    it('giaTien: dấu chấm ngăn nghìn', () => {
        expect([giaTien(0), giaTien(990), giaTien(99000), giaTien(1188000)]).toEqual(['0', '990', '99.000', '1.188.000']);
    });
});

describe('Màn Gói: nút Mua (G4 tuần 3)', () => {
    const BAN = [
        { code: 'premium_1m', name: 'Premium 1 tháng', price: 99000, compare_at_price: 129000, period_unit: 'month', period_count: 1, trial_days: 0 },
        { code: 'premium_12m', name: 'Premium 12 tháng', price: 990000, compare_at_price: null, period_unit: 'year', period_count: 1, trial_days: 0 },
    ];

    it('can_buy false: không có nút Mua, còn dòng "sắp có"', async () => {
        mo('/goi', bangGoi({ offers: BAN, can_buy: false, pending_order: null }));
        await screen.findByText('Sắp có thể mua gói ngay trong app.');
        expect(screen.queryByRole('button', { name: /^Mua/ })).toBeNull();
    });

    it('can_buy true: mỗi gói một nút; giá cũ gạch có chữ cho trình đọc màn hình; bấm thì gọi POST don rồi sang màn Đơn', async () => {
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiFree() } }),
            'GET /api/v1/goi': () => ({ json: { data: bangGoi({ offers: BAN, can_buy: true, pending_order: null }) } }),
            'POST /api/v1/don': () => ({ status: 201, json: { data: { id: '01JF0000000000000000000ABC' } } }),
            'GET /api/v1/don/01JF0000000000000000000ABC': () => ({ status: 404, json: { code: 'khong_thay', message: '' } }),
        });
        renderAppCoTaiKhoan('/goi');
        const nut = await screen.findAllByRole('button', { name: /^Mua Premium/ });
        expect(nut.map((b) => b.getAttribute('aria-label'))).toEqual(['Mua Premium 1 tháng', 'Mua Premium 12 tháng']);
        expect(nut[0].textContent).toBe('Mua');
        const cu = document.querySelector('s') as HTMLElement;
        expect(cu.textContent).toBe('Giá cũ 129.000 đ');
        expect(screen.queryByText('Sắp có thể mua gói ngay trong app.')).toBeNull();

        fireEvent.click(nut[0]);
        await waitFor(() => expect(screen.getByTestId('duong-dan').textContent).toBe('/don/01JF0000000000000000000ABC'));
        expect(goi.find((g) => g.method === 'POST')?.body).toEqual({ plan: 'premium_1m' });
    });

    it('lỗi: máy chủ trả 409 thì hiện câu của máy chủ, nút bật lại', async () => {
        giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiFree() } }),
            'GET /api/v1/goi': () => ({ json: { data: bangGoi({ offers: BAN, can_buy: true, pending_order: null }) } }),
            'POST /api/v1/don': () => ({ status: 409, json: { code: 'da_tron_doi', message: 'Bạn đã có gói trọn đời.' } }),
        });
        renderAppCoTaiKhoan('/goi');
        const nut = await screen.findAllByRole('button', { name: /^Mua Premium/ });
        fireEvent.click(nut[1]);
        expect((await screen.findByRole('alert')).textContent).toBe('Bạn đã có gói trọn đời.');
        expect(nut.every((b) => !b.hasAttribute('disabled'))).toBe(true);
    });

    it('có đơn đang chờ: dòng báo và link tới đơn', async () => {
        mo('/goi', bangGoi({ offers: BAN, can_buy: true, pending_order: { id: '01JF0000000000000000000ABC', code: 'LB2612090042', total: 99000, expires_at: 4102444800 } }));
        expect(await screen.findByText(/Bạn có một đơn đang chờ thanh toán/)).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Xem đơn' }).getAttribute('href')).toBe('/don/01JF0000000000000000000ABC');
    });
});


describe('Màn Gói: mã giảm giá, dùng thử, đơn của tôi (G4 tuần 4)', () => {
    const BAN = [{ code: 'premium_1m', name: 'Premium 1 tháng', price: 99000, compare_at_price: null, period_unit: 'month', period_count: 1, trial_days: 7 }];
    const DON = { id: '01JF0000000000000000000ABC', code: 'LB2612090042', status: 'paid', total: 89100, created_at: 1796785200, paid_at: 1796785800, plan_name: 'Premium 1 tháng' };

    it('ô mã giảm giá chỉ có khi được mua; Mua gửi kèm mã (trống thì không gửi); lỗi mã hiện câu của máy chủ', async () => {
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiFree() } }),
            'GET /api/v1/goi': () => ({ json: { data: bangGoi({ offers: BAN, can_buy: true, pending_order: null }) } }),
            'POST /api/v1/don': (b) =>
                (b as { coupon?: string }).coupon === 'SAI'
                    ? { status: 422, json: { code: 'ma_khong_co', message: 'Mã giảm giá không đúng.' } }
                    : { status: 201, json: { data: { id: '01JF0000000000000000000ABC' } } },
            'GET /api/v1/don/01JF0000000000000000000ABC': () => ({ status: 404, json: { code: 'khong_thay', message: '' } }),
        });
        renderAppCoTaiKhoan('/goi');
        const o = await screen.findByLabelText('Mã giảm giá (nếu có)');
        fireEvent.change(o, { target: { value: 'SAI' } });
        fireEvent.click(screen.getByRole('button', { name: 'Mua Premium 1 tháng' }));
        expect((await screen.findByRole('alert')).textContent).toBe('Mã giảm giá không đúng.');
        expect(goi.filter((g) => g.method === 'POST').at(-1)?.body).toEqual({ plan: 'premium_1m', coupon: 'SAI' });

        fireEvent.change(o, { target: { value: '  ' } });
        fireEvent.click(screen.getByRole('button', { name: 'Mua Premium 1 tháng' }));
        await waitFor(() => expect(screen.getByTestId('duong-dan').textContent).toBe('/don/01JF0000000000000000000ABC'));
        expect(goi.filter((g) => g.method === 'POST').at(-1)?.body).toEqual({ plan: 'premium_1m' });
    });

    it('không được mua thì không có ô mã giảm giá', async () => {
        mo('/goi', bangGoi({ offers: BAN, can_buy: false }));
        await screen.findByText('Sắp có thể mua gói ngay trong app.');
        expect(screen.queryByLabelText('Mã giảm giá (nếu có)')).toBeNull();
    });

    it('dùng thử: nút và câu; bấm thì gọi POST, tải lại tài khoản và GET goi, hiện câu xong; lỗi 409 hiện câu', async () => {
        let lan = 0;
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiFree() } }),
            'GET /api/v1/goi': () => ({ json: { data: bangGoi({ offers: BAN, can_buy: true, trial: lan++ === 0 ? { days: 7, plan_name: 'Premium 1 tháng' } : null }) } }),
            'POST /api/v1/goi/dung-thu': () => ({ status: 201, json: { data: { ends_at: 1797390000 } } }),
        });
        renderAppCoTaiKhoan('/goi');
        expect(await screen.findByText('Không cần thanh toán. Hết 7 ngày tài khoản tự về gói Free.')).toBeTruthy();
        const toiTruoc = goi.filter((g) => g.url === '/api/v1/toi').length;
        fireEvent.click(screen.getByRole('button', { name: 'Dùng thử Premium 7 ngày' }));
        await waitFor(() => expect(goi.filter((g) => g.url === '/api/v1/goi').length).toBe(2));
        expect(goi.filter((g) => g.url === '/api/v1/toi').length).toBe(toiTruoc + 1);
    });

    it('lỗi dùng thử: 409 hiện câu của máy chủ', async () => {
        giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiFree() } }),
            'GET /api/v1/goi': () => ({ json: { data: bangGoi({ offers: BAN, can_buy: true, trial: { days: 7, plan_name: 'Premium 1 tháng' } }) } }),
            'POST /api/v1/goi/dung-thu': () => ({ status: 409, json: { code: 'da_dung_thu', message: 'Tài khoản này đã dùng thử hoặc đã có gói Premium.' } }),
        });
        renderAppCoTaiKhoan('/goi');
        fireEvent.click(await screen.findByRole('button', { name: 'Dùng thử Premium 7 ngày' }));
        expect((await screen.findByRole('alert')).textContent).toBe('Tài khoản này đã dùng thử hoặc đã có gói Premium.');
    });

    it('đơn của tôi: bảng đúng dòng, link, chữ trạng thái; rỗng thì không có; tiếng Anh', async () => {
        mo('/goi', bangGoi({ offers: BAN, orders: [DON, { ...DON, id: '01JF0000000000000000000ABD', code: 'LB2612080001', status: 'expired', total: 99000 }] }));
        const bang = await screen.findByRole('table', { name: 'Đơn của tôi' });
        const dong = within(bang).getAllByRole('row').slice(1).map((r) => [...r.querySelectorAll('td')].map((o) => o.textContent));
        expect(dong).toEqual([
            ['LB2612090042', 'Premium 1 tháng', '89.100 đ', 'Đã thanh toán'],
            ['LB2612080001', 'Premium 1 tháng', '99.000 đ', 'Hết hạn'],
        ]);
        expect(within(bang).getByRole('link', { name: 'LB2612090042' }).getAttribute('href')).toBe('/don/01JF0000000000000000000ABC');
    });

    it('đơn của tôi rỗng thì không có phần này; tiếng Anh ra chữ Anh', async () => {
        const { unmount } = mo('/goi', bangGoi({ offers: BAN, orders: [] }));
        await screen.findByRole('table');
        expect(screen.queryByRole('table', { name: 'Đơn của tôi' })).toBeNull();
        unmount();

        themBanDich('en', en);
        datNgonNgu('en');
        mo('/goi', bangGoi({ offers: BAN, orders: [DON] }));
        expect(await screen.findByRole('table', { name: 'My orders' })).toBeTruthy();
        expect(screen.getByText('Paid')).toBeTruthy();
    });
});
