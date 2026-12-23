// G4 tuần 2: dấu khoá ở danh sách, ChonCheDo theo gói, khối "thuộc gói Premium" khi mở nội dung khoá.
import 'fake-indexeddb/auto';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { ChonCheDo } from '../components/ChonCheDo';
import { StoreProvider } from '../state/store';
import { TaiKhoanProvider } from '../state/taiKhoan';
import { giaApi } from '../../test/fakeApi';
import { toiFree, toiPremium } from '../../test/goiGia';
import { renderAppCoTaiKhoan } from '../../test/render';

const bai = (id: number, title: string, doi = {}) => ({ id, title, kind: 'story', level: 'A1', words: 68, questions: 3, read: false, quiz: null, ...doi });

describe('Dấu khoá ở danh sách', () => {
    it('danh sách Đọc: mục locked có dấu khoá, mục thường không; link không đổi', async () => {
        giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiFree() } }),
            'GET /api/v1/doc': () => ({ json: { data: [bai(1, 'Im Supermarkt'), bai(2, 'Neue Fahrradwege', { locked: true })] } }),
        });
        renderAppCoTaiKhoan('/doc');
        const mo = await screen.findByRole('link', { name: /^Im Supermarkt/ });
        expect(mo.getAttribute('href')).toBe('/doc/1');
        const khoa = screen.getByRole('link', { name: /^Neue Fahrradwege.*Thuộc gói Premium$/ });
        expect(khoa.getAttribute('href')).toBe('/doc/2');
        expect(within(mo.closest('li') as HTMLElement).queryByText(/Thuộc gói Premium/)).toBeNull();
        expect((khoa.closest('li') as HTMLElement).querySelector('.lucide-lock')).toBeTruthy();
        expect((mo.closest('li') as HTMLElement).querySelector('.lucide-lock')).toBeNull();
    });

    it('lỗi: không có cờ locked thì không có dấu khoá nào', async () => {
        giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiFree() } }),
            'GET /api/v1/doc': () => ({ json: { data: [bai(1, 'Im Supermarkt'), bai(2, 'Neue Fahrradwege')] } }),
        });
        renderAppCoTaiKhoan('/doc');
        const link = await screen.findByRole('link', { name: /^Neue Fahrradwege/ });
        expect(screen.queryByText(/Thuộc gói Premium/)).toBeNull();
        expect((link.closest('ul') as HTMLElement).querySelector('.lucide-lock')).toBeNull();
    });
});

describe('ChonCheDo theo gói', () => {
    const mo = async (toi: ReturnType<typeof toiFree>) => {
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toi } }) });
        render(
            <StoreProvider>
                <TaiKhoanProvider>
                    <MemoryRouter>
                        <ChonCheDo chuDe="so-dem" nhan="Chế độ học" />
                    </MemoryRouter>
                </TaiKhoanProvider>
            </StoreProvider>,
        );
        await vi.waitFor(() => expect(vi.mocked(fetch)).toHaveBeenCalled());
    };
    const khoa = () =>
        within(screen.getByRole('navigation', { name: 'Chế độ học' }))
            .getAllByRole('listitem')
            .filter((li) => li.textContent?.includes('Thuộc gói Premium'))
            .map((li) => li.querySelector('a')?.getAttribute('href') ?? '');

    it('Free: dấu khoá ở listening, mixed, sentence; quiz không; link vẫn giữ', async () => {
        await mo(toiFree());
        await vi.waitFor(() => expect(khoa()).toHaveLength(3));
        expect(khoa().map((h) => /listening|mixed|sentence/.test(h))).toEqual([true, true, true]);
        expect(khoa().some((h) => h.includes('quiz'))).toBe(false);
    });

    it('lỗi: Premium thì không có dấu khoá', async () => {
        await mo(toiPremium());
        await screen.findAllByRole('link');
        await new Promise((r) => setTimeout(r, 20));
        expect(khoa()).toEqual([]);
    });
});

describe('Mở nội dung khoá: API trả 403 can_goi', () => {
    it.each([
        ['/chu-de/so-dem', 'topic', 'Chủ đề này thuộc gói Premium.'],
        ['/ngu-phap/perfekt', 'grammar', 'Bài ngữ pháp này thuộc gói Premium.'],
        ['/bai-tap/lam?bo=artikel', 'exercise', 'Bộ bài tập này thuộc gói Premium.'],
        ['/doc/1', 'read', 'Bài đọc này thuộc gói Premium.'],
        ['/nghe/1', 'listen', 'Bài nghe này thuộc gói Premium.'],
        ['/nghe/1/loi-thoai', 'listen', 'Bài nghe này thuộc gói Premium.'],
        ['/viet/1', 'write', 'Đề viết này thuộc gói Premium.'],
        ['/noi/1', 'speak', 'Đề nói này thuộc gói Premium.'],
        ['/de-luyen/1', 'exam', 'Đề luyện này thuộc gói Premium.'],
        ['/lo-trinh/1', 'module', 'Module này thuộc gói Premium.'],
        ['/hoc?chu-de=so-dem&che-do=listening', 'mode', 'Chế độ học này thuộc gói Premium.'],
    ])('%s: hiện khối CanGoi đúng kind, có link tới màn Gói', async (duong, kind, cau) => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async (url: string) => {
                const u = new URL(url, 'http://lernbuch.test');
                const kq = u.pathname === '/api/v1/toi' ? { status: 200, json: { data: toiFree() } } : { status: 403, json: { code: 'can_goi', kind, need: 'premium', message: '' } };
                return new Response(JSON.stringify(kq.json), { status: kq.status, headers: { 'Content-Type': 'application/json' } });
            }),
        );
        renderAppCoTaiKhoan(duong);
        expect(await screen.findByText(cau)).toBeTruthy();
        expect(screen.getAllByRole('link', { name: 'Xem gói Premium' })[0].getAttribute('href')).toBe(`/goi?vi=${kind}`);
        expect(screen.queryByRole('button', { name: 'Thử lại' })).toBeNull();
    });
});

// Giao diện L, đợt 17a: khối khoá có ảnh, giá mỗi tháng thấp nhất của các kỳ đang bán, nút chính tới màn Gói.
describe('CanGoi: giá mỗi tháng', () => {
    const goiBan = (code: string, price: number, n: number) => ({ code, name: code, price, compare_at_price: null, period_unit: 'month', period_count: n, trial_days: 0 });
    const moVoi = (goi: { status: number; json: unknown }, kind = 'read') => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async (url: string) => {
                const u = new URL(url, 'http://lernbuch.test');
                const kq =
                    u.pathname === '/api/v1/toi'
                        ? { status: 200, json: { data: toiFree() } }
                        : u.pathname === '/api/v1/goi'
                          ? goi
                          : { status: 403, json: { code: 'can_goi', kind, need: 'premium', message: '' } };
                return new Response(JSON.stringify(kq.json), { status: kq.status, headers: { 'Content-Type': 'application/json' } });
            }),
        );
        renderAppCoTaiKhoan('/doc/1');
    };

    it('có kỳ đang bán: "Từ n đ mỗi tháng" theo kỳ rẻ nhất mỗi tháng', async () => {
        moVoi({ status: 200, json: { data: { offers: [goiBan('p1', 99000, 1), goiBan('p12', 899000, 12)] } } });
        expect(await screen.findByText('Từ 75.000 đ mỗi tháng')).toBeTruthy();
        expect(screen.getByText('Bài đọc này thuộc gói Premium.')).toBeTruthy();
    });

    it('lỗi: chưa bán (offers rỗng) hay GET goi lỗi thì không có dòng giá, vẫn có nút tới màn Gói', async () => {
        moVoi({ status: 200, json: { data: { offers: [] } } });
        expect(await screen.findByText('Bài đọc này thuộc gói Premium.')).toBeTruthy();
        expect(document.querySelector('[data-gia-thang]')).toBeNull();
        cleanup();
        moVoi({ status: 500, json: { code: 'loi', message: '' } }, 'zzz');
        expect(await screen.findByText('Nội dung này thuộc gói Premium.')).toBeTruthy();
        expect(document.querySelector('[data-gia-thang]')).toBeNull();
        expect(screen.getAllByRole('link', { name: 'Xem gói Premium' })[0].getAttribute('href')).toBe('/goi?vi=');
    });
});
