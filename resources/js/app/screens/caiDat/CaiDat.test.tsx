import 'fake-indexeddb/auto';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from '../../App';
import { trang } from '../../i18n';
import { datThuMucGiong } from '../../lib/giongDoc';
import { cacLuot, datLaiChoTest, themLuot } from '../../lib/hangCho';
import { MAN_RONG, MAY_TOI } from '../../lib/khopMan';
import { batRung } from '../../lib/rung';
import { quenDaTai } from '../../lib/useApi';
import { KHO_API, cacGoi, datLaiOfflineChoTest, giuPhien, phamVi, phienDoCon, taiChuDe } from '../../lib/offline';
import { SETTINGS_KEY, StoreProvider } from '../../state/store';
import { giaApi, toiMau, type Tuyen } from '../../../test/fakeApi';
import { giaCaches } from '../../../test/fakeCaches';
import { toiBeta, toiFree } from '../../../test/goiGia';
import { phienMau, theHoc } from '../../../test/noiDungGia';
import { renderApp, renderAppCoTaiKhoan } from '../../../test/render';

const where = () => screen.getByTestId('duong-dan').textContent;
/** Một dòng trong danh sách nhóm. */
const dong = (ten: string) => screen.getByRole('link', { name: new RegExp(`^${ten}`) });
/** Nút quay lại danh sách nhóm (điện thoại). */
const ve = () => within(screen.getByRole('navigation', { name: 'Vị trí' })).getByRole('link', { name: 'Cài đặt' });
const cacDong = () => [...document.querySelectorAll('nav[aria-label="Các nhóm cài đặt"] a')].map((a) => a.textContent?.split(': ')[0]);

/** matchMedia giả: trả lời theo từng câu hỏi, đổi được giữa chừng. */
function manGia(ban: Record<string, boolean>) {
    const nghe = new Map<string, Set<() => void>>();
    vi.stubGlobal('matchMedia', (cau: string) => ({
        get matches() {
            return ban[cau] ?? false;
        },
        addEventListener: (_t: string, f: () => void) => void (nghe.get(cau) ?? nghe.set(cau, new Set()).get(cau)!).add(f),
        removeEventListener: (_t: string, f: () => void) => void nghe.get(cau)?.delete(f),
    }));
    return {
        doi: (cau: string, dung: boolean) => {
            ban[cau] = dung;
            nghe.get(cau)?.forEach((f) => f());
        },
    };
}

const saved = () => JSON.parse(window.localStorage.getItem(SETTINGS_KEY) ?? 'null');

/** Mở app như người dùng thật: cài đặt đọc từ localStorage (không truyền initial). */
function openReal(path: string) {
    return render(
        <StoreProvider>
            <MemoryRouter initialEntries={[path]}>
                <AppRoutes />
            </MemoryRouter>
        </StoreProvider>,
    );
}

describe('Cài đặt', () => {
    it('đổi giao diện tối: gắn data-theme lên html và lưu lại', () => {
        renderApp('/cai-dat/hien-thi');
        expect(screen.getByText('Cài đặt được lưu trên trình duyệt này.')).toBeTruthy();
        fireEvent.click(screen.getByRole('radio', { name: 'Tối' }));
        expect(document.documentElement.dataset.theme).toBe('dark');
        expect(saved().theme).toBe('dark');
    });

    it('cỡ chữ, số từ mới, thứ tiếng của nghĩa đều lưu; không còn mục Cành theo mùa (đợt 27), mùa đã lưu vẫn giữ', () => {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ season: 'winter' }));
        const { unmount } = openReal('/cai-dat/hien-thi');
        expect(screen.queryByText('Cành theo mùa ở Hôm nay')).toBeNull();
        fireEvent.click(screen.getByRole('radio', { name: 'Lớn' }));
        unmount();
        openReal('/cai-dat/viec-hoc');
        fireEvent.click(screen.getByRole('radio', { name: '30' }));
        fireEvent.click(screen.getByRole('checkbox', { name: 'Tiếng Trung' }));
        expect(document.documentElement.dataset.fontSize).toBe('lg');
        expect(document.documentElement.dataset.season).toBe('winter');
        expect(saved()).toMatchObject({ fontSize: 'lg', season: 'winter', newPerSession: 30, langs: { vi: true, en: true, zh: false } });
    });

    it('mở lại app thì dùng cài đặt đã lưu', () => {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ theme: 'dark', fontSize: 'sm', newPerSession: 50 }));
        const { unmount } = openReal('/cai-dat/hien-thi');
        expect((screen.getByRole('radio', { name: 'Tối' }) as HTMLInputElement).checked).toBe(true);
        expect((screen.getByRole('radio', { name: 'Nhỏ' }) as HTMLInputElement).checked).toBe(true);
        unmount();
        openReal('/cai-dat/viec-hoc');
        expect((screen.getByRole('radio', { name: '50' }) as HTMLInputElement).checked).toBe(true);
        expect(document.documentElement.dataset.theme).toBe('dark');
    });

    it('dữ liệu lưu bị hỏng thì dùng mặc định, không vỡ trang', () => {
        window.localStorage.setItem(SETTINGS_KEY, '{không phải JSON');
        openReal('/cai-dat/hien-thi');
        expect((screen.getByRole('radio', { name: 'Sáng' }) as HTMLInputElement).checked).toBe(true);
        expect((screen.getByRole('radio', { name: 'Vừa' }) as HTMLInputElement).checked).toBe(true);
    });

    it('giá trị lạ trong dữ liệu lưu bị bỏ, giá trị đúng giữ lại', () => {
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ theme: 'tim', fontSize: 'lg', newPerSession: 7, langs: { zh: false, en: 'co' } }));
        const { unmount } = openReal('/cai-dat/hien-thi');
        expect(document.documentElement.dataset.theme).toBe('light');
        expect((screen.getByRole('radio', { name: 'Lớn' }) as HTMLInputElement).checked).toBe(true);
        unmount();
        openReal('/cai-dat/viec-hoc');
        expect((screen.getByRole('radio', { name: '10' }) as HTMLInputElement).checked).toBe(true);
        expect((screen.getByRole('checkbox', { name: 'Tiếng Trung' }) as HTMLInputElement).checked).toBe(false);
        expect((screen.getByRole('checkbox', { name: 'Tiếng Anh' }) as HTMLInputElement).checked).toBe(true);
    });

    it('trình duyệt chặn lưu thì báo rõ, cài đặt vẫn đổi được trong lúc dùng', () => {
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new DOMException('Hết chỗ', 'QuotaExceededError');
        });
        renderApp('/cai-dat/hien-thi');
        expect(screen.getByRole('alert').textContent).toContain('Trình duyệt đang chặn lưu');
        fireEvent.click(screen.getByRole('radio', { name: 'Tối' }));
        expect(document.documentElement.dataset.theme).toBe('dark');
    });
});

// Đợt 27k: công tắc "Rung khi chạm" lưu trên từng máy
describe('Cài đặt: rung khi chạm', () => {
    afterEach(() => void Reflect.deleteProperty(navigator, 'vibrate'));

    it('máy rung được thì có công tắc, mặc định bật; tắt thì nhớ cho lần sau', () => {
        Object.defineProperty(navigator, 'vibrate', { value: vi.fn(), configurable: true });
        const { unmount } = renderApp('/cai-dat/hien-thi');
        const o = screen.getByRole('switch', { name: 'Rung khi chạm' }) as HTMLInputElement;
        expect(o.checked).toBe(true);
        fireEvent.click(o);
        expect(o.checked).toBe(false);
        expect(batRung()).toBe(false);
        unmount();
        renderApp('/cai-dat/hien-thi');
        expect((screen.getByRole('switch', { name: 'Rung khi chạm' }) as HTMLInputElement).checked).toBe(false);
    });

    it('máy không rung được (iPhone) thì không có công tắc', () => {
        Object.defineProperty(navigator, 'vibrate', { value: undefined, configurable: true });
        renderApp('/cai-dat/hien-thi');
        expect(screen.queryByText('Rung khi chạm')).toBeNull();
    });
});

describe('Cài đặt: phần tài khoản', () => {
    const phien = [
        { browser: 'Chrome', os: 'Windows', device_type: 'desktop', ip: '203.0.113.5', last_active_at: 1764201600, is_current: true },
        { browser: 'Safari', os: 'iOS', device_type: 'phone', ip: '198.51.100.7', last_active_at: 1764100000, is_current: false },
    ];

    function moi(tuyenThem: Parameters<typeof giaApi>[0] = {}, duong = '/cai-dat/tai-khoan') {
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiMau() } }),
            'GET /api/v1/toi/phien': () => ({ json: { data: phien, supported: true } }),
            'PUT /api/v1/toi/ho-so': (b) => ({ json: { data: toiMau({ course: { ...toiMau().course!, ...(b as object) } }) } }),
            ...tuyenThem,
        });
        renderAppCoTaiKhoan(duong);
        return goi;
    }

    it('chọn mục tiêu, cấp muốn đạt và trình độ cho AI: gửi lên tài khoản, báo đã lưu', async () => {
        const coAi = toiMau({ ai: { state: 'ready', consent_version: '2026-11', limit: 50, used: 0, reset_at: 1764262800 } });
        const goi = moi(
            { 'GET /api/v1/toi': () => ({ json: { data: coAi } }), 'PUT /api/v1/toi/ho-so': (b) => ({ json: { data: { ...coAi, course: { ...coAi.course!, ...(b as object) } } } }) },
            '/cai-dat/viec-hoc',
        );
        fireEvent.click(await screen.findByRole('radio', { name: 'Đi làm' }));
        expect(await screen.findByText('Đã lưu.')).toBeTruthy();
        // G3 tuần 5: cấp muốn đạt lưu vào target_level
        fireEvent.click(within(screen.getByRole('group', { name: 'Trình độ muốn đạt' })).getByRole('radio', { name: 'B1 · Trung cấp' }));
        // Đợt 27h: trình độ tự chọn chỉ có AI dùng nên nằm trong ô AI
        const trinhDo = within(screen.getByRole('region', { name: 'AI' })).getByRole('group', { name: 'AI giải thích theo trình độ' });
        fireEvent.click(within(trinhDo).getByRole('radio', { name: 'A2 · Sơ cấp' }));
        await vi.waitFor(() => expect(goi.filter((g) => g.method === 'PUT').map((g) => g.body)).toEqual([{ goal: 'work' }, { target_level: 3 }, { level: 2 }]));
    });

    it('lỗi: máy chủ từ chối mục tiêu thì báo lỗi của máy chủ thay cho Đã lưu', async () => {
        moi({ 'PUT /api/v1/toi/ho-so': () => ({ status: 422, json: { message: 'x', errors: { goal: ['Mục tiêu không hợp lệ.'] } } }) }, '/cai-dat/viec-hoc');
        fireEvent.click(await screen.findByRole('radio', { name: 'Đi làm' }));
        expect(await screen.findByText('Mục tiêu không hợp lệ.')).toBeTruthy();
        expect(screen.queryByText('Đã lưu.')).toBeNull();
    });

    it('tên để trống thì báo ngay, không gửi; máy chủ từ chối thì hiện lỗi của máy chủ', async () => {
        const goi = moi({ 'PUT /api/v1/toi/ho-so': () => ({ status: 422, json: { message: 'x', errors: { name: ['Tên không được dài quá 100 ký tự.'] } } }) });
        const o = await screen.findByLabelText('Tên của bạn');
        fireEvent.change(o, { target: { value: '   ' } });
        fireEvent.click(screen.getByRole('button', { name: 'Lưu tên' }));
        expect(await screen.findByText('Nhập tên của bạn.')).toBeTruthy();
        expect(o.getAttribute('aria-invalid')).toBe('true');
        expect(goi.some((g) => g.method === 'PUT')).toBe(false);

        fireEvent.change(o, { target: { value: 'Lan Anh' } });
        fireEvent.click(screen.getByRole('button', { name: 'Lưu tên' }));
        expect(await screen.findByText('Tên không được dài quá 100 ký tự.')).toBeTruthy();
    });

    it('xem thử (tài khoản khách chung): không có hồ sơ, máy đang đăng nhập, đăng xuất, nhắc học; mục tiêu vẫn chọn được', async () => {
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiMau({ guest: true, name: 'Khách xem thử' }) } }),
            'PUT /api/v1/toi/ho-so': () => ({ json: { data: toiMau({ guest: true }) } }),
        });
        renderAppCoTaiKhoan('/cai-dat');
        await waitFor(() => expect(cacDong()).toEqual(['Hiển thị', 'Việc học', 'Gói và tài khoản', 'App và dữ liệu', 'Trợ giúp']));
        expect(screen.queryByRole('button', { name: 'Đăng xuất' })).toBeNull();
        fireEvent.click(dong('Gói và tài khoản'));
        expect(await screen.findByText(/Bạn đang xem thử, không cần đăng nhập/)).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Lưu tên' })).toBeNull();
        expect(screen.queryByLabelText('Múi giờ')).toBeNull();
        expect(goi.some((g) => g.url.includes('/toi/phien') || g.url.includes('/nhac-hoc'))).toBe(false);

        fireEvent.click(ve());
        fireEvent.click(dong('Việc học'));
        fireEvent.click(await screen.findByRole('radio', { name: 'Đi làm' }));
        expect(await screen.findByText('Đã lưu.')).toBeTruthy();
        expect(screen.getByText('Cài đặt được lưu trên trình duyệt này.')).toBeTruthy();
        expect(screen.queryByRole('region', { name: 'Trình độ' })).toBeNull();
    });

    it('khách đủ tính năng (shared): vẫn là tài khoản chung nên không có hồ sơ, đăng xuất, nhắc học; có lời dặn dữ liệu dùng chung', async () => {
        const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ shared: true, name: 'Khách xem thử', streak: 2, streak_today: true }) } }) });
        renderAppCoTaiKhoan('/cai-dat');
        await waitFor(() => expect(cacDong()).toEqual(['Hiển thị', 'Việc học', 'Gói và tài khoản', 'App và dữ liệu', 'Trợ giúp']));
        expect(screen.queryByRole('button', { name: 'Đăng xuất' })).toBeNull();
        fireEvent.click(dong('Gói và tài khoản'));
        expect(await screen.findByText(/Bạn đang xem thử với đầy đủ tính năng, không cần đăng nhập.*đừng nhập thông tin riêng tư/)).toBeTruthy();
        expect(screen.queryByText(/^Bạn đang xem thử, không cần đăng nhập/)).toBeNull();
        expect(screen.queryByRole('button', { name: 'Lưu tên' })).toBeNull();
        expect(goi.some((g) => g.url.includes('/toi/phien') || g.url.includes('/nhac-hoc'))).toBe(false);
    });

    it('tài khoản thường: có hồ sơ ở nhóm Gói và tài khoản, nút đăng xuất ở cuối danh sách nhóm', async () => {
        moi({}, '/cai-dat');
        expect(await screen.findByRole('button', { name: 'Đăng xuất' })).toBeTruthy();
        fireEvent.click(dong('Gói và tài khoản'));
        expect(await screen.findByRole('button', { name: 'Lưu tên' })).toBeTruthy();
        expect(screen.queryByText(/Bạn đang xem thử/)).toBeNull();
    });

    it('danh sách máy đang đăng nhập: ghi rõ máy này; đăng xuất máy khác cần đúng mật khẩu', async () => {
        const goi = moi({
            'POST /api/v1/toi/phien/dang-xuat-may-khac': (b) =>
                (b as { password: string }).password === 'dung-mat-khau-1'
                    ? { json: { data: { remaining: 1 } } }
                    : { status: 422, json: { message: 'x', errors: { password: ['Mật khẩu không đúng.'] } } },
        });
        expect(await screen.findByText('Chrome trên Windows')).toBeTruthy();
        expect(screen.getByText('Máy này')).toBeTruthy();
        expect(screen.getByText('Safari trên iOS')).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: 'Đăng xuất các máy khác' }));
        const matKhau = screen.getByLabelText('Nhập mật khẩu để đăng xuất các máy khác');
        fireEvent.click(screen.getByRole('button', { name: 'Đăng xuất các máy khác' }));
        expect(await screen.findByText('Nhập mật khẩu của bạn.')).toBeTruthy();

        fireEvent.change(matKhau, { target: { value: 'sai-roi' } });
        fireEvent.click(screen.getByRole('button', { name: 'Đăng xuất các máy khác' }));
        expect(await screen.findByText('Mật khẩu không đúng.')).toBeTruthy();

        fireEvent.change(matKhau, { target: { value: 'dung-mat-khau-1' } });
        fireEvent.click(screen.getByRole('button', { name: 'Đăng xuất các máy khác' }));
        expect(await screen.findByText('Đã đăng xuất mọi máy khác.')).toBeTruthy();
        expect(goi.filter((g) => g.url === '/api/v1/toi/phien').length).toBe(2);
    });

    it('có nút đăng xuất gửi về trang đăng xuất của máy chủ', async () => {
        moi({}, '/cai-dat');
        const nut = await screen.findByRole('button', { name: 'Đăng xuất' });
        const form = nut.closest('form')!;
        expect(form.getAttribute('method')).toBe('post');
        expect(form.getAttribute('action')).toBe('/dang-xuat');
    });
});

describe('Cài đặt: cài app và đăng xuất trên máy học offline', () => {
    const toi = { 'GET /api/v1/toi': () => ({ json: { data: toiMau() } }), 'GET /api/v1/toi/phien': () => ({ json: { data: [], supported: true } }) };

    afterEach(async () => {
        datLaiOfflineChoTest();
        await datLaiChoTest();
    });

    it('đăng xuất: gửi nốt lượt chấm, dọn chủ đề đã tải, phiên dở và bản lưu trên máy, rồi mới gửi form', async () => {
        const gui = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => {});
        const kho = giaCaches();
        const goi = giaApi({
            ...toi,
            'GET /api/v1/hoc/tai/so': () => ({ json: { data: { topic: { slug: 'so', name: 'Số', collection: 'vocab' }, timezone: 'UTC', new_per_session: 10, saved_at: 1, cards: [theHoc(8)] } } }),
            'POST /api/v1/hoc/luot-cham': () => ({
                json: { data: { received: 1, duplicates: 0, skipped: [], coins: 0, too_fast: 0, cards: [], today: { reviewed: 1, goal: 20, coins: 0, streak: 1 } } },
            }),
        });
        await taiChuDe('so');
        await giuPhien(phienMau([theHoc(8)], { started_at: Math.floor(Date.now() / 1000) }), phamVi(null, false, 'flashcard'));
        await (await caches.open(KHO_API)).put('/api/v1/toi', new Response('{}'));
        await themLuot({ uid: '01JDTEST0000000000000000AB', card_id: 8, session_id: null, mode: 'flashcard', rating: 2, reviewed_at_ms: Date.now(), duration_ms: 3000 });
        renderAppCoTaiKhoan('/cai-dat');

        fireEvent.click(await screen.findByRole('button', { name: 'Đăng xuất' }));
        expect(screen.getByText('Đang gửi nốt kết quả học và xoá dữ liệu trên máy…')).toBeTruthy();
        await waitFor(() => expect(gui).toHaveBeenCalledTimes(1));
        expect(goi.filter((g) => g.url === '/api/v1/hoc/luot-cham')).toHaveLength(1);
        expect(await cacLuot()).toEqual([]);
        expect(await cacGoi()).toEqual([]);
        expect(await phienDoCon(phamVi(null, false, 'flashcard'), Math.floor(Date.now() / 1000), 'UTC')).toBeNull();
        expect(kho.has(KHO_API)).toBe(false);
    });

    it('không có mạng thì báo cần có mạng để đăng xuất, không gửi form', async () => {
        const gui = vi.spyOn(HTMLFormElement.prototype, 'submit').mockImplementation(() => {});
        giaApi(toi);
        renderAppCoTaiKhoan('/cai-dat');
        const nut = await screen.findByRole('button', { name: 'Đăng xuất' });
        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
        fireEvent.click(nut);
        expect(screen.getByText('Cần có mạng để đăng xuất.')).toBeTruthy();
        expect(gui).not.toHaveBeenCalled();
    });

    it('cài app: trình duyệt cho cài thì có nút mở hộp cài; chưa cho thì hướng dẫn cài từ menu trình duyệt', async () => {
        giaApi(toi);
        renderAppCoTaiKhoan('/cai-dat/app');
        expect(await screen.findByRole('heading', { name: 'Cài app lên máy' })).toBeTruthy();
        expect(screen.getByText(/mở menu của trình duyệt và chọn “Cài đặt ứng dụng”/)).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Cài Lernbuch' })).toBeNull();

        const prompt = vi.fn(async () => {});
        const suKien = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt, userChoice: Promise.resolve({ outcome: 'accepted' }) });
        act(() => {
            window.dispatchEvent(suKien);
        });
        expect(suKien.defaultPrevented).toBe(true);
        fireEvent.click(await screen.findByRole('button', { name: 'Cài Lernbuch' }, { timeout: 5000 }));
        await waitFor(() => expect(prompt).toHaveBeenCalledTimes(1));
        // Đã đồng ý cài: không mở hộp cài lần nữa
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Cài Lernbuch' })).toBeNull());
    });
});

describe('Cài đặt: mục AI', () => {
    it('AI chưa mở cho tài khoản: không có mục AI', async () => {
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau() } }) });
        renderAppCoTaiKhoan('/cai-dat/viec-hoc');
        await screen.findByRole('heading', { name: 'Lịch học' });
        expect(screen.queryByRole('heading', { name: 'AI' })).toBeNull();
    });

    it('đã đồng ý: bấm Rút đồng ý thì gửi granted false rồi hiện câu chưa đồng ý', async () => {
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: { state: 'ready', consent_version: '2026-11', limit: 50, used: 0, reset_at: 1764262800 } }) } }),
            'PUT /api/v1/toi/dong-y-ai': () => ({ json: { data: toiMau({ ai: { state: 'need_consent', min_age: 18, consent_version: '2026-11' } }) } }),
        });
        renderAppCoTaiKhoan('/cai-dat/viec-hoc');
        expect(await screen.findByText('Bạn đã đồng ý gửi nội dung cho AI.')).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: 'Rút lại đồng ý' }));

        expect(await screen.findByText(/Bạn chưa đồng ý dùng AI/)).toBeTruthy();
        expect(goi.find((g) => g.url === '/api/v1/toi/dong-y-ai')?.body).toEqual({ granted: false, version: '2026-11' });
    });

    it('G5 việc lẻ 0: rút đồng ý gửi đúng phiên bản máy chủ đưa (gồm bậc)', async () => {
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: { state: 'ready', consent_version: '2026-12-paid', tier: 'paid', limit: 50, used: 0, reset_at: 1764262800 } }) } }),
            'PUT /api/v1/toi/dong-y-ai': () => ({ json: { data: toiMau({ ai: { state: 'need_consent', min_age: 18, consent_version: '2026-12-paid', tier: 'paid' } }) } }),
        });
        renderAppCoTaiKhoan('/cai-dat/viec-hoc');
        fireEvent.click(await screen.findByRole('button', { name: 'Rút lại đồng ý' }));

        expect(await screen.findByText(/Bạn chưa đồng ý dùng AI/)).toBeTruthy();
        expect(goi.find((g) => g.url === '/api/v1/toi/dong-y-ai')?.body).toEqual({ granted: false, version: '2026-12-paid' });
    });

    it('chưa khai ngày sinh hay chưa đủ tuổi: một câu giải thích, không có nút', async () => {
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: { state: 'need_birth_date', min_age: 18 } }) } }) });
        renderAppCoTaiKhoan('/cai-dat/viec-hoc');
        expect(await screen.findByText(/Bạn chưa khai ngày sinh/)).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Rút lại đồng ý' })).toBeNull();
    });
});

describe('Cài đặt: tiếng giao diện', () => {
    afterEach(() => {
        document.cookie = 'ngon_ngu=; path=/; max-age=0';
    });

    function moi(ketQua: { status?: number } = {}) {
        const kho = giaCaches();
        kho.set(KHO_API, new Map([['http://lernbuch.test/api/v1/chu-de', new Response('[]')]]));
        kho.set('lernbuch-audio-v1', new Map());
        const taiLai = vi.spyOn(trang, 'taiLai').mockImplementation(() => {});
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiMau() } }),
            'GET /api/v1/toi/phien': () => ({ json: { data: [], supported: true } }),
            'PUT /api/v1/toi/ho-so': () => (ketQua.status ? { status: ketQua.status, json: { message: 'x' } } : { json: { data: toiMau({ ui_locale: 'en' }) } }),
        });
        renderAppCoTaiKhoan('/cai-dat/hien-thi');
        return { kho, taiLai, goi };
    }

    it('nhóm đầu trang, tên tiếng viết bằng chính tiếng đó và có lang', async () => {
        moi();
        const nhom = await screen.findByRole('group', { name: 'Ngôn ngữ giao diện' });
        const en = screen.getByRole('radio', { name: 'English' });
        expect(nhom.contains(en)).toBe(true);
        expect(en.closest('label')?.querySelector('[lang="en"]')).toBeTruthy();
        expect((screen.getByRole('radio', { name: 'Tiếng Việt' }) as HTMLInputElement).checked).toBe(true);
        expect(document.querySelector('fieldset')?.textContent).toContain('Ngôn ngữ giao diện');
    });

    it('chọn English: lưu vào hồ sơ, ghi cookie, xoá bản API cũ (giữ âm thanh), rồi tải lại trang', async () => {
        const { kho, taiLai, goi } = moi();
        await screen.findByText(/được lưu trong tài khoản/);
        fireEvent.click(await screen.findByRole('radio', { name: 'English' }));
        await waitFor(() => expect(taiLai).toHaveBeenCalledTimes(1));
        expect(goi.filter((g) => g.method === 'PUT').map((g) => g.body)).toEqual([{ ui_locale: 'en' }]);
        expect(document.cookie).toContain('ngon_ngu=en');
        expect(kho.has(KHO_API)).toBe(false);
        expect(kho.has('lernbuch-audio-v1')).toBe(true);
    });

    it('máy chủ lỗi hoặc mất mạng: báo lỗi, không tải lại, không ghi cookie, vẫn chọn tiếng cũ', async () => {
        const { kho, taiLai } = moi({ status: 500 });
        await screen.findByText(/được lưu trong tài khoản/);
        fireEvent.click(await screen.findByRole('radio', { name: 'English' }));
        expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'Chưa đổi được ngôn ngữ. Kiểm tra mạng rồi thử lại.');
        expect(taiLai).not.toHaveBeenCalled();
        expect(document.cookie).not.toContain('ngon_ngu=en');
        expect(kho.has(KHO_API)).toBe(true);
        expect((screen.getByRole('radio', { name: 'Tiếng Việt' }) as HTMLInputElement).checked).toBe(true);
    });

    it('chưa đăng nhập: không gọi máy chủ, chỉ ghi cookie rồi tải lại; chọn lại tiếng đang dùng thì không làm gì', async () => {
        const taiLai = vi.spyOn(trang, 'taiLai').mockImplementation(() => {});
        const goi = giaApi({});
        renderApp('/cai-dat/hien-thi');
        fireEvent.click(screen.getByRole('radio', { name: 'Tiếng Việt' }));
        expect(taiLai).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('radio', { name: 'English' }));
        await waitFor(() => expect(taiLai).toHaveBeenCalledTimes(1));
        expect(goi.some((g) => g.method === 'PUT')).toBe(false);
        expect(document.cookie).toContain('ngon_ngu=en');
    });
});

describe('Cài đặt: phần Gói (G4 tuần 2)', () => {
    const mo = (toi: ReturnType<typeof toiMau>, duong = '/cai-dat/tai-khoan') => {
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toi } }), 'GET /api/v1/toi/phien': () => ({ json: { data: [], supported: true } }) });
        return renderAppCoTaiKhoan(duong);
    };

    it('Free: tên gói và link xem quyền lợi; phần Học khi mất mạng có dòng "thuộc gói Premium"', async () => {
        const { unmount } = mo(toiFree());
        const phan = await screen.findByRole('region', { name: 'Gói' });
        expect(within(phan).getByText('Free')).toBeTruthy();
        expect(within(phan).getByRole('link', { name: 'Xem quyền lợi của gói' }).getAttribute('href')).toBe('/goi');
        unmount();
        mo(toiFree(), '/cai-dat/app');
        expect(await screen.findByText(/Tính năng tải về máy thuộc gói Premium\./)).toBeTruthy();
    });

    it('công tắc bật: ghi "Miễn phí trong thời gian beta", không có dòng tải về máy thuộc Premium', async () => {
        const { unmount } = mo(toiBeta());
        const phan = await screen.findByRole('region', { name: 'Gói' });
        expect(within(phan).getByText('Miễn phí trong thời gian beta')).toBeTruthy();
        unmount();
        mo(toiBeta(), '/cai-dat/app');
        await screen.findByRole('region', { name: 'Học khi mất mạng' });
        expect(screen.queryByText(/Tính năng tải về máy thuộc gói Premium\./)).toBeNull();
    });

    it('lỗi: bản lưu cũ thiếu plan thì không có phần Gói, vẫn có hồ sơ', async () => {
        mo(toiMau());
        await screen.findByRole('region', { name: 'Tài khoản' });
        expect(screen.queryByRole('region', { name: 'Gói' })).toBeNull();
    });
});

// Giao diện L, đợt 27h (docs/viec-giao-dien-l-dot-27.md mục 8): sáu nhóm; điện thoại là danh sách rồi tới nhóm, máy tính hai khung.
describe('Cài đặt: danh sách nhóm', () => {
    const NHAC = { time: '20:00', email: true, devices: 0, push_key: 'BAk', timezone: 'Asia/Ho_Chi_Minh' };
    const mo = (duong: string, { toi = toiFree(), nhac = NHAC }: { toi?: ReturnType<typeof toiMau>; nhac?: object } = {}) => {
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toi } }),
            'PUT /api/v1/toi/cai-dat': (b) => ({ json: { data: { ...toi.settings, ...(b as object) } } }),
            'GET /api/v1/nhac-hoc': () => ({ json: { data: nhac } }),
            'GET /api/v1/toi/phien': () => ({ json: { data: [], supported: true } }),
        });
        renderAppCoTaiKhoan(duong);
        return goi;
    };

    it('mỗi dòng ghi giá trị đang đặt; bấm vào thì mở nhóm, nút quay lại về danh sách', async () => {
        mo('/cai-dat', { toi: { ...toiFree(), settings: { ...toiMau().settings, theme: 'dark', font_size: 'lg', new_per_session: 0, daily_goal: 30 } } });
        await waitFor(() =>
            expect([...document.querySelectorAll('nav[aria-label="Các nhóm cài đặt"] a')].map((a) => a.textContent)).toEqual([
                'Hiển thị: Tiếng Việt · Tối · Chữ lớn',
                'Việc học: 30 thẻ mỗi ngày · mọi từ mới',
                'Nhắc học: 20:00 qua email',
                'Gói và tài khoản: Free · lan@example.com',
                'App và dữ liệu: Chưa tải gì về máy',
                'Trợ giúp: Câu hỏi thường gặp · Liên hệ',
            ]),
        );
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Cài đặt');
        fireEvent.click(dong('Việc học'));
        expect(where()).toBe('/cai-dat/viec-hoc');
        expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual(['Việc học']);
        expect(screen.getByRole('heading', { level: 2, name: 'Lịch học' })).toBeTruthy();
        expect(document.title).toBe('Việc học · Lernbuch');
        // Đúng một chỗ chọn số từ mới, kèm câu giải thích
        expect(screen.getAllByRole('group', { name: 'Từ mới mỗi lượt học' })).toHaveLength(1);
        expect(screen.getByText(/không tính thẻ cần ôn/)).toBeTruthy();
        fireEvent.click(ve());
        expect(where()).toBe('/cai-dat');
        expect(cacDong()).toHaveLength(6);
    });

    it('nhắc học: đang tắt, hay qua cả hai kênh', async () => {
        for (const [nhac, chu] of [
            [{ ...NHAC, time: null, email: false }, 'Nhắc học: Đang tắt'],
            [{ ...NHAC, devices: 2 }, 'Nhắc học: 20:00 qua email và thông báo'],
            [{ ...NHAC, email: false, devices: 1, time: '19:30' }, 'Nhắc học: 19:30 qua thông báo'],
        ] as const) {
            mo('/cai-dat', { nhac });
            await waitFor(() => expect(dong('Nhắc học').textContent).toBe(chu));
            cleanup();
            quenDaTai();
        }
    });

    it('lỗi: nhóm lạ trên địa chỉ thì về danh sách; mất mạng lúc mở thì chỉ còn nhóm nằm trên máy', async () => {
        mo('/cai-dat/khong-co');
        await waitFor(() => expect(where()).toBe('/cai-dat'));
        cleanup();
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
        renderAppCoTaiKhoan('/cai-dat/tai-khoan');
        await waitFor(() => expect(where()).toBe('/cai-dat'));
        expect(cacDong()).toEqual(['Hiển thị', 'Việc học', 'App và dữ liệu']);
        expect(screen.queryByRole('button', { name: 'Đăng xuất' })).toBeNull();
    });

    it('nhắc học không tải được: báo lỗi và có nút Thử lại', async () => {
        let lan = 0;
        giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiFree() } }),
            'GET /api/v1/nhac-hoc': () => (++lan === 1 ? { status: 500, json: null } : { json: { data: NHAC } }),
        });
        renderAppCoTaiKhoan('/cai-dat/nhac-hoc');
        fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
        expect(await screen.findByRole('switch', { name: 'Email tới lan@example.com' })).toBeTruthy();
    });

    describe('máy tính', () => {
        beforeEach(() => {
            document.documentElement.dataset.skin = 'l';
            manGia({ [MAN_RONG]: true });
            window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
        });
        afterEach(() => {
            delete document.documentElement.dataset.skin;
        });

        it('hai khung: /cai-dat mở sẵn Hiển thị; đổi nhóm thì danh sách, tiêu điểm giữ nguyên, khung phải lên đầu', async () => {
            mo('/cai-dat');
            await waitFor(() => expect(cacDong()).toHaveLength(6));
            expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Cài đặt');
            expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Hiển thị');
            expect(screen.getByRole('heading', { level: 3, name: 'Trợ năng' })).toBeTruthy();
            expect(dong('Hiển thị').getAttribute('aria-current')).toBe('page');
            // Chỉ đúng nhóm đang mở được đánh dấu; không có nút quay lại
            expect(screen.queryByRole('navigation', { name: 'Vị trí' })).toBeNull();

            const viecHoc = dong('Việc học');
            viecHoc.focus();
            fireEvent.click(viecHoc);
            expect(where()).toBe('/cai-dat/viec-hoc');
            expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Việc học');
            expect(dong('Việc học')).toBe(viecHoc);
            expect(document.activeElement).toBe(viecHoc);
            expect(document.querySelectorAll('nav[aria-label="Các nhóm cài đặt"] [aria-current]')).toHaveLength(1);
            expect(window.scrollTo).toHaveBeenLastCalledWith(0, 0);
            expect(document.querySelector('.lb-vao-phai, .lb-vao-mo')).toBeNull();
        });

        it('đăng xuất nằm dưới danh sách ở mọi nhóm', async () => {
            mo('/cai-dat/tro-giup');
            expect(await screen.findByRole('button', { name: 'Đăng xuất' })).toBeTruthy();
            expect(screen.getByRole('link', { name: 'Câu hỏi thường gặp' }).getAttribute('href')).toBe('/tro-giup');
            expect(screen.queryByText(/do máy tạo/)).toBeNull();
            // Chỗ ghi công duy nhất trong app (phiên âm từ Wiktionary): có cả khi chưa bật giọng Lernbuch
            expect(screen.getByRole('link', { name: 'Nguồn và giấy phép' }).getAttribute('href')).toBe('/vi/quellen');
        });

        it('web đã bật giọng Lernbuch: Trợ giúp nói rõ giọng đọc do máy tạo, dẫn tới trang nguồn', async () => {
            datThuMucGiong('/audio');
            mo('/cai-dat/tro-giup');
            expect(await screen.findByText(/Giọng đọc tiếng Đức trong app là giọng nhân tạo/)).toBeTruthy();
            expect(screen.getByRole('link', { name: 'Nguồn và giấy phép' }).getAttribute('href')).toBe('/vi/quellen');
        });
    });
});

describe('Cài đặt: giao diện theo máy', () => {
    it('chọn Theo máy: theo bản sáng tối của máy, đổi ngay khi máy đổi, gửi lên tài khoản là auto', async () => {
        const man = manGia({ [MAY_TOI]: true });
        const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau() } }), 'PUT /api/v1/toi/cai-dat': (b) => ({ json: { data: { ...toiMau().settings, ...(b as object) } } }) });
        renderAppCoTaiKhoan('/cai-dat/hien-thi');
        await screen.findByText(/được lưu trong tài khoản/);
        expect(document.documentElement.dataset.theme).toBe('light');
        fireEvent.click(screen.getByRole('radio', { name: 'Theo máy' }));
        expect(document.documentElement.dataset.theme).toBe('dark');
        expect(saved().theme).toBe('auto');
        act(() => man.doi(MAY_TOI, false));
        expect(document.documentElement.dataset.theme).toBe('light');
        await waitFor(() => expect(goi.filter((g) => g.method === 'PUT').map((g) => g.body)).toEqual([{ theme: 'auto' }]));
    });

    it('đã chọn Sáng hay Tối thì không theo máy', () => {
        manGia({ [MAY_TOI]: true });
        window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({ theme: 'light' }));
        openReal('/cai-dat/hien-thi');
        expect(document.documentElement.dataset.theme).toBe('light');
    });
});

describe('Cài đặt: trình độ của lộ trình', () => {
    const chuong = (code: string, level: number, locked = false) => ({ code, level, sublevel: null, title_de: code, title_en: null, title_vi: null, hours: 1, theme: null, routes: [], blocks: 4, ...(locked ? { locked } : {}) });
    const mo = (doi: Record<string, Tuyen> = {}, meta: object = {}) => {
        const luu = { level: 1 };
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiMau() } }),
            'GET /api/v1/khoa-hoc': () => ({
                json: { data: { chapters: [chuong('K01', 1), chuong('K13', 2), chuong('K25', 3, true)], routes: [] }, meta: { done: {}, next: null, level: luu.level, levels: [1, 2, 3], ...meta } },
            }),
            'PUT /api/v1/khoa-hoc/trinh-do': (b) => {
                luu.level = (b as { level: number }).level;
                return { json: { data: { level: luu.level, next: null } } };
            },
            ...doi,
        });
        renderAppCoTaiKhoan('/cai-dat/viec-hoc');
        return goi;
    };
    const o = () => screen.findByRole('region', { name: 'Trình độ' });

    it('hiện trình độ đang học; đổi trong phiếu thì lưu cho lộ trình', async () => {
        const goi = mo();
        expect((await o()).textContent).toContain('Người mới bắt đầu');
        expect(within(await o()).getByRole('link', { name: 'Kiểm tra trình độ' }).getAttribute('href')).toBe('/khoa-hoc/xep-trinh-do');
        fireEvent.click(within(await o()).getByRole('button', { name: 'Đổi trình độ' }));
        const phieu = screen.getByRole('dialog', { name: 'Trình độ' });
        expect(within(phieu).getAllByRole('button', { name: /^[ABC]\d/ }).map((b) => b.textContent)).toEqual(['A1Đang học', 'A21 chương', 'B1Premium']);
        fireEvent.click(within(phieu).getByRole('button', { name: /^A2/ }));
        await waitFor(async () => expect((await o()).textContent).toContain('Sơ cấp'));
        expect(goi.filter((g) => g.method === 'PUT').map((g) => [g.url, g.body])).toEqual([['/api/v1/khoa-hoc/trinh-do', { level: 2 }]]);
    });

    it('lỗi: máy chủ không lưu được thì báo, trình độ vẫn như cũ', async () => {
        mo({ 'PUT /api/v1/khoa-hoc/trinh-do': () => ({ status: 500, json: { message: '' } }) });
        fireEvent.click(within(await o()).getByRole('button', { name: 'Đổi trình độ' }));
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^A2/ }));
        expect((await within(await o()).findByRole('alert')).textContent).toBe('Chưa lưu được. Thử lại sau.');
        expect((await o()).textContent).toContain('Người mới bắt đầu');
    });

    it('chưa có lộ trình thì không có ô này', async () => {
        mo({ 'GET /api/v1/khoa-hoc': () => ({ json: { data: { chapters: [], routes: [] }, meta: { done: {}, next: null, level: null, levels: [] } } }) });
        await screen.findByRole('region', { name: 'Lịch học' });
        expect(screen.queryByRole('region', { name: 'Trình độ' })).toBeNull();
    });
});
