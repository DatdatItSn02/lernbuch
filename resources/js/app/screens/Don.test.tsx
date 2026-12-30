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

const LOGO = { wide: '/anh/ngan-hang/970422.png', round: '/anh/ngan-hang/970422-tron.png' };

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
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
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
        expect(nut.map((b) => b.getAttribute('aria-label'))).toEqual(['Sao chép Số tài khoản', 'Sao chép Số tiền', 'Sao chép Nội dung chuyển khoản']);
        fireEvent.click(nut[2]);
        await waitFor(() => expect(chep).toHaveBeenCalledWith('LB2612090042'));
        expect(await within(dl).findByText('Đã sao chép')).toBeTruthy();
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
        await vi.waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Premium 1 tháng đã được kích hoạt' })).toBeTruthy());
        await vi.waitFor(() => expect(goi.filter((g) => g.url === '/api/v1/toi').length).toBe(toiTruoc + 1));
        // Tiền về lúc đang chờ: ăn mừng lớn
        expect(document.querySelector('[data-mung]')?.getAttribute('data-mung')).toBe('lon');

        const n = soLanHoi(goi);
        await act(() => vi.advanceTimersByTimeAsync(HOI_MOI_MS * 3));
        expect(soLanHoi(goi)).toBe(n);
    });

    it('sau 30 phút thôi hỏi, hiện "chưa thấy" và nút kiểm tra lại (hỏi thêm một lần)', async () => {
        vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'] });
        const goi = mo([donCho()]);
        await vi.waitFor(() => expect(screen.getByRole('img')).toBeTruthy());
        await act(() => vi.advanceTimersByTimeAsync(HOI_TOI_DA_MS + HOI_MOI_MS));
        await vi.waitFor(() => expect(screen.getByText(/Tiền có thể về chậm/)).toBeTruthy());
        const n = soLanHoi(goi);
        await act(() => vi.advanceTimersByTimeAsync(HOI_MOI_MS * 2));
        expect(soLanHoi(goi)).toBe(n);

        expect(screen.getByRole('link', { name: 'nhắn cho Lernbuch' }).getAttribute('href')).toBe('/lien-he');
        fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra lại' }));
        await vi.waitFor(() => expect(soLanHoi(goi)).toBe(n + 1));
    });

    it('đã trả: biên nhận có mã, số tiền, hình thức, hạn; trọn đời ghi "Trọn đời"; nút in gọi window.print; Học tiếp', async () => {
        const inTrang = vi.spyOn(window, 'print').mockImplementation(() => {});
        mo([donXong({ lifetime: true, plan_ends_at: null, plan: { code: 'lifetime', name: 'Premium trọn đời', period_unit: 'lifetime', period_count: 1 } })]);
        expect(await screen.findByRole('heading', { level: 1, name: 'Premium trọn đời đã được kích hoạt' })).toBeTruthy();
        // Mở thẳng đơn đã trả: ăn mừng thường
        expect(document.querySelector('[data-mung]')?.getAttribute('data-mung')).toBe('thuong');
        const dl = document.querySelector('dl') as HTMLElement;
        expect([...dl.querySelectorAll('dt')].map((x) => x.textContent)).toEqual(['Mã biên nhận', 'Ngày', 'Gói', 'Hình thức', 'Dùng đến']);
        expect(dl.textContent).toContain('Chuyển khoản ngân hàng');
        expect(dl.textContent).toContain('LB2612090042');
        expect(document.querySelector('[data-the-bien-nhan]')?.textContent).toContain('Đã thanh toán99.000 đ');
        expect(dl.textContent).toContain('Trọn đời');
        expect(screen.getByText('Đây là biên nhận thanh toán, chưa phải hoá đơn.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'In biên nhận' }));
        expect(inTrang).toHaveBeenCalled();
        expect(screen.getByRole('link', { name: 'Về Gói của tôi' }).getAttribute('href')).toBe('/goi');
        expect(screen.getByRole('link', { name: 'Học tiếp' }).getAttribute('href')).toBe('/hom-nay');
    });

    it('hết hạn: câu báo, link tạo đơn mới và liên hệ; không có QR', async () => {
        mo([donHet()]);
        expect(await screen.findByRole('heading', { level: 1, name: 'Đơn đã hết hạn thanh toán' })).toBeTruthy();
        expect(screen.getByText(/Đơn này đã hết hạn/)).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Tạo đơn mới' }).getAttribute('href')).toBe('/goi');
        expect(screen.queryByRole('img')).toBeNull();
    });

    it('lỗi: còn chờ mà máy chủ không có thông tin chuyển khoản (pay null) thì chỉ có câu "chưa thấy" và liên hệ', async () => {
        mo([donCho({ pay: null })]);
        expect(await screen.findByText(/Tiền có thể về chậm/)).toBeTruthy();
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
    it('có giảm giá: dòng "Đã trừ" ở trạng thái chờ; biên nhận có tạm tính, mã giảm, tổng đã trả; không giảm thì không có', async () => {
        mo([donCho({ subtotal: 99000, discount: 9900, total: 89100, coupon: 'THU10' })]);
        expect(await screen.findByText('Đã trừ 9.900 đ (mã THU10)')).toBeTruthy();
        cleanup();

        mo([donXong({ subtotal: 99000, discount: 9900, total: 89100, coupon: 'THU10' })]);
        await screen.findByRole('heading', { level: 1, name: 'Premium 1 tháng đã được kích hoạt' });
        const dl = document.querySelector('dl') as HTMLElement;
        expect(dl.textContent).toContain('Tạm tính99.000 đ');
        expect(dl.textContent).toContain('Mã giảm giáTHU10 −9.900 đ');
        expect(dl.textContent).toContain('Tổng đã trả89.100 đ');
        cleanup();

        mo([donXong()]);
        await screen.findByRole('heading', { level: 1, name: 'Premium 1 tháng đã được kích hoạt' });
        expect((document.querySelector('dl') as HTMLElement).textContent).not.toContain('Mã giảm giá');
    });

    it.each([
        ['refunded', 'Đơn này đã được hoàn tiền.'],
        ['partially_refunded', 'Đơn này đã được hoàn một phần tiền.'],
        ['canceled', 'Đơn này đã huỷ.'],
    ] as const)('%s: câu riêng, không có QR', async (status, cau) => {
        mo([donHet({ status })]);
        expect(await screen.findByText(cau)).toBeTruthy();
        expect(screen.queryByRole('img')).toBeNull();
        expect(screen.queryByText(/Đơn này đã hết hạn/)).toBeNull();
    });

    it('lỗi: biên nhận không có người bán (tên, địa chỉ, mã số thuế) dù API trả seller', async () => {
        mo([donXong({ seller: { name: 'Lernbuch Thử', address: '1 Đường Thử, Hà Nội', tax_id: '0101234567' } })]);
        await screen.findByRole('heading', { level: 1, name: 'Premium 1 tháng đã được kích hoạt' });
        const chu = document.body.textContent ?? '';
        for (const x of ['Người bán', 'Lernbuch Thử', 'Đường Thử', '0101234567', 'mã số thuế']) expect(chu).not.toContain(x);
    });
});

describe('Màn Đơn: đếm ngược và logo ngân hàng (giao diện L, đợt 17b)', () => {
    const BAY = 1_800_000_000;
    const gioGia = () => {
        vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout', 'Date'] });
        vi.setSystemTime(BAY * 1000);
    };

    it('trên một giờ thì HH:MM:SS; câu đọc cho máy đọc màn hình theo giờ và phút', async () => {
        gioGia();
        mo([donCho({ expires_at: BAY + 2 * 3600 + 5 })]);
        const dem = await vi.waitFor(() => screen.getByRole('timer'));
        expect(dem.querySelector('b')?.textContent).toBe('02:00:05');
        expect(dem.textContent).toContain('Còn 2 giờ 1 phút để thanh toán');
        expect(dem.getAttribute('title')).toMatch(/^Đơn có hiệu lực đến /);
        await act(() => vi.advanceTimersByTimeAsync(3000));
        expect(dem.querySelector('b')?.textContent).toBe('02:00:02');
    });

    it('dưới 10 phút đổi màu, câu đọc chỉ đổi theo phút; về 0 thì hỏi lại một lần và sang màn hết hạn', async () => {
        gioGia();
        Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
        const goi = mo([donCho({ expires_at: BAY + 605 })]);
        const dem = await vi.waitFor(() => screen.getByRole('timer'));
        expect(dem.querySelector('b')?.textContent).toBe('10:05');
        expect(dem.hasAttribute('data-gap')).toBe(false);
        expect(dem.textContent).toContain('Còn 11 phút để thanh toán');

        await act(() => vi.advanceTimersByTimeAsync(6000));
        expect(dem.querySelector('b')?.textContent).toBe('09:59');
        expect(dem.hasAttribute('data-gap')).toBe(true);
        expect(dem.textContent).toContain('Còn 10 phút để thanh toán');
        await act(() => vi.advanceTimersByTimeAsync(2000));
        expect(dem.textContent).toContain('Còn 10 phút để thanh toán');

        const n = soLanHoi(goi);
        await act(() => vi.advanceTimersByTimeAsync(600_000));
        await vi.waitFor(() => expect(screen.getByText(/Đơn này đã hết hạn/)).toBeTruthy());
        expect(soLanHoi(goi)).toBe(n + 1);
        expect(screen.queryByRole('timer')).toBeNull();
    });

    it('lỗi: đơn không có expires_at thì không có đếm ngược', async () => {
        mo([donCho({ expires_at: null })]);
        await screen.findByRole('img');
        expect(screen.queryByRole('timer')).toBeNull();
    });

    it('có bank_logo: logo ngang ở đầu thẻ, biểu tượng tròn giữa mã; nút Lưu ảnh mã QR tải ảnh mã', async () => {
        mo([donCho({ pay: { ...donCho().pay!, bank_logo: LOGO } })]);
        const logo = (await screen.findByRole('img', { name: 'MBBank' })) as HTMLImageElement;
        expect(logo.getAttribute('src')).toBe(LOGO.wide);
        expect(document.querySelector('[data-logo-giua]')?.getAttribute('src')).toBe(LOGO.round);
        const luu = screen.getByRole('link', { name: 'Lưu ảnh mã QR' });
        expect(luu.getAttribute('href')).toBe(`/api/v1/don/${MA_DON}/qr`);
        expect(luu.getAttribute('download')).toBe('lernbuch-LB2612090042.svg');
    });

    it('lỗi: không có bank_logo (hoặc null) thì tên ngân hàng bằng chữ, giữa mã không có gì', async () => {
        mo([donCho({ pay: { ...donCho().pay!, bank_logo: null } })]);
        await screen.findByRole('img');
        expect(screen.getAllByRole('img')).toHaveLength(1);
        expect(document.querySelector('[data-logo-giua]')).toBeNull();
        expect(document.querySelector('[data-the-qr]')?.textContent).toContain('MBBank');
    });

    it('ba bước: bước Chuyển khoản là bước hiện tại', async () => {
        mo([donCho()]);
        await screen.findByRole('img');
        const buoc = within(screen.getByRole('list', { name: 'Các bước' })).getAllByRole('listitem');
        expect(buoc.map((x) => x.getAttribute('aria-current'))).toEqual([null, 'step', null]);
    });

    it('lỗi: chép bị trình duyệt từ chối thì báo chép tay', async () => {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: vi.fn(async () => Promise.reject(new Error('cấm'))) }, configurable: true });
        mo([donCho()]);
        fireEvent.click(await screen.findByRole('button', { name: 'Sao chép Nội dung chuyển khoản' }));
        expect(await screen.findByText('Không sao chép được, bạn ghi lại bằng tay giúp nhé.')).toBeTruthy();
    });
});
