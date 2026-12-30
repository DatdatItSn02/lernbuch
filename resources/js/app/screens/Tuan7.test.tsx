import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi, toiMau, type Tuyen } from '../../test/fakeApi';
import { homNayMau } from '../../test/noiDungGia';
import { caiPushGia, goPushGia } from '../../test/pushGia';
import { renderAppCoTaiKhoan, renderWith } from '../../test/render';
import { datNgonNgu, themBanDich } from '../i18n';
import { en } from '../i18n/en';
import { datLaiChoTest } from '../lib/hangCho';
import type { HomNayData } from '../lib/hoc';
import type { NhacHocApi } from '../lib/nhacHoc';
import type { ThanhTich as DuLieu } from '../lib/thanhTich';
import { defaultSettings, sanitizeSettings } from '../state/store';
import { khacNhau } from '../state/taiKhoan';
import { HomNay } from './HomNay';

// Đợt 11: xu đang ẩn (lib/xu.ts); file này kiểm nhánh bật để bật lại vẫn đúng
vi.mock('../lib/xu', () => ({ HIEN_XU: true }));
// Đợt 27: huy hiệu đang ẩn (lib/huyHieu.ts); cũng kiểm nhánh bật ở đây
vi.mock('../lib/huyHieu', () => ({ HIEN_HUY_HIEU: true }));

// G3 tuần 7, mục tự kiểm 12 đến 14: mục tiêu ngày, Hôm nay, trang Thành tích, nhắc học ở Cài đặt.

beforeEach(async () => {
    await datLaiChoTest();
});

afterEach(async () => {
    goPushGia();
    datNgonNgu('vi');
    themBanDich('en', {});
    await datLaiChoTest();
});

const toi = (doi = {}): Record<string, Tuyen> => ({
    'GET /api/v1/toi': () => ({ json: { data: toiMau(doi) } }),
    'PUT /api/v1/toi/cai-dat': (b) => ({ json: { data: { ...toiMau().settings, ...(b as object) } } }),
});

describe('Mục tiêu ngày', () => {
    it('cài đặt: 5–500 thì giữ, lạ thì 20; khacNhau thấy đổi', () => {
        expect(sanitizeSettings({ dailyGoal: 15 }).dailyGoal).toBe(15);
        for (const sai of [4, 501, 12.5, '30', null]) expect(sanitizeSettings({ dailyGoal: sai }).dailyGoal).toBe(20);
        expect(khacNhau(defaultSettings, { ...defaultSettings, dailyGoal: 50 })).toEqual({ dailyGoal: 50 });
    });

    it('Cài đặt: chọn mục tiêu thì gửi daily_goal; giá trị lạ đang lưu vẫn có trong lựa chọn', async () => {
        const goi = giaApi({ ...toi({ settings: { ...toiMau().settings, daily_goal: 15 } }), 'GET /api/v1/nhac-hoc': () => ({ json: { data: NHAC } }) });
        renderAppCoTaiKhoan('/cai-dat/viec-hoc');
        const nhom = await screen.findByRole('group', { name: 'Mục tiêu mỗi ngày' });
        await waitFor(() => expect((within(nhom).getByRole('radio', { name: '15' }) as HTMLInputElement).checked).toBe(true));
        expect(within(nhom).getAllByRole('radio').map((r) => r.closest('label')!.textContent)).toEqual(['10', '15', '20', '30', '50', '100']);
        fireEvent.click(within(nhom).getByRole('radio', { name: '50' }));
        await waitFor(() => expect(goi.filter((g) => g.method === 'PUT' && g.url === '/api/v1/toi/cai-dat').map((g) => g.body)).toContainEqual({ daily_goal: 50 }));
    });
});

describe('Hôm nay: dòng của tuần 7', () => {
    const mo = (doi: Partial<HomNayData>) => {
        giaApi({ 'GET /api/v1/hom-nay': () => ({ json: { data: homNayMau(doi) } }) });
        renderWith(<HomNay />, '/hom-nay');
    };

    it('chuỗi và xu là liên kết tới Thành tích; chưa đạt mục tiêu thì không báo đạt; không có dòng tuần 7 nào', async () => {
        mo({});
        const link = await screen.findByRole('link', { name: /Chuỗi 5 ngày.*340 xu.*Xem thành tích/ });
        expect(link.getAttribute('href')).toBe('/thanh-tich');
        expect(screen.queryByText(/Đã đạt mục tiêu|Huy hiệu mới|đóng băng/)).toBeNull();
    });

    it('đạt mục tiêu, huy hiệu mới (tên theo mã), hôm qua đóng băng có dòng và chữ trong dải 14 ngày', async () => {
        const days = homNayMau().days.map((d, i) => (i === 9 ? { ...d, frozen: true as const } : d));
        mo({ reviewed_today: 20, goal: 20, badges_today: ['first_session', 'streak_7'], freezes: 1, days });
        expect(await screen.findByText('20/20 thẻ · Đã đạt mục tiêu hôm nay')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Huy hiệu mới: Bước đầu tiên, Một tuần trên đường' }).getAttribute('href')).toBe('/thanh-tich');
        expect(screen.getByText('Hôm qua chuỗi được giữ nhờ một lượt đóng băng.')).toBeTruthy();
        expect(within(screen.getByRole('tablist')).getAllByRole('tab')[9].textContent).toContain('(đóng băng)');
    });
});

const DL: DuLieu = {
    coins: { balance: 400, total: 900 },
    streak: { current: 5, longest: 12, freezes: 0, freeze_max: 2, freeze_price: 300 },
    badges: [
        { code: 'first_session', name: 'Bước đầu tiên', description: 'Học xong phiên đầu tiên', icon: 'seed', coins: 20, earned_at: 1764201600, have: 1, need: 1 },
        { code: 'streak_7', name: 'Một tuần trên đường', description: 'x', icon: 'sprout', coins: 50, earned_at: null, have: 5, need: 7 },
        { code: 'moi_la', name: 'Huy hiệu lạ', description: 'Mô tả từ máy chủ', icon: 'la', coins: 5, earned_at: null, have: 0, need: 3 },
    ],
    coin_log: [
        { amount: 20, reason: 'achievement', at: 1764201600 },
        { amount: -300, reason: 'streak_freeze', at: 1764201500 },
        { amount: 15, reason: 'study', at: 1764201400 },
    ],
};

describe('Trang Thành tích', () => {
    const mo = (dl: DuLieu, mua: Tuyen, doiToi = {}) => {
        const goi = giaApi({ ...toi(doiToi), 'GET /api/v1/thanh-tich': () => ({ json: { data: dl } }), 'POST /api/v1/thanh-tich/dong-bang': mua });
        renderAppCoTaiKhoan('/thanh-tich');
        return goi;
    };

    it('ba phần đủ số; huy hiệu đã nhận, chưa nhận có tiến độ; mã lạ dùng chữ của máy chủ; mua được thì cập nhật và báo', async () => {
        const sau: DuLieu = { ...DL, coins: { balance: 100, total: 900 }, streak: { ...DL.streak, freezes: 1 } };
        const goi = mo(DL, () => ({ json: { data: sau } }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Thành tích' })).toBeTruthy();
        expect(screen.getByText('Hiện tại: 5 ngày')).toBeTruthy();
        expect(screen.getByText('Dài nhất: 12 ngày')).toBeTruthy();
        expect(screen.getByText('Đang có 0/2 lượt')).toBeTruthy();
        expect(screen.getByText('Đang có 400 xu, đã nhận tổng cộng 900 xu.')).toBeTruthy();
        const so = within(screen.getByRole('region', { name: 'Xu' })).getAllByRole('listitem').map((li) => li.textContent);
        expect(so[0]).toMatch(/^Huy hiệu.*\+20$/);
        expect(so[1]).toMatch(/^Đóng băng chuỗi.*−300$/);
        const huy = within(screen.getByRole('region', { name: 'Huy hiệu' })).getAllByRole('listitem');
        expect(huy[0].textContent).toMatch(/Bước đầu tiên.*Hoàn thành buổi học đầu tiên.*Đã nhận.*\+20 xu/);
        expect(huy[1].textContent).toContain('5/7 · +50 xu');
        expect(huy[2].textContent).toContain('Huy hiệu lạ');
        expect(huy[2].textContent).toContain('Mô tả từ máy chủ');

        fireEvent.click(screen.getByRole('button', { name: 'Mua 1 lượt (300 xu)' }));
        expect(await screen.findByText('Đã mua một lượt đóng băng.')).toBeTruthy();
        expect(screen.getByText('Đang có 1/2 lượt')).toBeTruthy();
        expect(screen.getByText('Đang có 100 xu, đã nhận tổng cộng 900 xu.')).toBeTruthy();
        expect(goi.filter((g) => g.method === 'POST').map((g) => g.url)).toEqual(['/api/v1/thanh-tich/dong-bang']);
        // Còn 100 xu: nút tắt, có lý do
        expect((screen.getByRole('button', { name: 'Mua 1 lượt (300 xu)' }) as HTMLButtonElement).disabled).toBe(true);
        expect(screen.getByText('Chưa đủ xu.')).toBeTruthy();
    });

    it('đủ lượt thì nút tắt kèm lý do; máy chủ từ chối thì báo theo mã', async () => {
        mo({ ...DL, streak: { ...DL.streak, freezes: 2 } }, () => ({ status: 422, json: { code: 'dong_bang_day', message: '' } }));
        await screen.findByRole('heading', { level: 1, name: 'Thành tích' });
        expect((screen.getByRole('button', { name: 'Mua 1 lượt (300 xu)' }) as HTMLButtonElement).disabled).toBe(true);
        expect(screen.getByText('Bạn đã có đủ số lượt tối đa.')).toBeTruthy();
    });

    it('máy chủ báo thiếu xu: hiện câu lỗi', async () => {
        mo(DL, () => ({ status: 422, json: { code: 'khong_du_xu', message: '' } }));
        fireEvent.click(await screen.findByRole('button', { name: 'Mua 1 lượt (300 xu)' }));
        const bao = await screen.findByText('Chưa đủ xu.');
        expect(bao.getAttribute('role')).toBe('status');
    });

    it('khách xem thử: không có nút mua', async () => {
        mo(DL, () => ({ json: {} }), { guest: true });
        await screen.findByRole('heading', { level: 1, name: 'Thành tích' });
        await waitFor(() => expect(screen.queryByRole('button', { name: /Mua 1 lượt/ })).toBeNull());
    });

    it('tiếng Anh', async () => {
        themBanDich('en', en);
        datNgonNgu('en');
        mo(DL, () => ({ json: {} }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Achievements' })).toBeTruthy();
        expect(screen.getByText('First step')).toBeTruthy();
        expect(screen.getByRole('button', { name: 'Buy 1 freeze (300 coins)' })).toBeTruthy();
    });
});

const NHAC: NhacHocApi = { time: null, email: false, devices: 0, push_key: 'BAk', timezone: 'Asia/Ho_Chi_Minh' };

describe('Nhắc học ở Cài đặt', () => {
    const mo = (nhac: NhacHocApi = NHAC, doiToi = {}) => {
        const goi = giaApi({
            ...toi(doiToi),
            'GET /api/v1/nhac-hoc': () => ({ json: { data: nhac } }),
            'PUT /api/v1/nhac-hoc': (b) => ({ json: { data: { ...nhac, ...(b as object) } } }),
            'POST /api/v1/nhac-hoc/thiet-bi': () => ({ status: 201, json: { data: { ...nhac, devices: 1 } } }),
            'DELETE /api/v1/nhac-hoc/thiet-bi': () => ({ json: { data: nhac } }),
        });
        renderAppCoTaiKhoan('/cai-dat/nhac-hoc');
        return goi;
    };
    const put = (goi: ReturnType<typeof giaApi>) => goi.filter((g) => g.method === 'PUT' && g.url === '/api/v1/nhac-hoc').map((g) => g.body);

    it('bật email thì đặt 20:00 và hiện ô giờ; đổi giờ; tắt email (không có push) thì tắt hẳn', async () => {
        const goi = mo();
        const vung = await screen.findByRole('region', { name: 'Nhắc học' });
        expect(within(vung).queryByLabelText('Giờ nhắc')).toBeNull();
        fireEvent.click(within(vung).getByRole('switch', { name: `Email tới ${toiMau().email}` }));
        const gio = (await within(vung).findByLabelText('Giờ nhắc')) as HTMLSelectElement;
        expect(gio.value).toBe('20:00');
        expect(within(vung).getByText('Theo múi giờ Asia/Ho_Chi_Minh.')).toBeTruthy();
        fireEvent.change(gio, { target: { value: '19:30' } });
        fireEvent.click(within(vung).getByRole('switch', { name: `Email tới ${toiMau().email}` }));
        await waitFor(() => expect(put(goi)).toEqual([{ time: '20:00', email: true }, { time: '19:30', email: true }, { time: null, email: false }]));
    });

    it('bật thông báo trên máy này: đăng ký, gửi lên, đặt giờ; tắt thì gửi DELETE', async () => {
        caiPushGia();
        const goi = mo();
        const nut = await screen.findByRole<HTMLInputElement>('switch', { name: 'Thông báo trên máy này' });
        expect(nut.checked).toBe(false);
        fireEvent.click(nut);
        await waitFor(() => expect(nut.checked).toBe(true));
        expect(goi.filter((g) => g.method === 'POST').map((g) => g.url)).toEqual(['/api/v1/nhac-hoc/thiet-bi']);
        await waitFor(() => expect(put(goi)).toEqual([{ time: '20:00', email: false }]));
        fireEvent.click(nut);
        await waitFor(() => expect(nut.checked).toBe(false));
        expect(goi.filter((g) => g.method === 'DELETE')).toHaveLength(1);
    });

    it('bị chặn, không hỗ trợ: báo câu tương ứng, không đổi trạng thái', async () => {
        caiPushGia({ quyen: 'denied' });
        mo();
        const nut = await screen.findByRole<HTMLInputElement>('switch', { name: 'Thông báo trên máy này' });
        fireEvent.click(nut);
        expect(await screen.findByText(/Bạn đã chặn thông báo của trang này/)).toBeTruthy();
        expect(nut.checked).toBe(false);
    });

    it('trình duyệt không có push: báo cách dùng trên iPhone', async () => {
        mo();
        fireEvent.click(await screen.findByRole('switch', { name: 'Thông báo trên máy này' }));
        expect(await screen.findByText(/thêm Lernbuch vào Màn hình chính/)).toBeTruthy();
    });

    it('máy đã đăng ký từ trước: nút đang bật, gửi lại đăng ký một lần', async () => {
        caiPushGia({ coDangKy: true });
        const goi = mo({ ...NHAC, time: '07:00', devices: 1 });
        const nut = await screen.findByRole<HTMLInputElement>('switch', { name: 'Thông báo trên máy này' });
        await waitFor(() => expect(nut.checked).toBe(true));
        await waitFor(() => expect(goi.filter((g) => g.method === 'POST')).toHaveLength(1));
    });

    it('khách xem thử: không có khối Nhắc học', async () => {
        mo(NHAC, { guest: true });
        // Đợt 27h: nhóm Nhắc học không có với khách, mở thẳng địa chỉ thì về danh sách nhóm
        expect(await screen.findByRole('heading', { level: 1, name: 'Cài đặt' })).toBeTruthy();
        expect(screen.queryByRole('link', { name: /^Nhắc học/ })).toBeNull();
        expect(screen.queryByRole('region', { name: 'Nhắc học' })).toBeNull();
    });
});
