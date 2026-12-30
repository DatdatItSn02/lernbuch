import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi, toiMau, type Tuyen } from '../../test/fakeApi';
import { giaCaches } from '../../test/fakeCaches';
import { BAI_GIONG, CAU_LB3, DS_BAI_TAP } from '../../test/luyenTapGia';
import { giaNoiDung, homNayMau, theHoc, tuyenThe } from '../../test/noiDungGia';
import { renderApp, renderAppCoTaiKhoan } from '../../test/render';
import { CHO_KET_QUA } from '../lib/baiTap';
import { datLaiGhiSauChoTest, KHOA_GHI_SAU } from '../lib/ghiSau';
import { datLaiChoTest } from '../lib/hangCho';
import { cacGoi, datLaiOfflineChoTest, taiChuDe, type GoiChuDe } from '../lib/offline';
import { KHO_TAI, KHOA_CHUONG, urlBo } from '../lib/taiVe';
import { KHOA_TU_TAI } from '../state/store';

// G3 tuần 9, mục tự kiểm 12, 13, 14: làm bài từ bản đã tải, ghi sau trên màn hình, Cài đặt → Học khi mất mạng.

const matMang: Tuyen = () => {
    throw new TypeError('Failed to fetch');
};
const bao = () =>
    screen
        .queryAllByRole('status')
        .filter((e) => e.tagName !== 'OUTPUT')
        .map((e) => e.textContent)
        .join(' ');

beforeEach(async () => {
    datLaiOfflineChoTest();
    datLaiGhiSauChoTest();
    await datLaiChoTest();
    window.localStorage.clear();
});

afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    datLaiGhiSauChoTest();
    await datLaiChoTest();
});

async function datBo(slug: string, cau: unknown[]) {
    await (await caches.open(KHO_TAI)).put(urlBo(slug), new Response(JSON.stringify({ data: cau }), { headers: { 'Content-Type': 'application/json' } }));
}

describe('Làm bài khi mất mạng (mục 12)', () => {
    it('bộ đã tải: làm được, có dòng báo bản tải; kết quả vào hàng chờ', async () => {
        giaCaches();
        await datBo('bt-LB3', [CAU_LB3[1]]);
        const goi = giaApi({ 'GET /api/v1/bai-tap/phien': matMang, 'POST /api/v1/bai-tap/ket-qua': matMang, 'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }) });
        renderApp('/bai-tap/lam?bo=bt-LB3&n=3');
        expect(await screen.findByText('Đang mất mạng, bạn làm trên bản đã tải. Kết quả sẽ tự gửi khi có mạng.')).toBeTruthy();
        fireEvent.click(await screen.findByRole('button', { name: 'Xem đáp án' }));
        fireEvent.keyDown(window, { key: 'Enter' });
        fireEvent.click(await screen.findByRole('button', { name: 'Xem đáp án' }));
        fireEvent.keyDown(window, { key: 'Enter' });
        await waitFor(() => expect(JSON.parse(window.localStorage.getItem(CHO_KET_QUA) ?? '[]')).toHaveLength(1));
        expect(JSON.parse(window.localStorage.getItem(CHO_KET_QUA) ?? '[]')[0]).toMatchObject({ mode: 'set', set: 'bt-LB3', items: [{ id: 102, answer: '' }] });
        expect(goi.filter((g) => g.url.startsWith('/api/v1/bai-tap/phien'))).toHaveLength(1);
    });

    it('bộ chưa tải: báo lỗi kèm câu chỉ cách tải', async () => {
        giaCaches();
        giaApi({ 'GET /api/v1/bai-tap/phien': matMang });
        renderApp('/bai-tap/lam?bo=bt-chua&n=5');
        expect(await screen.findByText(/Bộ bài này chưa tải về máy/)).toBeTruthy();
        expect(screen.getByRole('alert')).toBeTruthy();
    });

    it('Ôn câu sai và Luyện nhanh không dùng bản tải; máy chủ lỗi (không phải mất mạng) cũng không', async () => {
        giaCaches();
        await datBo('bt-LB3', CAU_LB3);
        giaApi({ 'GET /api/v1/bai-tap/phien': matMang });
        const r = renderApp('/bai-tap/lam?on=1');
        expect(await screen.findByRole('alert')).toBeTruthy();
        expect(screen.queryByText(/bản đã tải|chưa tải về máy/)).toBeNull();
        r.unmount();

        const r2 = renderApp('/bai-tap/lam?n=5');
        expect(await screen.findByRole('alert')).toBeTruthy();
        expect(screen.queryByText(/bản đã tải|chưa tải về máy/)).toBeNull();
        r2.unmount();

        giaApi({ 'GET /api/v1/bai-tap/phien': () => ({ status: 500, json: {} }) });
        renderApp('/bai-tap/lam?bo=bt-LB3&n=5');
        expect(await screen.findByRole('alert')).toBeTruthy();
        expect(screen.queryByText(/bản đã tải|chưa tải về máy/)).toBeNull();
    });
});

describe('Ghi sau khi mất mạng (mục 13)', () => {
    const hang = () => JSON.parse(window.localStorage.getItem(KHOA_GHI_SAU) ?? '[]') as { duong: string; than: unknown }[];

    it('thẻ: đánh sao, tạm ngưng lúc mất mạng giữ trạng thái vừa bấm, không báo lỗi, vào hàng chờ', async () => {
        giaNoiDung({
            'GET /api/v1/toi': () => ({ json: { data: toiMau() } }),
            ...tuyenThe(1),
            'PUT /api/v1/the/1/so-tay': matMang,
            'PUT /api/v1/the/1/tam-ngung': matMang,
        });
        renderAppCoTaiKhoan('/tu/1');
        const sao = await screen.findByRole('button', { name: 'Đánh dấu sao' });
        fireEvent.click(sao);
        await waitFor(() => expect(hang().map((v) => v.duong)).toEqual(['/the/1/so-tay']));
        expect(sao.getAttribute('aria-pressed')).toBe('true');

        fireEvent.click(await screen.findByRole('button', { name: 'Thêm lựa chọn' }));
        fireEvent.click(screen.getByRole('button', { name: /^Tạm ngưng thẻ này/ }));
        expect(await screen.findByText('Đang tạm ngưng')).toBeTruthy();
        expect(hang().map((v) => v.than)).toEqual([{ starred: true }, { suspended: true }]);
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('ghi chú lúc mất mạng: hiện "Sẽ lưu khi có mạng.", không có nút Lưu lại', async () => {
        giaNoiDung({ ...tuyenThe(1), 'PUT /api/v1/the/1/so-tay': matMang });
        renderApp('/tu/1');
        await screen.findByRole('heading', { level: 1 });
        fireEvent.click(screen.getByRole('tab', { name: 'Ghi chú' }));
        fireEvent.change(screen.getByRole('textbox', { name: 'Ghi chú riêng cho từ này' }), { target: { value: 'nhớ mua' } });
        await waitFor(() => expect(within(screen.getByRole('tabpanel')).getByRole('status').textContent).toBe('Sẽ lưu khi có mạng.'), { timeout: 3000 });
        expect(screen.queryByRole('button', { name: /Lưu lại/ })).toBeNull();
        expect(hang()).toEqual([expect.objectContaining({ duong: '/the/1/so-tay', than: { note: 'nhớ mua' } })]);
    });

    it('máy chủ lỗi (500) vẫn báo lỗi và trả về như cũ, không vào hàng chờ', async () => {
        giaNoiDung({ ...tuyenThe(1), 'PUT /api/v1/the/1/so-tay': () => ({ status: 500, json: null }) });
        renderApp('/tu/1');
        const sao = await screen.findByRole('button', { name: 'Đánh dấu sao' });
        fireEvent.click(sao);
        await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Chưa lưu được.'));
        expect(sao.getAttribute('aria-pressed')).toBe('false');
        expect(hang()).toEqual([]);
    });

    it('đánh dấu đã đọc bài ngữ pháp lúc mất mạng: giữ trạng thái, không báo lỗi', async () => {
        giaApi({ 'GET /api/v1/ngu-phap/g-A1-22': () => ({ json: { data: { ...BAI_GIONG, id: 5, read: false } } }), 'PUT /api/v1/ngu-phap/g-A1-22/da-doc': matMang });
        renderApp('/ngu-phap/g-A1-22');
        fireEvent.click(await screen.findByRole('button', { name: 'Đánh dấu đã đọc' }));
        await waitFor(() => expect(hang().map((v) => v.duong)).toEqual(['/ngu-phap/g-A1-22/da-doc']));
        expect(screen.getByRole('button', { name: 'Bỏ đánh dấu đã đọc' }).getAttribute('aria-pressed')).toBe('true');
        expect(screen.queryByText('Chưa lưu được. Kiểm tra mạng rồi thử lại.')).toBeNull();
    });
});

describe('Cài đặt → Học khi mất mạng (mục 14)', () => {
    const goiMau = (slug: string, n: number): GoiChuDe => ({
        slug,
        topic: { slug, name: `Chủ đề ${slug}`, collection: 'vocab' },
        timezone: 'Asia/Ho_Chi_Minh',
        new_per_session: 10,
        saved_at: 1795744800,
        cards: Array.from({ length: n }, (_, i) => ({ ...theHoc([1, 2, 3][i]), audio: null })),
    });
    const tuyenGoi = (g: GoiChuDe): Record<string, Tuyen> => ({ [`GET /api/v1/hoc/tai/${g.slug}`]: () => ({ json: { data: { ...g, slug: undefined } } }) });
    const tuyenToi = (doi = {}, them: Record<string, Tuyen> = {}): Record<string, Tuyen> => ({
        'GET /api/v1/toi': () => ({ json: { data: toiMau(doi) } }),
        'GET /api/v1/nhac-hoc': () => ({ json: { data: { time: null, email: false, devices: 0, push_key: 'k', timezone: 'Asia/Ho_Chi_Minh' } } }),
        'GET /api/v1/toi/phien': () => ({ json: { data: [] } }),
        'GET /api/v1/hom-nay': () => ({ json: { data: homNayMau() } }),
        ...them,
    });
    const chuong = { A1: { name: 'Danh từ & mạo từ', lessons: ['g-A1-22'], sets: ['bt-LB3'], saved_at: 1795744800, lang: 'vi' } };

    async function moPhan(them: Record<string, Tuyen> = {}) {
        giaCaches();
        const g = goiMau('cd-a', 2);
        giaApi(tuyenToi({}, tuyenGoi(g)));
        await taiChuDe('cd-a');
        window.localStorage.setItem(KHOA_CHUONG, JSON.stringify(chuong));
        const goi = giaApi(tuyenToi({}, { ...tuyenGoi(g), ...them }));
        renderAppCoTaiKhoan('/cai-dat/app');
        const phan = await screen.findByRole('region', { name: 'Học khi mất mạng' });
        await within(phan).findByText(/Trên máy này/);
        return { phan, goi };
    }

    it('công tắc tự tải lưu theo máy; tóm tắt đúng số; không có storage.estimate thì ẩn dòng dung lượng', async () => {
        const { phan } = await moPhan();
        expect(within(phan).getByText('Trên máy này: 1 chủ đề (2 thẻ), 1 chương ngữ pháp.')).toBeTruthy();
        expect(within(phan).queryByText(/Đang dùng khoảng/)).toBeNull();
        const cong = within(phan).getByRole('switch', { name: 'Tự động tải chủ đề đang học' }) as HTMLInputElement;
        expect(cong.checked).toBe(true);
        fireEvent.click(cong);
        expect(window.localStorage.getItem(KHOA_TU_TAI)).toBe('0');
        expect(cong.checked).toBe(false);
        expect(within(phan).getByText('Chủ đề cd-a')).toBeTruthy();
        expect(within(phan).getByText('Danh từ & mạo từ')).toBeTruthy();
    });

    it('có storage.estimate thì hiện dung lượng (MB)', async () => {
        Object.defineProperty(navigator, 'storage', { value: { estimate: async () => ({ usage: 5 * 1048576, quota: 1e9 }) }, configurable: true });
        try {
            const { phan } = await moPhan();
            expect(await within(phan).findByText('Đang dùng khoảng 5 MB.')).toBeTruthy();
        } finally {
            delete (navigator as unknown as Record<string, unknown>).storage;
        }
    });

    it('Làm mới tất cả tải lại đủ chủ đề và chương', async () => {
        const { phan, goi } = await moPhan({
            'GET /api/v1/ngu-phap': () => ({ json: { data: { chapters: [{ code: 'A1', name: 'Danh từ & mạo từ', level: 'A1' }], lessons: [{ slug: 'g-A1-22', chapter: 'A1' }] } } }),
            'GET /api/v1/ngu-phap/g-A1-22': () => ({ json: { data: { ...BAI_GIONG, sets: [{ slug: 'bt-LB3', title: 'x', count: 4 }] } } }),
            'GET /api/v1/bai-tap/tai/bt-LB3': () => ({ json: { data: CAU_LB3 } }),
            'GET /api/v1/bai-tap': () => ({ json: { data: DS_BAI_TAP } }),
        });
        goi.length = 0;
        fireEvent.click(within(phan).getByRole('button', { name: 'Làm mới tất cả' }));
        await waitFor(() => expect(goi.map((g) => g.url)).toEqual(expect.arrayContaining(['/api/v1/hoc/tai/cd-a', '/api/v1/ngu-phap', '/api/v1/ngu-phap/g-A1-22', '/api/v1/bai-tap/tai/bt-LB3', '/api/v1/bai-tap'])));
        await waitFor(() => expect(within(phan).getByRole('button', { name: 'Làm mới tất cả' }).hasAttribute('disabled')).toBe(false));
    });

    it('Xoá tất cả có bước xác nhận; Huỷ thì không xoá; Xoá thì xoá chủ đề, chương và hai kho', async () => {
        const { phan } = await moPhan();
        await (await caches.open(KHO_TAI)).put('/api/v1/ngu-phap', new Response('{}'));
        fireEvent.click(within(phan).getByRole('button', { name: 'Xoá mọi nội dung đã tải' }));
        expect(within(phan).getByText(/Xoá mọi chủ đề và chương đã tải khỏi máy này\?/)).toBeTruthy();
        fireEvent.click(within(phan).getByRole('button', { name: 'Huỷ' }));
        expect((await cacGoi()).length).toBe(1);

        fireEvent.click(within(phan).getByRole('button', { name: 'Xoá mọi nội dung đã tải' }));
        fireEvent.click(within(phan).getByRole('button', { name: 'Xoá' }));
        expect(await within(phan).findByText('Đã xoá.')).toBeTruthy();
        expect(await cacGoi()).toEqual([]);
        expect(window.localStorage.getItem(KHOA_CHUONG)).toBeNull();
        expect(await caches.has(KHO_TAI)).toBe(false);
        expect(within(phan).getByText('Chưa tải gì về máy này.')).toBeTruthy();
    });

    it('dòng chờ gửi chỉ hiện khi có việc chờ; Gửi ngay gửi cả kết quả bài tập và thay đổi', async () => {
        window.localStorage.setItem(CHO_KET_QUA, JSON.stringify([{ uid: 'A', mode: 'set', grading: 'instant', set: 'bt-a', started_at_ms: 1, finished_at_ms: 2, items: [] }]));
        window.localStorage.setItem(KHOA_GHI_SAU, JSON.stringify([{ duong: '/the/5/so-tay', than: { starred: true }, luc: 1 }]));
        const { phan, goi } = await moPhan({
            'PUT /api/v1/the/5/so-tay': () => ({ json: { data: {} } }),
            'POST /api/v1/bai-tap/ket-qua': () => ({ json: { data: { coins: 0, too_fast: false } } }),
        });
        expect(within(phan).getByText('Đang chờ gửi: 0 lượt học, 1 kết quả bài tập, 1 thay đổi.')).toBeTruthy();
        fireEvent.click(within(phan).getByRole('button', { name: 'Gửi ngay' }));
        await waitFor(() => expect(within(phan).queryByText(/Đang chờ gửi/)).toBeNull());
        expect(goi.map((g) => `${g.method} ${g.url}`)).toEqual(expect.arrayContaining(['PUT /api/v1/the/5/so-tay', 'POST /api/v1/bai-tap/ket-qua']));
    });

    it('không có việc chờ thì không có dòng chờ gửi', async () => {
        const { phan } = await moPhan();
        expect(within(phan).queryByText(/Đang chờ gửi/)).toBeNull();
        expect(within(phan).queryByRole('button', { name: 'Gửi ngay' })).toBeNull();
    });

    it('khách xem thử không có phần này', async () => {
        giaApi(tuyenToi({ guest: true }));
        renderAppCoTaiKhoan('/cai-dat/app');
        expect(await screen.findByRole('region', { name: 'Cài app lên máy' })).toBeTruthy();
        expect(screen.queryByRole('region', { name: 'Học khi mất mạng' })).toBeNull();
        expect(bao()).not.toContain('Trên máy này');
    });
});
