// G5 tuần 8, mục tự kiểm 11: màn một đề luyện (chưa làm, đang làm có đồng hồ, nộp đề, hết giờ, kết quả, lượt cũ, làm lại).
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi, toiMau, type Tuyen } from '../../../test/fakeApi';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp, renderAppCoTaiKhoan } from '../../../test/render';

const BAY = 1_800_000_000;
const PHAN = [
    { id: 1, skill: 'read', title: 'Im Supermarkt', points: 25, content_id: 5 },
    { id: 2, skill: 'listen', title: 'Im Café', points: 25, content_id: 6 },
    { id: 3, skill: 'write', title: 'E-Mail', points: 25, content_id: 7 },
    { id: 4, skill: 'speak', title: 'Sich vorstellen', points: 25, content_id: 8 },
];
const luot = (doi = {}) => ({
    id: 40,
    set_id: 3,
    no: 1,
    status: 'doing',
    started_at: BAY - 600,
    deadline_at: BAY + 600,
    finished_at: null,
    parts: PHAN.map((p) => ({ ...p, done: p.id === 1, score: p.id === 1 ? 17 : null, detail: null })),
    skills: [],
    score: null,
    max: null,
    percent: null,
    passed: null,
    ...doi,
});
const XONG = luot({
    status: 'done',
    finished_at: BAY + 300,
    parts: PHAN.map((p) => ({ ...p, done: p.id !== 2, score: { 1: 17, 2: null, 3: 20, 4: 20 }[p.id], detail: null })),
    skills: [
        { skill: 'read', score: 17, max: 25, percent: 68 },
        { skill: 'listen', score: 0, max: 25, percent: 0 },
        { skill: 'write', score: 20, max: 25, percent: 80 },
        { skill: 'speak', score: 20, max: 25, percent: 80 },
    ],
    score: 57,
    max: 100,
    percent: 57,
    passed: false,
});
const deMau = (doi = {}) => ({
    id: 3,
    title: 'Übungstest A1',
    intro: 'Đề mẫu bốn kỹ năng.',
    level: 'A1',
    minutes: 20,
    pass_percent: 60,
    max: 100,
    parts: PHAN,
    attempts: [],
    doing: null,
    quota: { limit: -1, used: 0 },
    ...doi,
});
const tuyenDe = (doi = {}): Tuyen => () => ({ json: { data: deMau(doi) } });

describe('Đề luyện: một đề', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
        vi.setSystemTime(BAY * 1000);
    });
    afterEach(() => vi.useRealTimers());

    it('chưa làm: các phần, điểm tối đa, nút Bắt đầu; 403 hiện câu của máy chủ', async () => {
        const goi = giaNoiDung({
            'GET /api/v1/de-luyen/3': tuyenDe(),
            'POST /api/v1/de-luyen/3/bat-dau': () => ({ status: 403, json: { code: 'de_luyen_gioi_han', message: 'Gói của bạn làm được 1 đề luyện và bạn đã dùng hết.' } }),
        });
        renderApp('/de-luyen/3');
        expect(await screen.findByRole('heading', { level: 1, name: 'Übungstest A1' })).toBeTruthy();
        expect(screen.getByText('A1 · Thời gian: 20 phút · Đạt từ 60%')).toBeTruthy();
        const ds = screen.getByRole('region', { name: 'Các phần' });
        expect(within(ds).getAllByRole('listitem')).toHaveLength(4);
        expect(within(ds).getByText('Nghe')).toBeTruthy();
        expect(within(ds).getAllByText('25 điểm')).toHaveLength(4);
        expect(screen.queryByRole('timer')).toBeNull();
        // Nút bắt đầu nằm trên danh sách phần, kèm lời dặn cách làm
        const nut = screen.getByRole('button', { name: 'Bắt đầu làm' });
        expect(nut.compareDocumentPosition(ds) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(screen.getByText(/đồng hồ 20 phút bắt đầu chạy/)).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu làm' }));
        expect((await screen.findByRole('alert')).textContent).toBe('Gói của bạn làm được 1 đề luyện và bạn đã dùng hết.');
        expect(goi.filter((g) => g.method === 'POST')).toHaveLength(1);
    });

    it('đợt 20: đề có phần Nói mà AI chưa bật thì báo phần AI chấm được 0 điểm; AI sẵn sàng thì không báo', async () => {
        const mo = (state: string) => {
            giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: { state } as never }) } }), 'GET /api/v1/de-luyen/3': tuyenDe() });
            return renderAppCoTaiKhoan('/de-luyen/3');
        };
        const { unmount } = mo('hidden');
        expect(await screen.findByText(/chưa bật AI/)).toBeTruthy();
        unmount();
        mo('ready');
        await screen.findByRole('heading', { level: 1, name: 'Übungstest A1' });
        await waitFor(() => expect(screen.queryByText(/chưa bật AI/)).toBeNull());
    });

    it('khách xem thử: không có nút Bắt đầu', async () => {
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ guest: true }) } }), 'GET /api/v1/de-luyen/3': tuyenDe({ quota: null }) });
        renderAppCoTaiKhoan('/de-luyen/3');
        await screen.findByRole('heading', { level: 1, name: 'Übungstest A1' });
        await waitFor(() => expect(screen.queryByRole('button', { name: 'Bắt đầu làm' })).toBeNull());
    });

    it('bắt đầu → đang làm: đồng hồ, link phần có đủ tham số, phần đã nộp không có link; còn 5 phút; nộp hỏi lại; kết quả', async () => {
        const goi = giaNoiDung({
            'GET /api/v1/de-luyen/3': tuyenDe(),
            'POST /api/v1/de-luyen/3/bat-dau': () => ({ status: 201, json: { data: luot() } }),
            'POST /api/v1/de-luyen/luot/40/nop': () => ({ json: { data: XONG } }),
        });
        renderApp('/de-luyen/3');
        fireEvent.click(await screen.findByRole('button', { name: 'Bắt đầu làm' }));
        expect((await screen.findByRole('timer')).textContent).toBe('Còn 10:00');
        const links = screen.getAllByRole('link', { name: 'Làm phần này' }).map((a) => a.getAttribute('href'));
        expect(links).toEqual(['/nghe/6/cau-hoi?de=3&luot=40&phan=2', '/viet/7?de=3&luot=40&phan=3', '/noi/8?de=3&luot=40&phan=4']);
        expect(screen.getByText('Đã nộp · 17/25')).toBeTruthy();
        expect(screen.queryByText('Còn 5 phút.')).toBeNull();

        // Cho useEffect của đồng hồ chạy (đặt setInterval) trước khi tua giờ; thiếu bước này test hỏng khi máy CI bận
        await act(async () => {});
        await act(async () => vi.advanceTimersByTime(301_000));
        expect(screen.getByRole('timer').textContent).toBe('Còn 04:59');
        expect(screen.getByText('Còn 5 phút.').getAttribute('role')).toBe('status');

        fireEvent.click(screen.getByRole('button', { name: 'Nộp đề' }));
        const hoi = screen.getByRole('group', { name: 'Còn 3 phần chưa làm. Phần chưa làm tính 0 điểm. Nộp đề bây giờ?' });
        fireEvent.click(within(hoi).getByRole('button', { name: 'Làm tiếp' }));
        expect(screen.queryByRole('group')).toBeNull();
        expect(goi.filter((g) => g.url.endsWith('/nop'))).toHaveLength(0);

        fireEvent.click(screen.getByRole('button', { name: 'Nộp đề' }));
        fireEvent.click(within(screen.getByRole('group')).getByRole('button', { name: 'Nộp đề' }));
        const h = await screen.findByRole('heading', { name: 'Kết quả lượt 1' });
        await waitFor(() => expect(document.activeElement).toBe(h));
        // Có kết quả rồi thì nút làm lại nằm sau kết quả, không có lời dặn bắt đầu
        expect(h.compareDocumentPosition(screen.getByRole('button', { name: 'Làm lại đề' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(screen.queryByText(/đồng hồ .* bắt đầu chạy/)).toBeNull();
        expect(screen.getByText('Tổng: 57% (57/100)')).toBeTruthy();
        expect(screen.getByText('Chưa đạt')).toBeTruthy();
        expect(screen.getByText('Thời gian làm: 15 phút')).toBeTruthy();
        const kn = screen.getByRole('table', { name: 'Điểm từng kỹ năng' });
        expect(within(kn).getByRole('rowheader', { name: 'Viết' })).toBeTruthy();
        expect(within(kn).getByText('68%')).toBeTruthy();
        const bp = screen.getByRole('table', { name: 'Điểm từng phần' });
        expect(within(bp).getByText('Không làm · 0/25')).toBeTruthy();
        expect(within(bp).getByText('17/25')).toBeTruthy();
        expect(screen.getAllByRole('link', { name: 'Xem bài đã nộp' }).map((a) => a.getAttribute('href'))).toEqual(['/viet/7', '/noi/8']);
        expect(screen.getByRole('button', { name: 'Làm lại đề' })).toBeTruthy();
        expect(screen.getByRole('button', { name: /Lượt 1 · 57% · Chưa đạt/ }).getAttribute('aria-pressed')).toBe('true');
    });

    it('hết giờ: tải lại lượt, máy chủ đã chốt thì sang kết quả', async () => {
        const goi = giaNoiDung({
            'GET /api/v1/de-luyen/3': tuyenDe({ doing: luot({ deadline_at: BAY + 2 }) }),
            'GET /api/v1/de-luyen/luot/40': () => ({ json: { data: XONG } }),
        });
        renderApp('/de-luyen/3');
        expect((await screen.findByRole('timer')).textContent).toBe('Còn 00:02');
        await act(async () => vi.advanceTimersByTime(3000));
        // vi.waitFor tự đẩy đồng hồ giả mỗi lần thử (findBy của testing-library dựa vào setInterval đang bị giả)
        await vi.waitFor(() => expect(screen.getByRole('heading', { name: 'Kết quả lượt 1' })).toBeTruthy(), { timeout: 4000, interval: 50 });
        expect(screen.getByText('Hết giờ. Đề đã được nộp.').getAttribute('role')).toBe('status');
        expect(goi.filter((g) => g.url === '/api/v1/de-luyen/luot/40')).toHaveLength(1);
    });

    it('xem lượt cũ; Làm lại đề gọi bắt đầu', async () => {
        const goi = giaNoiDung({
            'GET /api/v1/de-luyen/3': tuyenDe({ attempts: [{ id: 40, no: 1, finished_at: BAY - 86400, percent: 57, passed: false }] }),
            'GET /api/v1/de-luyen/luot/40': () => ({ json: { data: XONG } }),
            'POST /api/v1/de-luyen/3/bat-dau': () => ({ status: 201, json: { data: luot({ id: 41, no: 2 }) } }),
        });
        renderApp('/de-luyen/3');
        const ds = await screen.findByRole('region', { name: 'Các lượt đã làm' });
        fireEvent.click(within(ds).getByRole('button', { name: /^Lượt 1 · 57% · Chưa đạt · / }));
        expect(await screen.findByRole('heading', { name: 'Kết quả lượt 1' })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Làm lại đề' }));
        expect(await screen.findByRole('timer')).toBeTruthy();
        expect(goi.filter((g) => g.method === 'POST' && g.url === '/api/v1/de-luyen/3/bat-dau')).toHaveLength(1);
        expect(screen.queryByRole('region', { name: 'Các lượt đã làm' })).toBeNull();
    });

    it('đề không có (404) hay mã sai: trang không thấy', async () => {
        giaNoiDung();
        renderApp('/de-luyen/abc');
        expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Bắt đầu làm' })).toBeNull();
    });
});
