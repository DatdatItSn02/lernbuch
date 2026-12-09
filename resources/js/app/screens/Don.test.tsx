// G4 tuần 3 (docs/viec-g4-tuan-3.md 1.8, mục tự kiểm 11): màn Đơn.
import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { datNgonNgu, themBanDich } from '../i18n';
import { en } from '../i18n/en';
import type { Don } from '../lib/don';
import { giaApi, type LanGoi } from '../../test/fakeApi';
import { donCho, donHet, donXong, MA_DON } from '../../test/donGia';
import { toiFree, toiPremium } from '../../test/goiGia';
import { renderAppCoTaiKhoan } from '../../test/render';
import { HOI_MOI_MS, HOI_TOI_DA_MS } from './Don';

const DUONG = `/don/${MA_DON}`;

function mo(cacDon: Don[], toi = toiFree()) {
    let i = 0;
    const goi = giaApi({
        'GET /api/v1/toi': () => ({ json: { data: i > 0 && cacDon[Math.min(i, cacDon.length - 1)].status === 'paid' ? toiPremium() : toi } }),
        [`GET /api/v1/don/${MA_DON}`]: () => ({ json: { data: cacDon[Math.min(i++, cacDon.length - 1)] } }),
    });
    renderAppCoTaiKhoan(DUONG);
    return goi;
}

const soLanHoi = (goi: LanGoi[]) => goi.filter((g) => g.url.endsWith(`/don/${MA_DON}`)).length;

afterEach(() => {
    vi.useRealTimers();
    datNgonNgu('vi');
});

describe('Màn Đơn', () => {
    it('chờ: ảnh QR đúng src và alt, năm dòng, ba nút chép chép đúng chuỗi rồi trở lại', async () => {
        const chep = vi.fn(async () => {});
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: chep }, configurable: true });
        mo([donCho()]);

        expect(await screen.findByRole('heading', { level: 1, name: 'Thanh toán đơn LB2612090042' })).toBeTruthy();
        const anh = screen.getByRole('img') as HTMLImageElement;
        expect(anh.getAttribute('src')).toBe(`/api/v1/don/${MA_DON}/qr`);
        expect(anh.getAttribute('alt')).toBe('Mã QR chuyển khoản 99.000 đ tới MBBank, nội dung LB2612090042');
        const dl = document.querySelector('dl') as HTMLElement;
        expect([...dl.querySelectorAll('dt')].map((x) => x.textContent)).toEqual(['Ngân hàng', 'Số tài khoản', 'Chủ tài khoản', 'Số tiền', 'Nội dung chuyển khoản']);

        const nut = within(dl).getAllByRole('button');
        expect(nut.map((b) => b.getAttribute('aria-label'))).toEqual(['Chép Số tài khoản', 'Chép Số tiền', 'Chép Nội dung chuyển khoản']);
        fireEvent.click(nut[2]);
        await waitFor(() => expect(chep).toHaveBeenCalledWith('LB2612090042'));
        expect(await within(dl).findByText('Đã chép')).toBeTruthy();
        fireEvent.click(nut[1]);
        await waitFor(() => expect(chep).toHaveBeenLastCalledWith('99000'));
        expect(screen.getByText(/Đang chờ tiền về/)).toBeTruthy();
    });

    it('lỗi: không có clipboard thì không có nút chép', async () => {
        Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
        mo([donCho()]);
        await screen.findByRole('img');
        expect(within(document.querySelector('dl') as HTMLElement).queryAllByRole('button')).toHaveLength(0);
    });

    it('hỏi lại mỗi 5 giây; trang ẩn thì không hỏi; đã trả thì dừng, tải lại tài khoản và hiện biên nhận', async () => {
        vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'] });
        const goi = mo([donCho(), donCho(), donXong()]);
        await vi.waitFor(() => expect(screen.getByRole('img')).toBeTruthy());
        expect(soLanHoi(goi)).toBe(1);

        Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
        await act(() => vi.advanceTimersByTimeAsync(HOI_MOI_MS));
        expect(soLanHoi(goi)).toBe(1);

        Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
        await act(() => vi.advanceTimersByTimeAsync(HOI_MOI_MS));
        expect(soLanHoi(goi)).toBe(2);
        const toiTruoc = goi.filter((g) => g.url === '/api/v1/toi').length;
        await act(() => vi.advanceTimersByTimeAsync(HOI_MOI_MS));
        await vi.waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Đã thanh toán' })).toBeTruthy());
        await vi.waitFor(() => expect(goi.filter((g) => g.url === '/api/v1/toi').length).toBe(toiTruoc + 1));

        const n = soLanHoi(goi);
        await act(() => vi.advanceTimersByTimeAsync(HOI_MOI_MS * 3));
        expect(soLanHoi(goi)).toBe(n);
        expect(screen.getByText('Cảm ơn bạn. Gói Premium 1 tháng đã được mở.')).toBeTruthy();
    });

    it('sau 30 phút thôi hỏi, hiện "chưa thấy" và nút kiểm tra lại (hỏi thêm một lần)', async () => {
        vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'] });
        const goi = mo([donCho()]);
        await vi.waitFor(() => expect(screen.getByRole('img')).toBeTruthy());
        await act(() => vi.advanceTimersByTimeAsync(HOI_TOI_DA_MS + HOI_MOI_MS));
        await vi.waitFor(() => expect(screen.getByText(/Đã chuyển mà chưa thấy/)).toBeTruthy());
        const n = soLanHoi(goi);
        await act(() => vi.advanceTimersByTimeAsync(HOI_MOI_MS * 2));
        expect(soLanHoi(goi)).toBe(n);

        expect(screen.getByRole('link', { name: 'Liên hệ hỗ trợ' }).getAttribute('href')).toBe('/lien-he');
        fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra lại' }));
        await vi.waitFor(() => expect(soLanHoi(goi)).toBe(n + 1));
    });

    it('đã trả: biên nhận có mã đơn, số tiền, hạn; trọn đời ghi "Trọn đời"; nút in gọi window.print', async () => {
        const inTrang = vi.spyOn(window, 'print').mockImplementation(() => {});
        mo([donXong({ lifetime: true, plan_ends_at: null, plan: { code: 'lifetime', name: 'Premium trọn đời', period_unit: 'lifetime', period_count: 1 } })]);
        expect(await screen.findByRole('heading', { level: 1, name: 'Đã thanh toán' })).toBeTruthy();
        const dl = document.querySelector('dl') as HTMLElement;
        expect(dl.textContent).toContain('LB2612090042');
        expect(dl.textContent).toContain('99.000 đ');
        expect(dl.textContent).toContain('Trọn đời');
        expect(screen.getByText('Đây là biên nhận thanh toán, chưa phải hoá đơn.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'In biên nhận' }));
        expect(inTrang).toHaveBeenCalled();
        expect(screen.getByRole('link', { name: 'Về Gói của tôi' }).getAttribute('href')).toBe('/goi');
    });

    it('hết hạn: câu báo, link tạo đơn mới và liên hệ; không có QR', async () => {
        mo([donHet()]);
        expect(await screen.findByRole('heading', { level: 1, name: 'Đơn không còn chờ thanh toán' })).toBeTruthy();
        expect(screen.getByText(/đã hết hạn giữ/)).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Tạo đơn mới' }).getAttribute('href')).toBe('/goi');
        expect(screen.queryByRole('img')).toBeNull();
    });

    it('lỗi: còn chờ mà máy chủ không có thông tin chuyển khoản (pay null) thì chỉ có câu "chưa thấy" và liên hệ', async () => {
        mo([donCho({ pay: null })]);
        expect(await screen.findByText(/Đã chuyển mà chưa thấy/)).toBeTruthy();
        expect(screen.queryByRole('img')).toBeNull();
        expect(screen.getByRole('link', { name: 'Liên hệ hỗ trợ' })).toBeTruthy();
    });

    it('lỗi: 404 và mã sai khuôn ra màn không thấy', async () => {
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiFree() } }) });
        const { unmount } = renderAppCoTaiKhoan(DUONG);
        expect(await screen.findByRole('heading', { level: 1, name: 'Không tìm thấy trang này' })).toBeTruthy();
        unmount();
        renderAppCoTaiKhoan('/don/khong-phai-ma');
        expect(await screen.findByRole('heading', { level: 1, name: 'Không tìm thấy trang này' })).toBeTruthy();
    });

    it('tiếng Anh', async () => {
        themBanDich('en', en);
        datNgonNgu('en');
        mo([donCho()]);
        expect(await screen.findByRole('heading', { level: 1, name: 'Pay for order LB2612090042' })).toBeTruthy();
        expect((screen.getByRole('img') as HTMLImageElement).alt).toBe('Bank transfer QR code: 99.000 VND to MBBank, note LB2612090042');
    });
});

describe('Màn Đơn: giảm giá, hoàn tiền, huỷ (G4 tuần 4)', () => {
    it('có giảm giá: thêm giá gói và dòng giảm ở trạng thái chờ và biên nhận; không giảm thì không có', async () => {
        mo([donCho({ subtotal: 99000, discount: 9900, total: 89100, coupon: 'THU10' })]);
        await screen.findByRole('img');
        let dl = document.querySelector('dl') as HTMLElement;
        expect(dl.textContent).toContain('Giá gói99.000 đ');
        expect(dl.textContent).toContain('Giảm (THU10)−9.900 đ');
        cleanup();

        mo([donXong({ subtotal: 99000, discount: 9900, total: 89100, coupon: 'THU10' })]);
        await screen.findByRole('heading', { level: 1, name: 'Đã thanh toán' });
        dl = document.querySelector('dl') as HTMLElement;
        expect(dl.textContent).toContain('Giảm (THU10)');
        cleanup();

        mo([donXong()]);
        await screen.findByRole('heading', { level: 1, name: 'Đã thanh toán' });
        expect((document.querySelector('dl') as HTMLElement).textContent).not.toContain('Giảm');
    });

    it.each([
        ['refunded', 'Đơn này đã được hoàn tiền.'],
        ['partially_refunded', 'Đơn này đã được hoàn một phần tiền.'],
        ['canceled', 'Đơn này đã huỷ.'],
    ] as const)('%s: câu riêng, không có QR', async (status, cau) => {
        mo([donHet({ status })]);
        expect(await screen.findByText(cau)).toBeTruthy();
        expect(screen.queryByRole('img')).toBeNull();
        expect(screen.queryByText(/đã hết hạn giữ/)).toBeNull();
    });

    it('cổng mở bán: biên nhận có dòng người bán khi có, không có khi null', async () => {
        mo([donXong({ seller: { name: 'Lernbuch Thử', address: '1 Đường Thử, Hà Nội', tax_id: '0101234567' } })]);
        expect(await screen.findByText('Lernbuch Thử, 1 Đường Thử, Hà Nội, mã số thuế 0101234567')).toBeTruthy();
        expect(screen.getByText('Người bán')).toBeTruthy();
        cleanup();
        mo([donXong({ seller: null })]);
        await screen.findByRole('heading', { level: 1, name: 'Đã thanh toán' });
        expect(screen.queryByText('Người bán')).toBeNull();
    });
});
