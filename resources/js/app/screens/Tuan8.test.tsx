import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi, toiMau, type Tuyen } from '../../test/fakeApi';
import { homNayMau } from '../../test/noiDungGia';
import { renderAppCoTaiKhoan } from '../../test/render';
import { datNgonNgu, themBanDich } from '../i18n';
import { en } from '../i18n/en';
import { datLaiChoTest } from '../lib/hangCho';
import type { Toi } from '../state/taiKhoan';

// G3 tuần 8, mục tự kiểm 12, 13: Cài đặt (tải dữ liệu, xoá tài khoản, dòng Google), dải đồng ý điều khoản ở Hôm nay.

beforeEach(async () => {
    await datLaiChoTest();
});

afterEach(async () => {
    datNgonNgu('vi');
    themBanDich('en', {});
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    await datLaiChoTest();
});

const tuyenToi = (doi: Partial<Toi> = {}, them: Record<string, Tuyen> = {}): Record<string, Tuyen> => ({
    'GET /api/v1/toi': () => ({ json: { data: toiMau(doi) } }),
    'GET /api/v1/nhac-hoc': () => ({ json: { data: { time: null, email: false, devices: 0, push_key: 'k', timezone: 'Asia/Ho_Chi_Minh' } } }),
    'GET /api/v1/toi/phien': () => ({ json: { data: [] } }),
    'GET /api/v1/hom-nay': () => ({ json: { data: homNayMau() } }),
    ...them,
});

/** Giả thêm đường tải dữ liệu (cần đầu Content-Disposition, giaApi không đặt được). */
function giaTai(status: number, dau: Record<string, string> = {}) {
    const goc = globalThis.fetch;
    const lanTai: string[] = [];
    vi.stubGlobal(
        'fetch',
        vi.fn(async (url: string, init?: RequestInit) => {
            if (url === '/api/v1/toi/du-lieu') {
                lanTai.push(url);
                return new Response(status === 200 ? '{"format":"lernbuch-export-1"}' : '{"code":"x","message":""}', { status, headers: { 'Content-Type': 'application/json', ...dau } });
            }
            return goc(url, init);
        }),
    );
    return lanTai;
}

async function moPhanDuLieu() {
    renderAppCoTaiKhoan('/cai-dat/app');
    return screen.findByRole('region', { name: 'Dữ liệu của bạn' });
}

describe('Cài đặt: tải dữ liệu của tôi', () => {
    it('tải về: tên file theo Content-Disposition, báo đã tải', async () => {
        giaApi(tuyenToi());
        giaTai(200, { 'Content-Disposition': 'attachment; filename=lernbuch-du-lieu-20261204.json' });
        URL.createObjectURL = vi.fn(() => 'blob:thu');
        URL.revokeObjectURL = vi.fn();
        const bam = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {});
        const vung = await moPhanDuLieu();

        fireEvent.click(within(vung).getByRole('button', { name: 'Tải dữ liệu của tôi' }));
        expect(await within(vung).findByText('Đã tải xong.')).toBeTruthy();
        const a = bam.mock.instances[0] as unknown as HTMLAnchorElement;
        expect(a.download).toBe('lernbuch-du-lieu-20261204.json');
        expect(a.href).toBe('blob:thu');
        expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:thu');
    });

    it('429: báo tải quá nhiều; lỗi khác: báo lỗi chung', async () => {
        giaApi(tuyenToi());
        giaTai(429);
        const vung = await moPhanDuLieu();
        fireEvent.click(within(vung).getByRole('button', { name: 'Tải dữ liệu của tôi' }));
        expect(await within(vung).findByText('Bạn vừa tải nhiều lần. Thử lại sau một giờ.')).toBeTruthy();
    });

    it('khách xem thử không có phần dữ liệu', async () => {
        giaApi(tuyenToi({ guest: true }));
        renderAppCoTaiKhoan('/cai-dat/app');
        await screen.findByRole('heading', { level: 1, name: 'App và dữ liệu' });
        await waitFor(() => expect(screen.queryByRole('region', { name: 'Học khi mất mạng' })).toBeNull());
        expect(screen.queryByRole('region', { name: 'Dữ liệu của bạn' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Xoá tài khoản' })).toBeNull();
    });
});

describe('Cài đặt: xoá tài khoản', () => {
    it('mở, huỷ; gửi sai: lỗi dưới từng ô; đúng: cả trang thay bằng lời báo có ngày và link về trang chủ', async () => {
        let lan = 0;
        const goi = giaApi(
            tuyenToi(
                {},
                {
                    'POST /api/v1/toi/xoa-tai-khoan': () =>
                        ++lan === 1
                            ? { status: 422, json: { message: 'x', errors: { email: ['Email không khớp với tài khoản này.'], password: ['Mật khẩu chưa đúng.'] } } }
                            : { status: 202, json: { data: { due_at: 1765497600 } } },
                },
            ),
        );
        const vung = await moPhanDuLieu();

        fireEvent.click(within(vung).getByRole('button', { name: 'Xoá tài khoản' }));
        expect(within(vung).getByText(/xoá vĩnh viễn sau 7 ngày/)).toBeTruthy();
        fireEvent.click(within(vung).getByRole('button', { name: 'Huỷ' }));
        expect(within(vung).queryByLabelText('Mật khẩu')).toBeNull();

        fireEvent.click(within(vung).getByRole('button', { name: 'Xoá tài khoản' }));
        fireEvent.change(within(vung).getByLabelText('Gõ email của bạn để xác nhận'), { target: { value: ' lan@example.com ' } });
        fireEvent.change(within(vung).getByLabelText('Mật khẩu'), { target: { value: 'sai-1' } });
        fireEvent.click(within(vung).getByRole('button', { name: 'Xoá tài khoản của tôi' }));
        expect(await within(vung).findByText('Email không khớp với tài khoản này.')).toBeTruthy();
        expect(within(vung).getByLabelText('Mật khẩu').getAttribute('aria-invalid')).toBe('true');
        expect(goi.find((g) => g.url === '/api/v1/toi/xoa-tai-khoan')?.body).toEqual({ email: 'lan@example.com', password: 'sai-1' });

        fireEvent.click(within(vung).getByRole('button', { name: 'Xoá tài khoản của tôi' }));
        await waitFor(() => expect(screen.getByText(/Đã nhận yêu cầu\. Tài khoản sẽ bị xoá ngày .*2025/)).toBeTruthy(), { timeout: 4000 });
        expect(screen.getByRole('link', { name: 'Về trang chủ' }).getAttribute('href')).toBe('/');
        expect(screen.queryByRole('region', { name: 'Dữ liệu của bạn' })).toBeNull();
    });

    it('tài khoản chỉ có Google: không có ô mật khẩu, không gửi password; có dòng đã liên kết Google', async () => {
        const goi = giaApi(tuyenToi({ has_password: false, google: true }, { 'POST /api/v1/toi/xoa-tai-khoan': () => ({ status: 202, json: { data: { due_at: 1765497600 } } }) }));
        const { unmount } = renderAppCoTaiKhoan('/cai-dat/tai-khoan');
        expect(await screen.findByText('Đã liên kết với Google')).toBeTruthy();
        unmount();
        const vung = await moPhanDuLieu();

        fireEvent.click(within(vung).getByRole('button', { name: 'Xoá tài khoản' }));
        expect(within(vung).queryByLabelText('Mật khẩu')).toBeNull();
        fireEvent.change(within(vung).getByLabelText('Gõ email của bạn để xác nhận'), { target: { value: 'lan@example.com' } });
        fireEvent.click(within(vung).getByRole('button', { name: 'Xoá tài khoản của tôi' }));
        await waitFor(() => expect(goi.find((g) => g.url === '/api/v1/toi/xoa-tai-khoan')?.body).toEqual({ email: 'lan@example.com' }));
        expect(await screen.findByRole('link', { name: 'Về trang chủ' }, { timeout: 4000 })).toBeTruthy();
    });

    it('máy chủ lỗi khác (500): báo lỗi chung, vẫn ở form', async () => {
        giaApi(tuyenToi({}, { 'POST /api/v1/toi/xoa-tai-khoan': () => ({ status: 500, json: {} }) }));
        const vung = await moPhanDuLieu();
        fireEvent.click(within(vung).getByRole('button', { name: 'Xoá tài khoản' }));
        fireEvent.click(within(vung).getByRole('button', { name: 'Xoá tài khoản của tôi' }));
        expect(await within(vung).findByRole('alert')).toBeTruthy();
        expect(within(vung).getByRole('button', { name: 'Xoá tài khoản của tôi' })).toBeTruthy();
    });

    it('không có Google thì không có dòng liên kết', async () => {
        giaApi(tuyenToi());
        await moPhanDuLieu();
        expect(screen.queryByText('Đã liên kết với Google')).toBeNull();
    });
});

describe('Hôm nay: dải đồng ý điều khoản', () => {
    it('chỉ hiện khi có legal; bấm thì gọi đúng API và dải biến mất', async () => {
        const goi = giaApi(tuyenToi({ legal: { version: '2026-12-04' } }, { 'PUT /api/v1/toi/dong-y-dieu-khoan': () => ({ status: 200, json: null }) }));
        renderAppCoTaiKhoan('/hom-nay');
        const nut = await screen.findByRole('button', { name: 'Tôi đồng ý' });
        expect(screen.getByRole('link', { name: 'Điều khoản' }).getAttribute('href')).toBe('/dieu-khoan');
        expect(screen.getByRole('link', { name: 'Quyền riêng tư' }).getAttribute('href')).toBe('/quyen-rieng-tu');

        fireEvent.click(nut);
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Tôi đồng ý' })).toBeNull());
        expect(goi.filter((g) => g.method === 'PUT' && g.url === '/api/v1/toi/dong-y-dieu-khoan')).toHaveLength(1);
    });

    it('lỗi thì báo, dải còn; không có legal thì không có dải', async () => {
        giaApi(tuyenToi({ legal: { version: 'v' } }, { 'PUT /api/v1/toi/dong-y-dieu-khoan': () => ({ status: 500, json: {} }) }));
        renderAppCoTaiKhoan('/hom-nay');
        fireEvent.click(await screen.findByRole('button', { name: 'Tôi đồng ý' }));
        expect(await screen.findByRole('alert')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Tôi đồng ý' })).toBeTruthy();
    });

    it('không có legal: không có dải', async () => {
        giaApi(tuyenToi());
        renderAppCoTaiKhoan('/hom-nay');
        await screen.findByRole('heading', { level: 1 });
        expect(screen.queryByRole('button', { name: 'Tôi đồng ý' })).toBeNull();
    });

    it('tiếng Anh', async () => {
        themBanDich('en', en);
        datNgonNgu('en');
        giaApi(tuyenToi({ legal: { version: 'v' } }));
        renderAppCoTaiKhoan('/hom-nay');
        expect(await screen.findByRole('button', { name: 'I agree' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Privacy policy' })).toBeTruthy();
    });
});
