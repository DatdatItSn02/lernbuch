import 'fake-indexeddb/auto';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { giaApi, toiMau, type LanGoi, type Tuyen } from '../../test/fakeApi';
import { giaNoiDung, homNayMau, phienMau, soTayMau, theHoc, tuyenThe } from '../../test/noiDungGia';
import { renderAppCoTaiKhoan, renderWith } from '../../test/render';
import { datLaiChoTest } from '../lib/hangCho';
import type { HomNayData } from '../lib/hoc';
import type { CauSai as Cau } from '../lib/noiDung';
import { datLaiOfflineChoTest, lapPhienTrenMay } from '../lib/offline';
import { defaultSettings, initialState, StoreProvider, useStore } from '../state/store';
import { HomNay } from './HomNay';

// G3 tuần 5, mục tự kiểm 7 đến 9: trợ năng, lịch học, Hôm nay, sổ tay câu sai và tạm ngưng, tạm ngưng trên thẻ và trong phiên.

beforeEach(async () => {
    await datLaiChoTest();
    await datLaiOfflineChoTest();
});

afterEach(async () => {
    await datLaiChoTest();
    document.documentElement.removeAttribute('data-contrast');
    document.documentElement.removeAttribute('data-motion');
});

const toi = (doi = {}): Record<string, Tuyen> => ({
    'GET /api/v1/toi': () => ({ json: { data: toiMau(doi) } }),
    'PUT /api/v1/toi/cai-dat': (b) => ({ json: { data: { ...toiMau().settings, ...(b as object) } } }),
});

describe('Trợ năng và lịch học (Cài đặt)', () => {
    it('bật tương phản cao, giảm chuyển động: đặt thuộc tính trên html; tắt thì bỏ hẳn', () => {
        let doi: ReturnType<typeof useStore>['dispatch'] = () => {};
        function Bat() {
            doi = useStore().dispatch;
            return null;
        }
        render(
            <StoreProvider initial={initialState(defaultSettings)}>
                <Bat />
            </StoreProvider>,
        );
        const html = document.documentElement;
        expect(html.hasAttribute('data-contrast')).toBe(false);
        act(() => doi({ type: 'settings', patch: { highContrast: true, reducedMotion: true } }));
        expect([html.dataset.contrast, html.dataset.motion]).toEqual(['high', 'reduce']);
        act(() => doi({ type: 'settings', patch: { highContrast: false, reducedMotion: false } }));
        expect(html.hasAttribute('data-contrast') || html.hasAttribute('data-motion')).toBe(false);
    });

    it('Cài đặt: hai ô trợ năng; lịch học chọn ngày (không bỏ được ngày cuối) và giới hạn ôn, gửi lên tài khoản', async () => {
        const goi = giaApi(toi({ settings: { ...toiMau().settings, study_days: [1], review_limit: 0 } }));
        const { unmount } = renderAppCoTaiKhoan('/cai-dat/viec-hoc');
        const lich = await screen.findByRole('region', { name: 'Lịch học' });
        const ngay = within(lich).getAllByRole('checkbox');
        expect(ngay).toHaveLength(7);
        expect(ngay[0].getAttribute('aria-label')).toMatch(/Thứ Hai/i);
        await waitFor(() => expect((ngay[0] as HTMLInputElement).disabled).toBe(true));
        fireEvent.click(ngay[5]);
        fireEvent.click(within(within(lich).getByRole('group', { name: 'Số thẻ ôn tối đa mỗi ngày' })).getByRole('radio', { name: '100' }));
        await waitFor(() => expect(goi.filter((g) => g.method === 'PUT').map((g) => g.body)).toContainEqual({ study_days: [1, 6], review_limit: 100 }));
        // Đợt 27h: trợ năng ở nhóm Hiển thị, là công tắc
        unmount();
        renderAppCoTaiKhoan('/cai-dat/hien-thi');
        await screen.findByText(/được lưu trong tài khoản/);
        fireEvent.click(screen.getByRole('switch', { name: 'Tương phản cao' }));
        await waitFor(() => expect(goi.filter((g) => g.method === 'PUT').at(-1)?.body).toMatchObject({ high_contrast: true }));
        expect(document.documentElement.dataset.contrast).toBe('high');
    });

    it('khách xem thử: có trợ năng, không có lịch học', async () => {
        giaApi(toi({ guest: true }));
        const { unmount } = renderAppCoTaiKhoan('/cai-dat/hien-thi');
        expect(await screen.findByRole('switch', { name: 'Giảm chuyển động' })).toBeTruthy();
        unmount();
        renderAppCoTaiKhoan('/cai-dat/viec-hoc');
        await screen.findByRole('group', { name: 'Từ mới mỗi lượt học' });
        await screen.findByRole('region', { name: 'Mục tiêu học' });
        expect(screen.queryByRole('region', { name: 'Lịch học' })).toBeNull();
    });
});

describe('Hôm nay: dòng của tuần 5', () => {
    const mo = (doi: Partial<HomNayData>) => {
        giaApi({ 'GET /api/v1/hom-nay': () => ({ json: { data: homNayMau(doi) } }) });
        renderWith(<HomNay />, '/hom-nay');
    };

    it('người chưa đổi gì: không có dòng nào thêm', async () => {
        mo({});
        await screen.findByRole('heading', { level: 1, name: /^Hôm nay (có|đã)/ });
        expect(screen.queryByText(/ngày nghỉ|câu sai|tạm ngưng|Mục tiêu A/)).toBeNull();
    });

    it('ngày nghỉ, giới hạn ôn cắt số thẻ ôn ở tiêu đề và nút Học ngay, câu sai và thẻ ngưng có liên kết, mục tiêu cấp', async () => {
        mo({ due: 12, review_limit: 50, review_left: 5, rest_day: true, mistakes: 3, suspended: 2, target: { level: 2, learned: 120, total: 800 } });
        const h1 = await screen.findByRole('heading', { level: 1, name: /^Hôm nay (có|đã)/ });
        expect(h1.textContent).toContain('5 thẻ cần ôn');
        expect(screen.getByRole('link', { name: /Học ngay/ }).textContent).toContain('5 thẻ đến hạn');
        expect(screen.getByText(/Hôm nay là ngày nghỉ/)).toBeTruthy();
        expect(screen.getByText('Hôm nay còn ôn tối đa 5 thẻ; 7 thẻ để sang ngày sau.')).toBeTruthy();
        expect(screen.getByRole('link', { name: '3 câu sai cần ôn' }).getAttribute('href')).toBe('/so-tay?loc=cau-sai');
        expect(screen.getByRole('link', { name: '2 thẻ đang tạm ngưng' }).getAttribute('href')).toBe('/so-tay?loc=tam-ngung');
        expect(screen.getByText('Mục tiêu A2: đã học 120 / 800 từ')).toBeTruthy();
    });

    it('hết lượt ôn: dòng "đã ôn đủ"; ngày nghỉ trong dải 14 ngày có chữ nghỉ cho trình đọc', async () => {
        const days = homNayMau().days.map((d, i) => (i === 3 ? { ...d, rest: true as const } : d));
        mo({ due: 4, review_limit: 50, review_left: 0, days });
        await screen.findByRole('heading', { level: 1, name: /^Hôm nay (có|đã)/ });
        expect(screen.getByText('Đã ôn đủ 50 thẻ của hôm nay; 4 thẻ để sang ngày sau.')).toBeTruthy();
        expect(within(screen.getByRole('tablist')).getAllByRole('tab')[3].textContent).toContain('(nghỉ)');
    });
});

const CAU: Cau = {
    id: 7, kind: 'mc', prompt: '____ Tisch ist neu.', answer: 'Der', last_answer: 'Die', wrong_count: 2, last_at: 1764201600,
    explanation: 'Tisch là giống đực.', set: { slug: 'bt-LB3', title: 'Giống danh từ' }, lesson: { slug: 'g-A1-22', title: 'Mạo từ' },
};
const meta = (doi = {}) => ({ page: 1, per_page: 20, total: 3, pages: 1, counts: { all: 3, starred: 2, noted: 2, suspended: 1, mistakes: 1, ...doi } });

describe('Sổ tay: Câu sai và Tạm ngưng', () => {
    it('Câu sai: đề, câu trả lời, đáp án, giải thích, liên kết; Đã hiểu bỏ câu và có Hoàn tác', async () => {
        const goi = giaNoiDung({
            ...toi(),
            'GET /api/v1/so-tay': () => ({ json: { data: soTayMau(), meta: meta() } }),
            'GET /api/v1/so-tay/cau-sai': () => ({ json: { data: [CAU], meta: { page: 1, pages: 1, total: 1 } } }),
            'PUT /api/v1/bai-tap/cau/7/da-hieu': (b) => ({ json: { data: b } }),
        });
        renderAppCoTaiKhoan('/so-tay?loc=cau-sai');
        const vung = await screen.findByRole('region', { name: 'Câu sai trong sổ tay' });
        await within(vung).findByText('____ Tisch ist neu.');
        expect(within(vung).getByText('Die').getAttribute('lang')).toBe('de');
        expect(within(vung).getByText('Der')).toBeTruthy();
        expect(within(vung).getByText('Tisch là giống đực.')).toBeTruthy();
        expect(within(vung).getByText('Sai 2 lần')).toBeTruthy();
        // Đợt 27i: làm xong thì về lại đúng mục này
        expect(within(vung).getByRole('link', { name: 'Ôn các câu sai' }).getAttribute('href')).toBe('/bai-tap/lam?on=1&n=15&ve=%2Fso-tay%3Floc%3Dcau-sai');
        expect(within(vung).getByRole('link', { name: 'Làm lại bộ “Giống danh từ”' }).getAttribute('href')).toBe('/bai-tap/lam?bo=bt-LB3&ve=%2Fso-tay%3Floc%3Dcau-sai');
        expect(within(vung).getByRole('link', { name: 'Xem bài ngữ pháp' }).getAttribute('href')).toBe('/ngu-phap/g-A1-22');
        expect(screen.queryByRole('searchbox')).toBeNull();

        fireEvent.click(within(vung).getByRole('button', { name: 'Đã hiểu' }));
        await within(vung).findByText('Đã bỏ câu này khỏi sổ tay.');
        expect(within(vung).queryByText('____ Tisch ist neu.')).toBeNull();
        // Nút Đã hiểu biến mất thì tiêu điểm sang nút thay chỗ nó, và ngược lại
        const hoanTac = within(vung).getByRole('button', { name: 'Hoàn tác' });
        await waitFor(() => expect(document.activeElement).toBe(hoanTac));
        fireEvent.click(hoanTac);
        await waitFor(() => expect(goi.filter((g) => g.method === 'PUT').map((g) => g.body)).toEqual([{ dismissed: true }, { dismissed: false }]));
        await within(vung).findByText('____ Tisch ist neu.');
        await waitFor(() => expect(document.activeElement).toBe(within(vung).getByRole('button', { name: 'Đã hiểu' })));
    });

    it('Đã hiểu mà máy chủ lỗi: câu còn nguyên, báo ngay trong ô của câu', async () => {
        giaNoiDung({
            ...toi(),
            'GET /api/v1/so-tay': () => ({ json: { data: soTayMau(), meta: meta() } }),
            'GET /api/v1/so-tay/cau-sai': () => ({ json: { data: [CAU, { ...CAU, id: 8, prompt: 'Zweite Frage', wrong_count: 1 }], meta: { page: 1, pages: 1, total: 2 } } }),
            'PUT /api/v1/bai-tap/cau/7/da-hieu': () => ({ status: 500, json: {} }),
        });
        renderAppCoTaiKhoan('/so-tay?loc=cau-sai');
        const o = (await screen.findByText('____ Tisch ist neu.')).closest('li')!;
        // Sai một lần thì không ghi số lần
        expect(screen.getByText('Zweite Frage').closest('li')?.textContent).not.toContain('Sai 1 lần');
        fireEvent.click(within(o).getByRole('button', { name: 'Đã hiểu' }));
        expect(await within(o).findByRole('alert')).toBeTruthy();
        expect(within(o).getByText('____ Tisch ist neu.')).toBeTruthy();
    });

    it('Câu sai trống; khách xem thử không có nút Đã hiểu', async () => {
        giaNoiDung({
            ...toi({ guest: true }),
            'GET /api/v1/so-tay': () => ({ json: { data: [], meta: meta({ all: 0, starred: 0, noted: 0, suspended: 0 }) } }),
            'GET /api/v1/so-tay/cau-sai': () => ({ json: { data: [CAU], meta: { page: 1, pages: 1, total: 1 } } }),
        });
        renderAppCoTaiKhoan('/so-tay?loc=cau-sai');
        await screen.findByText('____ Tisch ist neu.');
        expect(screen.queryByRole('button', { name: 'Đã hiểu' })).toBeNull();
    });

    it('Tạm ngưng: dãy lọc hiện cả khi chỉ có thẻ ngưng; Học lại gọi API và báo', async () => {
        const goi = giaNoiDung({
            ...toi(),
            'GET /api/v1/so-tay': (_b, u) => ({
                json: { data: u.searchParams.get('loc') === 'tam-ngung' ? [{ ...soTayMau()[0], suspended: true }] : [], meta: meta({ all: 0, starred: 0, noted: 0, mistakes: 0 }) },
            }),
            [`PUT /api/v1/the/${soTayMau()[0].id}/tam-ngung`]: () => ({ json: { data: { suspended: false } } }),
        });
        renderAppCoTaiKhoan('/so-tay');
        const loc = await screen.findByRole('navigation', { name: 'Lọc sổ tay' });
        fireEvent.click(within(loc).getByRole('link', { name: 'Tạm ngưng (1)' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Học lại' }));
        await screen.findByText(/trở lại lịch ôn/);
        expect(goi.find((g) => g.method === 'PUT')?.body).toEqual({ suspended: false });
    });
});

describe('Tạm ngưng trên thẻ và trong phiên', () => {
    // Đợt 27f: nằm trong phiếu của nút ba chấm; đang ngưng thì thẻ có dòng "Đang tạm ngưng" kèm nút Học lại
    it('trang thẻ: tạm ngưng rồi học lại, có mô tả; lỗi thì báo', async () => {
        let lan = 0;
        giaNoiDung({
            ...toi(),
            ...tuyenThe(1),
            'PUT /api/v1/the/1/tam-ngung': (b) => (++lan === 3 ? { status: 500, json: {} } : { json: { data: b } }),
        });
        renderAppCoTaiKhoan('/tu/1');
        const moPhieu = async () => fireEvent.click(await screen.findByRole('button', { name: 'Thêm lựa chọn' }));
        await moPhieu();
        const nut = screen.getByRole('button', { name: /^Tạm ngưng thẻ này/ });
        expect(nut.textContent).toContain('không xuất hiện khi học');
        fireEvent.click(nut);
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        fireEvent.click(await screen.findByRole('button', { name: 'Học lại' }));
        await waitFor(() => expect(screen.queryByText('Đang tạm ngưng')).toBeNull());
        await moPhieu();
        fireEvent.click(screen.getByRole('button', { name: /^Tạm ngưng thẻ này/ }));
        expect(await screen.findByRole('alert')).toBeTruthy();
    });

    it('trang thẻ của khách xem thử: không có nút', async () => {
        giaNoiDung({ ...toi({ guest: true }), ...tuyenThe(1) });
        renderAppCoTaiKhoan('/tu/1');
        await screen.findByRole('heading', { level: 1 });
        expect(screen.queryByRole('button', { name: 'Thêm lựa chọn' })).toBeNull();
    });

    const moPhien = (ngung: Tuyen): LanGoi[] => {
        const goi = giaNoiDung({
            ...toi(),
            'POST /api/v1/hoc/phien': () => ({ status: 201, json: { data: phienMau([theHoc(10, 2), theHoc(8), theHoc(2, 1)]) } }),
            'GET /api/v1/hoc/con-lai': () => ({ json: { data: { review: 0, new: 0 } } }),
            'PUT /api/v1/the/10/tam-ngung': ngung,
        });
        renderAppCoTaiKhoan('/hoc');
        return goi;
    };

    it('phiên flashcard: Tạm ngưng thì sang thẻ kế, tổng giảm một, không gửi lượt chấm', async () => {
        const goi = moPhien(() => ({ json: { data: { suspended: true } } }));
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        expect(screen.getByText(/^\d+\/3$/)).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Tạm ngưng' }));
        await screen.findByRole('heading', { level: 1, name: 'zahlen' });
        expect(screen.getByText(/^\d+\/2$/)).toBeTruthy();
        expect(screen.getAllByRole('status')[0].textContent).toContain('Đã tạm ngưng');
        expect(goi.some((g) => g.url.includes('luot-cham'))).toBe(false);
    });

    it('phiên flashcard: máy chủ lỗi thì báo, thẻ ở lại (mất mạng thì ghi sau: Tuan9.test)', async () => {
        moPhien(() => ({ status: 503, json: {} }));
        await screen.findByRole('heading', { level: 1, name: 'die Zahl' });
        fireEvent.click(screen.getByRole('button', { name: 'Tạm ngưng' }));
        await waitFor(() => expect(screen.getAllByRole('status')[0].textContent).toContain('Chưa lưu được'));
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('die Zahl');
    });
});

describe('Gói tải về', () => {
    it('phiên lập trên máy bỏ thẻ tạm ngưng', () => {
        const ngung = { ...theHoc(10, 2), due_at: 1, suspended: true as const };
        const goi = [{ slug: 'x', timezone: 'UTC', new_per_session: 10, cards: [ngung, { ...theHoc(8, 1), due_at: 1 }, theHoc(2), { ...theHoc(9), suspended: true as const }] }];
        const p = lapPhienTrenMay(goi as never, { cheDo: 'flashcard', chiOn: false, now: 1_800_000_000 }, null);
        expect(p.cards.map((c) => c.id)).toEqual([8, 2]);
    });
});
