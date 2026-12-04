// G5 tuần 3, mục tự kiểm 12 (phần danh sách): thư viện, câu chưa đạt, đường dẫn của tôi.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { giaApi, toiMau, type Tuyen } from '../../../test/fakeApi';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp, renderAppCoTaiKhoan } from '../../../test/render';

const where = () => screen.getByTestId('duong-dan').textContent;
const bai = (id: number, title: string, doi = {}) => ({ id, title, level: 'A1', kind: 'youtube', timed: true, segments: 3, passed: 0, own: false, ...doi });
const danhSach =
    (data: Partial<{ library: unknown[]; mine: unknown[]; failed: unknown[] }> = {}, meta = {}): Tuyen =>
    () => ({ json: { data: { library: [], mine: [], failed: [], ...data }, meta: { limit: 3, can_create: true, ...meta } } });

describe('Nghe chép chính tả: danh sách', () => {
    it('ba phần: câu chưa đạt dẫn tới ?on=1, thư viện có số câu và số câu đạt, đường dẫn của tôi', async () => {
        giaNoiDung({
            'GET /api/v1/nghe': danhSach({
                library: [bai(1, 'Im Café', { kind: 'file', passed: 2 }), bai(2, 'Am Bahnhof', { level: 'A2', segments: 1 })],
                mine: [bai(7, 'Mein Video', { own: true, level: null })],
                failed: [{ id: 1, title: 'Im Café', count: 1 }],
            }),
        });
        renderApp('/nghe');
        const chuaDat = await screen.findByRole('region', { name: 'Câu chưa đạt' });
        expect(within(chuaDat).getByText('1 câu chưa đạt')).toBeTruthy();
        expect(within(chuaDat).getByRole('link', { name: 'Luyện lại: Im Café' }).getAttribute('href')).toBe('/nghe/1?on=1');

        const tv = screen.getByRole('region', { name: 'Thư viện' });
        expect(within(tv).getByRole('link', { name: 'Im Café' }).getAttribute('href')).toBe('/nghe/1');
        expect(within(tv).getByText('A1 · 3 câu · 2/3 câu đạt')).toBeTruthy();
        expect(within(tv).getByText('A2 · 1 câu · 0/1 câu đạt')).toBeTruthy();

        const toi = screen.getByRole('region', { name: 'Đường dẫn của tôi' });
        expect(within(toi).getByText('3 câu · 0/3 câu đạt')).toBeTruthy();
        expect(within(toi).getByText(/Chỉ bạn thấy đường dẫn này/)).toBeTruthy();
    });

    it('lọc theo cấp; thư viện trống thì có câu báo', async () => {
        giaNoiDung({ 'GET /api/v1/nghe': danhSach({ library: [bai(1, 'Im Café'), bai(2, 'Am Bahnhof', { level: 'A2' })] }) });
        const { unmount } = renderApp('/nghe');
        const tv = await screen.findByRole('region', { name: 'Thư viện' });
        fireEvent.change(within(tv).getByLabelText('Lọc theo cấp'), { target: { value: 'A2' } });
        expect(within(tv).getAllByRole('link').map((a) => a.textContent)).toEqual(['Am Bahnhof']);
        unmount();

        giaNoiDung({ 'GET /api/v1/nghe': danhSach() });
        renderApp('/nghe');
        expect(await screen.findByText('Chưa có bài nghe nào.')).toBeTruthy();
        expect(screen.getByText('Bạn chưa thêm đường dẫn nào.')).toBeTruthy();
        expect(screen.queryByRole('region', { name: 'Câu chưa đạt' })).toBeNull();
    });

    it('thêm đường dẫn: lỗi 422 hiện dưới đúng ô; nghe_du_so hiện câu của máy chủ; đạt thì sang trang bài', async () => {
        let lan = 0;
        const goi = giaNoiDung({
            'GET /api/v1/nghe': danhSach(),
            'POST /api/v1/nghe': () =>
                ++lan === 1
                    ? { status: 422, json: { message: 'sai', errors: { url: ['Chỉ nhận link video YouTube.'], transcript: ['Chưa có lời thoại.'] } } }
                    : lan === 2
                      ? { status: 422, json: { code: 'nghe_du_so', message: 'Bạn đã có đủ 3 đường dẫn. Xoá bớt một đường dẫn để thêm mới.', limit: 3 } }
                      : { status: 201, json: { data: { ...bai(9, 'Mein Video'), segments: [], progress: {} } } },
            'GET /api/v1/nghe/9': () => ({ json: { data: { ...bai(9, 'Mein Video', { own: true }), audio_url: null, video_id: 'dQw4w9WgXcQ', segments: [], segment_count: 0, progress: {}, transcript: '' } } }),
        });
        renderApp('/nghe');
        fireEvent.change(await screen.findByLabelText('Link YouTube'), { target: { value: 'https://example.com/x' } });
        fireEvent.change(screen.getByLabelText('Lời thoại'), { target: { value: '0:00 Hallo.' } });
        fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
        expect(await screen.findByText('Chỉ nhận link video YouTube.')).toBeTruthy();
        expect(screen.getByLabelText('Link YouTube').getAttribute('aria-invalid')).toBe('true');
        expect(screen.getByLabelText('Lời thoại').getAttribute('aria-describedby')).toMatch(/-hd .*-transcript-loi$/);

        fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
        expect((await screen.findByRole('alert')).textContent).toBe('Bạn đã có đủ 3 đường dẫn. Xoá bớt một đường dẫn để thêm mới.');

        fireEvent.change(screen.getByLabelText('Tên (không bắt buộc)'), { target: { value: ' Mein Video ' } });
        fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
        await waitFor(() => expect(where()).toBe('/nghe/9'));
        expect(goi.filter((g) => g.method === 'POST').at(-1)?.body).toEqual({ url: 'https://example.com/x', title: 'Mein Video', transcript: '0:00 Hallo.' });
    });

    it('xoá có hỏi lại ngay tại dòng: Huỷ thì thôi; Xoá thì gọi DELETE và dòng biến mất', async () => {
        const goi = giaNoiDung({
            'GET /api/v1/nghe': danhSach({ mine: [bai(7, 'Mein Video', { own: true })] }),
            'DELETE /api/v1/nghe/7': () => ({ status: 200 }),
        });
        renderApp('/nghe');
        const toi = await screen.findByRole('region', { name: 'Đường dẫn của tôi' });
        fireEvent.click(within(toi).getByRole('button', { name: 'Xoá "Mein Video"' }));
        expect(within(toi).getByText('Xoá "Mein Video" và kết quả chép của nó?')).toBeTruthy();
        fireEvent.click(within(toi).getByRole('button', { name: 'Huỷ' }));
        expect(within(toi).queryByText(/kết quả chép của nó/)).toBeNull();
        expect(goi.some((g) => g.method === 'DELETE')).toBe(false);

        fireEvent.click(within(toi).getByRole('button', { name: 'Xoá "Mein Video"' }));
        const nhom = within(toi).getByRole('group', { name: 'Xoá "Mein Video"' });
        fireEvent.click(within(nhom).getByRole('button', { name: 'Xoá' }));
        await waitFor(() => expect(within(toi).queryByText('Mein Video')).toBeNull());
        expect(goi.filter((g) => g.method === 'DELETE').map((g) => g.url)).toEqual(['/api/v1/nghe/7']);
        expect(within(toi).getByText('Bạn chưa thêm đường dẫn nào.')).toBeTruthy();
    });

    it('hết lượt: không có form, có câu báo số đường dẫn của gói', async () => {
        giaNoiDung({ 'GET /api/v1/nghe': danhSach({ mine: [bai(7, 'A', { own: true })] }, { can_create: false, limit: 3 }) });
        renderApp('/nghe');
        expect(await screen.findByText('Bạn đã dùng hết 3 đường dẫn của gói.')).toBeTruthy();
        expect(screen.queryByLabelText('Link YouTube')).toBeNull();
    });

    it('khách xem thử: thấy thư viện, không có phần của tôi', async () => {
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ guest: true }) } }), 'GET /api/v1/nghe': danhSach({ library: [bai(1, 'Im Café')] }) });
        renderAppCoTaiKhoan('/nghe');
        expect(await screen.findByRole('link', { name: 'Im Café' })).toBeTruthy();
        expect(screen.queryByRole('region', { name: 'Đường dẫn của tôi' })).toBeNull();
    });

    it('Sổ tay có link sang Nghe', async () => {
        giaNoiDung({ 'GET /api/v1/nghe': danhSach() });
        renderApp('/so-tay');
        expect((await screen.findByRole('link', { name: 'Bài nghe và câu chưa đạt' })).getAttribute('href')).toBe('/nghe');
    });
});
