// G5 tuần 3, mục tự kiểm 12 (phần danh sách), và đợt 27i: bài nghe theo chương, câu chưa đạt, đường dẫn của tôi.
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

/** Bốn bài của một chương như dữ liệu khoá học: ba hội thoại và bài nghe của chương. */
const chuong = (so: string, ten: string, id: number, doi = {}) => [
    ...['A', 'B', 'C'].map((c, i) => bai(id + i, `K${so}${c} · Dialog ${so}${c} · Dialog`, doi)),
    bai(id + 3, `K${so} · ${ten} · Hörtext`, doi),
];
const dong = (ten: RegExp | string) => screen.getByRole('link', { name: ten }).closest('li')!;

describe('Nghe: theo chương của lộ trình (đợt 27i)', () => {
    const THU_VIEN = [...chuong('01', 'Hallo!', 1, { passed: 3 }), ...chuong('02', 'Familie', 11), ...chuong('13', 'Nachbarn', 21, { level: 'A2' })];

    it('mở sẵn chương đang học; bài đầu chưa đạt có nút nghe; chữ của bài ở đầu dòng, bài chung của chương nói bằng tiếng giao diện', async () => {
        const ds = THU_VIEN.map((b) => (b.id === 11 ? { ...b, passed: 3 } : b.id === 13 ? { ...b, passed: 1 } : b));
        giaNoiDung({ 'GET /api/v1/nghe': danhSach({ library: ds }, { current: { level: 1, chapter: 'K02' } }) });
        renderApp('/nghe');
        expect(await screen.findByRole('heading', { level: 1, name: 'Nghe' })).toBeTruthy();
        expect((await screen.findByRole('heading', { level: 2, name: 'Familie' })).getAttribute('lang')).toBe('de');
        expect(screen.getByText('4/12 câu đạt')).toBeTruthy();
        // Bài làm dở được mời trước bài chưa làm
        expect(screen.getByRole('link', { name: 'Nghe: Dialog 02C' }).getAttribute('href')).toBe('/nghe/13');
        expect(dong(/^Dialog 02C,/).textContent).toMatch(/^C/);
        expect(dong(/^Dialog 02A,/).querySelector('.lucide-check')).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Bài nghe của chương, A1 · 3 câu' }).getAttribute('href')).toBe('/nghe/14');
        expect(screen.queryByRole('region', { name: 'Thư viện' })).toBeNull();
    });

    it('đổi chương thì lên địa chỉ; đổi cấp thì mở chương đầu của cấp đó; ?chuong= của cấp khác nói luôn cấp', async () => {
        giaNoiDung({ 'GET /api/v1/nghe': danhSach({ library: THU_VIEN }) });
        const { unmount } = renderApp('/nghe');
        // Chương 1 đã đạt hết: mở chương 2
        await screen.findByRole('heading', { level: 2, name: 'Familie' });
        fireEvent.click(screen.getByRole('button', { name: 'Chương trước' }));
        expect(screen.getByRole('heading', { level: 2, name: 'Hallo!' })).toBeTruthy();
        await waitFor(() => expect(where()).toBe('/nghe?chuong=K01'));
        fireEvent.click(screen.getByRole('button', { name: 'A1, đổi trình độ' }));
        fireEvent.click(within(screen.getByRole('dialog', { name: 'Trình độ' })).getByRole('button', { name: /^A2/ }));
        expect(await screen.findByRole('heading', { level: 2, name: 'Nachbarn' })).toBeTruthy();
        expect(where()).toBe('/nghe?cap=A2');
        unmount();

        renderApp('/nghe?chuong=K13');
        expect(await screen.findByRole('heading', { level: 2, name: 'Nachbarn' })).toBeTruthy();
        expect(screen.getByRole('button', { name: 'A2, đổi trình độ' })).toBeTruthy();
    });

    it('bài lẻ của cấp nằm ở một mục riêng sau các chương; bài bị khoá có ổ khoá, không có nút nghe', async () => {
        giaNoiDung({ 'GET /api/v1/nghe': danhSach({ library: [...chuong('01', 'Hallo!', 1, { locked: true }), bai(9, 'Im Café')] }) });
        renderApp('/nghe');
        await screen.findByRole('heading', { level: 2, name: 'Hallo!' });
        expect(screen.queryByRole('link', { name: /^Nghe:/ })).toBeNull();
        expect(screen.getByRole('link', { name: /^Dialog 01A, .*Thuộc gói Premium$/ })).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Chương sau' }));
        expect(screen.getByRole('heading', { level: 2, name: 'Bài nghe khác' })).toBeTruthy();
        expect(screen.getByRole('link', { name: 'Nghe: Im Café' })).toBeTruthy();
    });
});

describe('Nghe: danh sách bài lẻ, câu chưa đạt, đường dẫn của tôi', () => {
    afterEach(() => vi.useRealTimers());
    it('cấp chỉ có bài lẻ thì là danh sách thường; câu chưa đạt dẫn tới ?on=1; đường dẫn của tôi', async () => {
        giaNoiDung({
            'GET /api/v1/nghe': danhSach({
                library: [bai(1, 'Im Café', { kind: 'file', passed: 2 }), bai(2, 'Am Bahnhof', { level: 'A2', segments: 1 })],
                mine: [bai(7, 'Mein Video', { own: true, level: null })],
                failed: [{ id: 1, title: 'K01A · Guten Tag! · Dialog', count: 1 }],
            }),
        });
        renderApp('/nghe');
        const chuaDat = await screen.findByRole('region', { name: 'Câu chưa đạt' });
        expect(within(chuaDat).getByRole('link', { name: 'Guten Tag!, 1 câu chưa đạt, Luyện lại' }).getAttribute('href')).toBe('/nghe/1?on=1');

        const tv = screen.getByRole('region', { name: 'Thư viện' });
        const cafe = within(tv).getByRole('link', { name: 'Im Café, A1 · 3 câu, 2/3 câu đạt' });
        expect(cafe.getAttribute('href')).toBe('/nghe/1');
        expect(cafe.closest('li')!.querySelector('[data-ket-qua="chua"]')?.textContent).toBe('2/3');
        expect(within(tv).queryByRole('link', { name: /^Am Bahnhof/ })).toBeNull();
        expect(screen.getByRole('link', { name: 'Nghe bài này: Im Café' })).toBeTruthy();

        const toi = screen.getByRole('region', { name: 'Đường dẫn của tôi' });
        expect(within(toi).getByRole('link', { name: 'Mein Video, 3 câu' }).getAttribute('href')).toBe('/nghe/7');
        expect(within(toi).getByText(/Chỉ bạn thấy đường dẫn này/)).toBeTruthy();
    });

    it('thư viện trống thì có câu báo', async () => {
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
