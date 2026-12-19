// G5 tuần 3, mục tự kiểm 12 (phần danh sách): thư viện, câu chưa đạt, đường dẫn của tôi.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { giaApi, toiMau, type LanGoi, type Tuyen } from '../../../test/fakeApi';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp, renderAppCoTaiKhoan } from '../../../test/render';

const where = () => screen.getByTestId('duong-dan').textContent;
const bai = (id: number, title: string, doi = {}) => ({ id, title, level: 'A1', kind: 'youtube', timed: true, segments: 3, passed: 0, own: false, ...doi });
/** Phần C: chạy hẹn giờ 10 giây, chờ lần hỏi thứ k tới máy chủ, rồi chờ React xử lý xong câu trả lời. */
async function hoiLai(goi: LanGoi[], k: number) {
    await vi.advanceTimersByTimeAsync(10_000);
    await waitFor(() => expect(goi.filter((g) => g.url.includes('/phu-de/ai/')).length).toBe(k));
    for (let i = 0; i < 5; i++) await new Promise<void>((r) => queueMicrotask(r));
}
const danhSach =
    (data: Partial<{ library: unknown[]; mine: unknown[]; failed: unknown[] }> = {}, meta = {}): Tuyen =>
    () => ({ json: { data: { library: [], mine: [], failed: [], ...data }, meta: { limit: 3, can_create: true, ...meta } } });

describe('Nghe chép chính tả: danh sách', () => {
    afterEach(() => vi.useRealTimers());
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
        // Đợt 11: dòng chỉ có tên và kết quả; cấp, số câu thành title
        const cafe = within(tv).getByRole('link', { name: /^Im Café/ });
        expect(cafe.getAttribute('href')).toBe('/nghe/1');
        expect(cafe.getAttribute('title')).toBe('A1 · 3 câu');
        expect(cafe.querySelector('[data-ket-qua]')?.textContent).toBe('2/3 câu đạt');
        expect(within(tv).getByRole('link', { name: /^Am Bahnhof/ }).getAttribute('title')).toBe('A2 · 1 câu');

        const toi = screen.getByRole('region', { name: 'Đường dẫn của tôi' });
        expect(within(toi).getByRole('link', { name: /^Mein Video/ }).getAttribute('title')).toBe('3 câu');
        expect(within(toi).getByText(/Chỉ bạn thấy đường dẫn này/)).toBeTruthy();
    });

    it('lọc theo cấp; thư viện trống thì có câu báo', async () => {
        giaNoiDung({ 'GET /api/v1/nghe': danhSach({ library: [bai(1, 'Im Café'), bai(2, 'Am Bahnhof', { level: 'A2' })] }) });
        const { unmount } = renderApp('/nghe');
        const tv = await screen.findByRole('region', { name: 'Thư viện' });
        fireEvent.click(within(within(tv).getByRole('group', { name: 'Lọc theo cấp' })).getByRole('button', { name: 'A2' }));
        expect([...tv.querySelectorAll('a [lang="de"]')].map((a) => a.textContent)).toEqual(['Am Bahnhof']);
        // Việc từ, nghe, đọc A2: mỗi bài có link Lời thoại
        expect(within(tv).getByRole('link', { name: 'Lời thoại: Am Bahnhof' }).getAttribute('href')).toBe('/nghe/2/loi-thoai');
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

    it('G5 tuần 4: không có subtitles thì không có nút Tải subtitle nhưng có hướng dẫn bốn bước', async () => {
        giaNoiDung({ 'GET /api/v1/nghe': danhSach() });
        renderApp('/nghe');
        await screen.findByLabelText('Link YouTube');
        expect(screen.queryByRole('button', { name: 'Tải subtitle' })).toBeNull();
        const hd = screen.getByText('Cách tự lấy subtitle từ YouTube').closest('details') as HTMLDetailsElement;
        expect(hd.open).toBe(false);
        expect(within(hd).getAllByRole('listitem')).toHaveLength(4);
        expect(screen.getByText(/Dán lời thoại có mốc phút:giây\. Không có mốc/)).toBeTruthy();
    });

    it('G5 tuần 4: Tải subtitle tắt khi link trống; bấm thì điền ô, báo số câu, đưa tiêu điểm về ô; ô có chữ thì hỏi lại, Huỷ giữ nguyên', async () => {
        let lan = 0;
        const goi = giaNoiDung({
            'GET /api/v1/nghe': danhSach({}, { subtitles: true }),
            'POST /api/v1/nghe/phu-de': () => {
                lan++;
                return { json: { data: { transcript: `0:00 Hallo ${lan}.\n0:03.1 Tschüss.`, lang: lan === 2 ? 'en' : 'de', wanted: 'de', sentences: 2, cached: false, source: 'subtitle' } } };
            },
        });
        renderApp('/nghe');
        const nut = await screen.findByRole('button', { name: 'Tải subtitle' });
        expect((nut as HTMLButtonElement).disabled).toBe(true);
        fireEvent.change(screen.getByLabelText('Link YouTube'), { target: { value: ' https://youtu.be/dQw4w9WgXcQ ' } });
        fireEvent.click(nut);
        const dang = screen.getByRole('button', { name: 'Đang tải subtitle…' }) as HTMLButtonElement;
        expect([dang.disabled, dang.getAttribute('aria-busy')]).toEqual([true, 'true']);

        const o = screen.getByLabelText('Lời thoại') as HTMLTextAreaElement;
        await waitFor(() => expect(o.value).toBe('0:00 Hallo 1.\n0:03.1 Tschüss.'));
        expect(screen.getByText(/^Đã tải 2 câu/).getAttribute('role')).toBe('status');
        expect(screen.getByText(/^Đã tải 2 câu/).textContent).toBe('Đã tải 2 câu. Xem lại rồi bấm Lưu.');
        expect(document.activeElement).toBe(o);
        expect(goi.filter((g) => g.method === 'POST').at(-1)?.body).toEqual({ url: 'https://youtu.be/dQw4w9WgXcQ' });

        fireEvent.click(screen.getByRole('button', { name: 'Tải subtitle' }));
        const hoi = screen.getByRole('group', { name: 'Thay lời thoại đang có trong ô?' });
        fireEvent.click(within(hoi).getByRole('button', { name: 'Huỷ' }));
        expect(screen.queryByRole('group', { name: 'Thay lời thoại đang có trong ô?' })).toBeNull();
        expect(lan).toBe(1);

        fireEvent.click(screen.getByRole('button', { name: 'Tải subtitle' }));
        fireEvent.click(screen.getByRole('button', { name: 'Thay' }));
        await waitFor(() => expect(o.value).toBe('0:00 Hallo 2.\n0:03.1 Tschüss.'));
        expect(screen.getByText(/^Đã tải 2 câu/).textContent).toBe('Đã tải 2 câu. Xem lại rồi bấm Lưu. Video không có subtitle tiếng Đức; đây là subtitle EN.');
    });

    it('G5 tuần 4: lỗi phu_de_khong_co hiện chữ và mở hướng dẫn; phu_de_dai không mở', async () => {
        let lan = 0;
        giaNoiDung({
            'GET /api/v1/nghe': danhSach({}, { subtitles: true }),
            'POST /api/v1/nghe/phu-de': () =>
                ++lan === 1
                    ? { status: 422, json: { code: 'phu_de_dai', message: 'Subtitle của video này quá dài (tối đa 600 câu). Chọn video ngắn hơn.' } }
                    : { status: 422, json: { code: 'phu_de_khong_co', message: 'Video này không có subtitle.' } },
        });
        renderApp('/nghe');
        fireEvent.change(await screen.findByLabelText('Link YouTube'), { target: { value: 'https://youtu.be/dQw4w9WgXcQ' } });
        const hd = screen.getByText('Cách tự lấy subtitle từ YouTube').closest('details') as HTMLDetailsElement;

        fireEvent.click(screen.getByRole('button', { name: 'Tải subtitle' }));
        expect((await screen.findByRole('alert')).textContent).toBe('Subtitle của video này quá dài (tối đa 600 câu). Chọn video ngắn hơn.');
        expect(hd.open).toBe(false);

        fireEvent.click(screen.getByRole('button', { name: 'Tải subtitle' }));
        await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Video này không có subtitle.'));
        expect(hd.open).toBe(true);
    });

    it('G5 tuần 4 phần C: sau phu_de_khong_co có nút Nhờ AI chép (khi ai_transcribe); pending rồi ok thì điền ô', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
        let hoi = 0;
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: { state: 'ready', consent_version: 'x', limit: 3, used: 0, reset_at: 0 } }) } }),
            'GET /api/v1/nghe': danhSach({}, { subtitles: true, ai_transcribe: true, ai_transcribe_minutes: 10 }),
            'POST /api/v1/nghe/phu-de': () => ({ status: 422, json: { code: 'phu_de_khong_co', message: 'Video này không có subtitle.' } }),
            'POST /api/v1/nghe/phu-de/ai': () => ({ status: 202, json: { data: { video_id: 'dQw4w9WgXcQ', status: 'pending' } } }),
            'GET /api/v1/nghe/phu-de/ai/dQw4w9WgXcQ': () =>
                ++hoi < 2
                    ? { json: { data: { status: 'pending' } } }
                    : { json: { data: { status: 'ok', transcript: '0:00 Hallo.\n0:03 Tschüss.', lang: 'de', wanted: 'de', sentences: 2, cached: true, source: 'ai' } } },
        });
        renderAppCoTaiKhoan('/nghe');
        fireEvent.change(await screen.findByLabelText('Link YouTube'), { target: { value: 'https://youtu.be/dQw4w9WgXcQ' } });
        expect(screen.queryByRole('button', { name: 'Nhờ AI chép lời thoại' })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Tải subtitle' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Nhờ AI chép lời thoại' }));
        expect(screen.getByText('AI chỉ chép 10 phút đầu của video.')).toBeTruthy();
        expect(await screen.findByText(/AI đang chép lời thoại/)).toBeTruthy();

        await hoiLai(goi, 1);
        await hoiLai(goi, 2);
        const o = screen.getByLabelText('Lời thoại') as HTMLTextAreaElement;
        await waitFor(() => expect(o.value).toBe('0:00 Hallo.\n0:03 Tschüss.'));
        expect(screen.getByText('AI đã chép 2 câu và có thể chép sai. Nghe lại, sửa rồi bấm Lưu.')).toBeTruthy();
        expect(goi.filter((g) => g.method === 'GET' && g.url.includes('/phu-de/ai/')).length).toBe(2);
    });

    it('G5 tuần 4 phần C: không có ai_transcribe thì không có nút; hỏi hết 36 lần thì báo chép lâu và dừng hỏi', async () => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
        const coAi = { data: toiMau({ ai: { state: 'ready', consent_version: 'x', limit: 3, used: 0, reset_at: 0 } }) };
        let meta: Record<string, unknown> = { subtitles: true };
        const goi = giaApi({
            'GET /api/v1/toi': () => ({ json: coAi }),
            'GET /api/v1/nghe': () => ({ json: { data: { library: [], mine: [], failed: [] }, meta: { limit: 3, can_create: true, ...meta } } }),
            'POST /api/v1/nghe/phu-de': () => ({ status: 422, json: { code: 'phu_de_khong_co', message: 'Video này không có subtitle.' } }),
            'POST /api/v1/nghe/phu-de/ai': () => ({ status: 202, json: { data: { video_id: 'dQw4w9WgXcQ', status: 'pending' } } }),
            'GET /api/v1/nghe/phu-de/ai/dQw4w9WgXcQ': () => ({ json: { data: { status: 'pending' } } }),
        });
        const { unmount } = renderAppCoTaiKhoan('/nghe');
        fireEvent.change(await screen.findByLabelText('Link YouTube'), { target: { value: 'https://youtu.be/dQw4w9WgXcQ' } });
        fireEvent.click(screen.getByRole('button', { name: 'Tải subtitle' }));
        await screen.findByText('Video này không có subtitle.');
        expect(screen.queryByRole('button', { name: 'Nhờ AI chép lời thoại' })).toBeNull();
        unmount();

        meta = { subtitles: true, ai_transcribe: true, ai_transcribe_minutes: 5 };
        renderAppCoTaiKhoan('/nghe');
        fireEvent.change(await screen.findByLabelText('Link YouTube'), { target: { value: 'https://youtu.be/dQw4w9WgXcQ' } });
        fireEvent.click(screen.getByRole('button', { name: 'Tải subtitle' }));
        fireEvent.click(await screen.findByRole('button', { name: 'Nhờ AI chép lời thoại' }));
        await screen.findByText(/AI đang chép lời thoại/);
        for (let i = 1; i <= 36; i++) await hoiLai(goi, i);
        expect(await screen.findByText('AI chưa chép xong. Lát nữa quay lại và bấm Tải subtitle để lấy kết quả.')).toBeTruthy();
        const daHoi = goi.filter((g) => g.url.includes('/phu-de/ai/')).length;
        expect(daHoi).toBe(36);
        await vi.advanceTimersByTimeAsync(30_000);
        expect(goi.filter((g) => g.url.includes('/phu-de/ai/')).length).toBe(daHoi);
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
        expect(await screen.findByRole('link', { name: /^Im Café/ })).toBeTruthy();
        expect(screen.queryByRole('region', { name: 'Đường dẫn của tôi' })).toBeNull();
    });

    it('Sổ tay có link sang Nghe', async () => {
        giaNoiDung({ 'GET /api/v1/nghe': danhSach() });
        renderApp('/so-tay');
        expect((await screen.findByRole('link', { name: 'Bài nghe và câu chưa đạt' })).getAttribute('href')).toBe('/nghe');
    });
});
