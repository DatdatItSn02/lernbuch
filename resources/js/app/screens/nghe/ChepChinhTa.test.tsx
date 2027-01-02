// G5 tuần 3, mục tự kiểm 12 (phần chép): lời thoại ẩn tới khi kiểm, nhãn từng loại mảnh, phím, bỏ qua, hết bài,
// ?on=1, gửi kết quả (hỏng thì gửi lại), khách không gửi, mất mạng, trình phát lỗi, sửa lời thoại.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { kiemOGoDuc } from '../../../test/goDuc';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi, toiMau, type Tuyen } from '../../../test/fakeApi';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp, renderAppCoTaiKhoan } from '../../../test/render';
import { quenDaTai } from '../../lib/useApi';

const CAU = [
    { id: 11, start_ms: 0, end_ms: 3000, text: 'Guten Morgen.' },
    { id: 12, start_ms: 3000, end_ms: 7000, text: 'Ich hätte gern einen Kaffee.' },
    { id: 13, start_ms: 7000, end_ms: null, text: 'Danke schön.' },
];
const baiMau = (doi = {}) => ({
    id: 5,
    title: 'Im Café',
    level: 'A1',
    kind: 'file',
    timed: true,
    passed: 0,
    own: false,
    audio_url: '/audio/nghe/cafe.wav',
    video_id: null,
    segments: CAU,
    segment_count: 3,
    progress: {},
    transcript: null,
    ...doi,
});
const tuyenBai = (doi = {}): Tuyen => () => ({ json: { data: baiMau(doi) } });
const ketQua: Tuyen = (b) => ({ json: { data: { saved: (b as { results: unknown[] }).results.length } } });

const oGo = () => screen.getByLabelText('Gõ lại câu bạn nghe được') as HTMLInputElement;
const go = (chu: string) => fireEvent.change(oGo(), { target: { value: chu } });
const enter = (shift = false) => fireEvent.keyDown(oGo(), { key: 'Enter', shiftKey: shift });
const guiDi = (goi: { method: string; url: string; body: unknown }[]) => goi.filter((g) => g.method === 'POST' && g.url.endsWith('/ket-qua')).map((g) => g.body);

describe('Chép chính tả', () => {
    let play: ReturnType<typeof vi.fn>;
    beforeEach(() => {
        play = vi.fn(() => Promise.resolve());
        vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play as unknown as HTMLMediaElement['play']);
        vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    });
    afterEach(() => vi.restoreAllMocks());

    it('lời thoại không có trong trang trước khi kiểm; Enter kiểm tra, hiện nhãn từng mảnh và tóm tắt; Enter lần nữa sang câu tiếp', async () => {
        const goi = giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai(), 'POST /api/v1/nghe/5/ket-qua': ketQua });
        const { container } = renderApp('/nghe/5');
        expect(await screen.findByText('Câu 1/3')).toBeTruthy();
        for (const c of CAU) expect(container.textContent).not.toContain(c.text.slice(0, 8));

        expect((screen.getByRole('button', { name: 'Kiểm tra' }) as HTMLButtonElement).disabled).toBe(true);
        expect(oGo().getAttribute('lang')).toBe('de');
        expect(oGo().getAttribute('spellcheck')).toBe('false');
        kiemOGoDuc(oGo());
        go('guten morgn');
        enter();
        const ds = await screen.findByRole('list', { name: 'Chấm từng từ' });
        expect(within(ds).getAllByRole('listitem').map((li) => [li.getAttribute('data-loai'), li.textContent])).toEqual([
            ['chinhTa', 'gutenGuten(chính tả)'],
            ['saiGo', 'morgnMorgen(sai)'],
        ]);
        expect(screen.getByText('Sai 1 từ, thiếu 0 từ, thừa 0 từ.').getAttribute('aria-live')).toBe('polite');
        expect(screen.getByRole('heading', { name: 'Đáp án (bấm vào từng từ để tra nghĩa)' })).toBeTruthy();
        await waitFor(() => expect(guiDi(goi)).toEqual([{ results: [{ segment_id: 11, passed: false, score: 50 }] }]));

        enter();
        expect(screen.getByText('Câu 2/3')).toBeTruthy();
        expect(oGo().value).toBe('');
        expect(container.textContent).not.toContain('Kaffee');
    });

    it('G5 tuần 4: Thêm lựa chọn có Rút từ vựng bằng AI khi AI mở và bài có từ 3 câu; AI ẩn hoặc bài 2 câu thì không', async () => {
        const ai = { state: 'ready', consent_version: 'x', limit: 3, used: 0, reset_at: 0 } as const;
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai }) } }), 'GET /api/v1/nghe/5': tuyenBai() });
        const { unmount } = renderAppCoTaiKhoan('/nghe/5');
        fireEvent.click(await screen.findByRole('button', { name: 'Thêm lựa chọn' }));
        const phieu = screen.getByRole('dialog', { name: 'Im Café' });
        expect(within(phieu).getByRole('link', { name: 'Lọc từ vựng bằng AI' }).getAttribute('href')).toBe('/nghe/5/tu-vung');
        expect(within(phieu).queryByRole('button', { name: 'Sửa lời thoại' })).toBeNull();
        unmount();

        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai }) } }), 'GET /api/v1/nghe/5': tuyenBai({ segments: CAU.slice(0, 2), segment_count: 2 }) });
        const lan2 = renderAppCoTaiKhoan('/nghe/5');
        await screen.findByRole('heading', { level: 1, name: 'Im Café' });
        expect(screen.queryByRole('button', { name: 'Thêm lựa chọn' })).toBeNull();
        lan2.unmount();

        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau() } }), 'GET /api/v1/nghe/5': tuyenBai() });
        renderAppCoTaiKhoan('/nghe/5');
        await screen.findByRole('heading', { level: 1, name: 'Im Café' });
        expect(screen.queryByRole('button', { name: 'Thêm lựa chọn' })).toBeNull();
    });

    it('Shift+Enter và nút nghe phát đúng đoạn; đợt 27e: bấm mốc nào thì nghe ngay câu này ở mốc đó, các lần sau giữ mốc', async () => {
        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai() });
        const { container } = renderApp('/nghe/5');
        await screen.findByRole('heading', { level: 1, name: 'Im Café' });
        const audio = container.querySelector('audio')!;
        await waitFor(() => expect((screen.getByRole('button', { name: 'Nghe câu này' }) as HTMLButtonElement).disabled).toBe(false));
        enter(true);
        expect(play).toHaveBeenCalledOnce();
        expect(audio.currentTime).toBe(0);
        expect(audio.playbackRate).toBe(1);
        fireEvent.click(screen.getByRole('radio', { name: '0,75×' }));
        expect(audio.playbackRate).toBe(0.75);
        expect(play).toHaveBeenCalledTimes(2);
        fireEvent.click(screen.getByRole('button', { name: 'Nghe câu này' }));
        expect(audio.playbackRate).toBe(0.75);
        expect(play).toHaveBeenCalledTimes(3);
        // Bấm bằng chuột hay ngón tay không lấy tiêu điểm khỏi ô đang gõ
        expect(fireEvent.mouseDown(screen.getByRole('radio', { name: '1×' }))).toBe(false);
        expect(fireEvent.mouseDown(screen.getByRole('button', { name: 'Nghe câu này' }))).toBe(false);
        // Đang ở 0,75 mà bấm phím nghe chậm thì chậm thêm một bậc, mốc đang chọn không đổi
        fireEvent.keyDown(oGo(), { key: 'Enter', ctrlKey: true });
        expect(audio.playbackRate).toBe(0.5);
        expect(screen.getByRole('radio', { name: '0,75×' }).getAttribute('aria-checked')).toBe('true');
    });

    it('đúng cả câu (kèm nhắc chính tả); bỏ qua câu thì chưa đạt, điểm 0, hiện đáp án; hết bài: số câu đạt, câu chưa đạt, luyện lại câu chưa đạt', async () => {
        const goi = giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai(), 'POST /api/v1/nghe/5/ket-qua': ketQua });
        renderApp('/nghe/5');
        await screen.findByRole('heading', { level: 1, name: 'Im Café' });
        go('Guten Morgen');
        enter();
        expect(await screen.findByText('Đúng cả câu.')).toBeTruthy();
        enter();

        fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua câu này' }));
        expect(screen.getByText('Bạn đã bỏ qua câu này.')).toBeTruthy();
        expect((await screen.findByRole('group', { name: /bấm/i })).textContent).toBe('Ich hätte gern einen Kaffee.');
        fireEvent.click(screen.getByRole('button', { name: 'Câu tiếp' }));

        go('danke schoen');
        enter();
        expect(await screen.findByText('Đúng cả câu. Chú ý chữ hoa và ä, ö, ü, ß.')).toBeTruthy();
        enter();

        expect(screen.getByText('Bạn đạt 2/3 câu.')).toBeTruthy();
        expect(screen.getByText('Câu chưa đạt: 2')).toBeTruthy();
        await waitFor(() => expect(guiDi(goi)).toHaveLength(3));
        expect(guiDi(goi)[1]).toEqual({ results: [{ segment_id: 12, passed: false, score: 0 }] });

        fireEvent.click(screen.getByRole('button', { name: 'Luyện lại câu chưa đạt' }));
        expect(screen.getByText('Câu 1/1')).toBeTruthy();
        go('Ich hätte gern einen Kaffee');
        enter();
        enter();
        expect(screen.getByText('Bạn đạt 1/1 câu.')).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Luyện lại câu chưa đạt' })).toBeNull();
    });

    it('gõ lại câu này: xoá chữ đã gõ, chấm lại', async () => {
        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai(), 'POST /api/v1/nghe/5/ket-qua': ketQua });
        renderApp('/nghe/5');
        await screen.findByRole('heading', { level: 1, name: 'Im Café' });
        go('Guten');
        enter();
        expect(await screen.findByText('Sai 0 từ, thiếu 1 từ, thừa 0 từ.')).toBeTruthy();
        expect(within(screen.getByRole('list', { name: 'Chấm từng từ' })).getByText('Morgen').closest('li')!.getAttribute('data-loai')).toBe('thieu');
        fireEvent.click(screen.getByRole('button', { name: 'Gõ lại câu này' }));
        expect(oGo().value).toBe('');
        expect(oGo().readOnly).toBe(false);
        expect(screen.getByText('Câu 1/3')).toBeTruthy();
    });

    it('?on=1: chỉ đi qua câu có kết quả gần nhất chưa đạt; không còn câu nào thì báo và cho luyện cả bài', async () => {
        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai({ progress: { 12: { passed: false, score: 40 }, 11: { passed: true, score: 100 } } }) });
        const { unmount } = renderApp('/nghe/5?on=1');
        expect(await screen.findByText('Câu 1/1')).toBeTruthy();
        unmount();
        quenDaTai();

        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai({ progress: { 11: { passed: true, score: 100 } } }) });
        renderApp('/nghe/5?on=1');
        expect(await screen.findByText('Bạn đã đạt hết các câu.')).toBeTruthy();
        fireEvent.click(screen.getByRole('button', { name: 'Luyện cả bài' }));
        expect(screen.getByText('Câu 1/3')).toBeTruthy();
        expect(screen.getByTestId('duong-dan').textContent).toBe('/nghe/5');
    });

    it('gửi hỏng thì giữ lại, gửi kèm ở câu sau; hết bài còn dòng chưa gửi thì có câu báo và nút Gửi lại', async () => {
        let hong = true;
        const goi = giaNoiDung({
            'GET /api/v1/nghe/5': tuyenBai({ segments: CAU.slice(0, 2), segment_count: 2 }),
            'POST /api/v1/nghe/5/ket-qua': (b) => (hong ? { status: 500, json: { message: 'lỗi' } } : ketQua(b, new URL('http://x'))),
        });
        renderApp('/nghe/5');
        await screen.findByRole('heading', { level: 1, name: 'Im Café' });
        go('Guten Morgen');
        enter();
        await waitFor(() => expect(guiDi(goi)).toHaveLength(1));
        enter();
        fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua câu này' }));
        await waitFor(() => expect(guiDi(goi)).toHaveLength(2));
        expect(guiDi(goi)[1]).toEqual({
            results: [
                { segment_id: 11, passed: true, score: 100 },
                { segment_id: 12, passed: false, score: 0 },
            ],
        });
        fireEvent.click(screen.getByRole('button', { name: 'Câu tiếp' }));
        expect(await screen.findByText('Còn 2 kết quả chưa lưu được.')).toBeTruthy();

        hong = false;
        fireEvent.click(screen.getByRole('button', { name: 'Gửi lại' }));
        await waitFor(() => expect(screen.queryByText(/chưa lưu được/)).toBeNull());
        expect(guiDi(goi)).toHaveLength(3);
    });

    it('khách xem thử: luyện được, không gửi kết quả', async () => {
        const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ guest: true }) } }), 'GET /api/v1/nghe/5': tuyenBai() });
        renderAppCoTaiKhoan('/nghe/5');
        await screen.findByRole('heading', { level: 1, name: 'Im Café' });
        go('Guten Morgen');
        enter();
        expect(await screen.findByText('Đúng cả câu.')).toBeTruthy();
        expect(guiDi(goi)).toEqual([]);
    });

    it('mất mạng lúc mở: câu báo cần mạng; bài không có: trang không thấy', async () => {
        vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('offline'))));
        const { unmount } = renderApp('/nghe/5');
        expect(await screen.findByText('Cần có mạng để nghe chép chính tả.')).toBeTruthy();
        unmount();

        giaNoiDung({});
        renderApp('/nghe/99');
        await waitFor(() => expect(screen.queryByLabelText('Gõ lại câu bạn nghe được')).toBeNull());
        expect(await screen.findByRole('heading', { level: 1 })).toBeTruthy();
    });

    it('trình phát lỗi: báo video không phát được, nút nghe tắt, vẫn gõ được', async () => {
        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai(), 'POST /api/v1/nghe/5/ket-qua': ketQua });
        const { container } = renderApp('/nghe/5');
        await screen.findByRole('heading', { level: 1, name: 'Im Café' });
        fireEvent(container.querySelector('audio')!, new Event('error'));
        expect(await screen.findByText(/Video không phát được ở đây/)).toBeTruthy();
        expect((screen.getByRole('button', { name: 'Nghe câu này' }) as HTMLButtonElement).disabled).toBe(true);
        go('Guten Morgen');
        enter();
        expect(await screen.findByText('Đúng cả câu.')).toBeTruthy();
    });

    it('bài riêng: sửa lời thoại gửi tên và lời thoại, lưu xong làm lại từ câu 1 với câu mới', async () => {
        const goi = giaNoiDung({
            'GET /api/v1/nghe/5': tuyenBai({ own: true, kind: 'youtube', audio_url: null, video_id: 'aaaaaaaaaaa', transcript: '0:00 Guten Morgen.' }),
            'PUT /api/v1/nghe/5': () => ({
                json: { data: baiMau({ own: true, kind: 'youtube', audio_url: null, video_id: 'aaaaaaaaaaa', title: 'Neu', segments: [{ id: 21, start_ms: 0, end_ms: null, text: 'Hallo.' }], transcript: '0:00 Hallo.' }) },
            }),
        });
        renderApp('/nghe/5');
        fireEvent.click(await screen.findByRole('button', { name: 'Thêm lựa chọn' }));
        fireEvent.click(screen.getByRole('button', { name: 'Sửa lời thoại' }));
        expect((screen.getByLabelText('Lời thoại') as HTMLTextAreaElement).value).toBe('0:00 Guten Morgen.');
        fireEvent.change(screen.getByLabelText('Tên (không bắt buộc)'), { target: { value: 'Neu' } });
        fireEvent.change(screen.getByLabelText('Lời thoại'), { target: { value: '0:00 Hallo.' } });
        fireEvent.click(screen.getByRole('button', { name: 'Lưu' }));
        expect(await screen.findByText('Câu 1/1')).toBeTruthy();
        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Neu');
        expect(goi.find((g) => g.method === 'PUT')?.body).toEqual({ title: 'Neu', transcript: '0:00 Hallo.' });
        // YouTube: nút nghe tắt tới khi tải video
        expect((screen.getByRole('button', { name: 'Nghe câu này' }) as HTMLButtonElement).disabled).toBe(true);
    });

    // Việc từ, nghe, đọc A4: phím tắt
    const nhaCtrl = () => {
        fireEvent.keyDown(window, { key: 'Control', ctrlKey: true });
        fireEvent.keyUp(window, { key: 'Control' });
    };

    it('nhả riêng Ctrl nghe lại tốc độ 1; Ctrl+Enter nghe chậm; có danh sách phím tắt và tab lời thoại', async () => {
        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai() });
        const { container } = renderApp('/nghe/5');
        await screen.findByRole('heading', { level: 1, name: 'Im Café' });
        const audio = container.querySelector('audio')!;
        await waitFor(() => expect((screen.getByRole('button', { name: 'Nghe câu này' }) as HTMLButtonElement).disabled).toBe(false));
        fireEvent.keyDown(oGo(), { key: 'Enter', ctrlKey: true });
        expect(play).toHaveBeenCalledOnce();
        expect(audio.playbackRate).toBe(0.75);
        nhaCtrl();
        expect(play).toHaveBeenCalledTimes(2);
        expect(audio.playbackRate).toBe(1);
        expect(oGo().value).toBe('');
        expect(screen.getByText('Phím tắt')).toBeTruthy();
        expect(screen.getByText('Nghe chậm', { selector: 'dd' })).toBeTruthy();
        const tab = within(screen.getByRole('navigation', { name: 'Cách luyện' }));
        expect(tab.getAllByRole('link').map((x) => [x.textContent, x.getAttribute('href'), x.getAttribute('aria-current')])).toEqual([
            ['Lời thoại', '/nghe/5/loi-thoai', null],
            ['Chép chính tả', '/nghe/5', 'page'],
        ]);
    });

    it('Esc sau khi kiểm thì gõ lại; Esc khi chưa kiểm không làm gì', async () => {
        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai(), 'POST /api/v1/nghe/5/ket-qua': ketQua });
        renderApp('/nghe/5');
        await screen.findByRole('heading', { level: 1, name: 'Im Café' });
        go('Guten');
        fireEvent.keyDown(oGo(), { key: 'Escape' });
        expect(oGo().value).toBe('Guten');
        enter();
        expect(await screen.findByText('Sai 0 từ, thiếu 1 từ, thừa 0 từ.')).toBeTruthy();
        fireEvent.keyDown(oGo(), { key: 'Escape' });
        expect(oGo().value).toBe('');
        expect(oGo().readOnly).toBe(false);
        expect(screen.getByText('Câu 1/3')).toBeTruthy();
    });

    it('bài không mốc hoặc đang sửa lời thoại: Ctrl không phát', async () => {
        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai({ timed: false, own: true, transcript: 'Guten Morgen.' }) });
        renderApp('/nghe/5');
        await screen.findByRole('heading', { level: 1, name: 'Im Café' });
        nhaCtrl();
        fireEvent.click(screen.getByRole('button', { name: 'Thêm lựa chọn' }));
        fireEvent.click(screen.getByRole('button', { name: 'Sửa lời thoại' }));
        nhaCtrl();
        expect(play).not.toHaveBeenCalled();
        // Đang sửa thì không còn mục sửa trong phiếu
        expect(screen.queryByRole('button', { name: 'Thêm lựa chọn' })).toBeNull();
    });
});
