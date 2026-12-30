// Việc từ, nghe, đọc A4: màn Lời thoại (danh sách câu, câu đang chọn, phát theo câu, lặp, chậm, phím tắt, bài không mốc).
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Tuyen } from '../../../test/fakeApi';
import { giaNoiDung } from '../../../test/noiDungGia';
import { renderApp } from '../../../test/render';
import { fakeSpeech } from '../../../test/fakeSpeech';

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

describe('Lời thoại', () => {
    let play: ReturnType<typeof vi.fn>;
    let pause: ReturnType<typeof vi.fn>;
    beforeEach(() => {
        play = vi.fn(() => Promise.resolve());
        pause = vi.fn();
        vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play as unknown as HTMLMediaElement['play']);
        vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(pause as unknown as HTMLMediaElement['pause']);
    });
    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    const mo = async (doi = {}) => {
        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai(doi) });
        const r = renderApp('/nghe/5/loi-thoai');
        await screen.findByRole('heading', { level: 1, name: 'Im Café' });
        const audio = r.container.querySelector('audio')!;
        return { ...r, audio };
    };
    const ds = () => within(screen.getByRole('list', { name: 'Các câu của bài' }));
    const dangChon = () => ds().getAllByRole('listitem').findIndex((li) => li.getAttribute('aria-current') === 'true');
    const phim = (key: string, target: Element = document.body) => fireEvent.keyDown(target, { key });
    const moc = () => screen.getAllByRole('radio').find((x) => x.getAttribute('aria-checked') === 'true')?.textContent;
    const bao = (audio: HTMLAudioElement, su: string) => act(() => void audio.dispatchEvent(new Event(su)));

    it('đủ câu, câu 1 đang chọn, chưa tự phát; bấm câu 2 thì phát từ mốc câu 2 tới hết, câu 2 được chọn; tab sang chép chính tả', async () => {
        const { audio } = await mo();
        expect(ds().getAllByRole('listitem').map((li) => li.textContent)).toEqual(CAU.map((c) => c.text));
        expect(document.querySelectorAll('[data-chu]')).toHaveLength(0);
        expect(dangChon()).toBe(0);
        expect(screen.getByText('1 / 3')).toBeTruthy();
        expect(play).not.toHaveBeenCalled();
        expect(screen.getByRole('link', { name: 'Lời thoại' }).getAttribute('aria-current')).toBe('page');
        expect(screen.getByRole('link', { name: 'Chép chính tả' }).getAttribute('href')).toBe('/nghe/5');

        await waitFor(() => expect((screen.getByRole('button', { name: 'Nghe từ câu 2' }) as HTMLButtonElement).disabled).toBe(false));
        fireEvent.click(screen.getByRole('button', { name: 'Nghe từ câu 2' }));
        expect(play).toHaveBeenCalledOnce();
        expect(audio.currentTime).toBe(3);
        expect(dangChon()).toBe(1);
        expect(screen.getByText('2 / 3')).toBeTruthy();
        // Không lặp: phát qua mốc cuối câu 2 vẫn không dừng
        audio.currentTime = 7.5;
        bao(audio, 'timeupdate');
        expect(pause).not.toHaveBeenCalled();
    });

    it('→ ← đổi câu và phát; Space phát rồi dừng; câu đang chọn chạy theo vị trí phát', async () => {
        const { audio } = await mo();
        await waitFor(() => expect((screen.getByRole('button', { name: 'Câu sau' }) as HTMLButtonElement).disabled).toBe(false));
        // Đồng hồ giả chỉ từ đây (vòng theo vị trí phát), để lúc nạp bài chạy như thật
        // Chờ màn gắn xong phím theo trạng thái mới (nút sáng lên trước, phím gắn ngay sau)
        await act(async () => {});
        vi.useFakeTimers({ shouldAdvanceTime: true });
        phim('ArrowRight');
        expect(dangChon()).toBe(1);
        phim('ArrowRight');
        phim('ArrowRight');
        expect(dangChon()).toBe(2);
        phim('ArrowLeft');
        expect(dangChon()).toBe(1);
        expect(play).toHaveBeenCalledTimes(4);

        bao(audio, 'play');
        expect(screen.getByRole('button', { name: 'Dừng' })).toBeTruthy();
        audio.currentTime = 7.2;
        await act(async () => {
            await vi.advanceTimersByTimeAsync(300);
        });
        expect(dangChon()).toBe(2);
        phim(' ');
        expect(pause).toHaveBeenCalled();
        bao(audio, 'pause');
        // Dừng rồi Space thì phát tiếp từ chỗ cũ
        const truoc = play.mock.calls.length;
        phim(' ');
        expect(play).toHaveBeenCalledTimes(truoc + 1);
        expect(audio.currentTime).toBe(7.2);
    });

    it('R bật lặp: phát có mốc cuối, tới cuối câu thì phát lại; người học dừng thì không phát lại', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const { audio } = await mo();
        await waitFor(() => expect((screen.getByRole('button', { name: 'Phát' }) as HTMLButtonElement).disabled).toBe(false));
        phim('r');
        expect(screen.getByRole('button', { name: 'Lặp lại câu này' }).getAttribute('aria-pressed')).toBe('true');
        phim('ArrowRight');
        bao(audio, 'play');
        audio.currentTime = 7.1;
        bao(audio, 'timeupdate');
        expect(pause).toHaveBeenCalledOnce();
        bao(audio, 'pause');
        const truoc = play.mock.calls.length;
        await act(async () => {
            await vi.advanceTimersByTimeAsync(450);
        });
        expect(play).toHaveBeenCalledTimes(truoc + 1);
        expect(audio.currentTime).toBe(3);

        bao(audio, 'play');
        phim(' ');
        bao(audio, 'pause');
        await act(async () => {
            await vi.advanceTimersByTimeAsync(1000);
        });
        expect(play).toHaveBeenCalledTimes(truoc + 1);
    });

    it('S đổi tốc độ 0,75 rồi 1; đang gõ trong ô hay trong câu bấm-để-tra thì phím không ăn', async () => {
        const { audio, container } = await mo();
        await waitFor(() => expect((screen.getByRole('button', { name: 'Phát' }) as HTMLButtonElement).disabled).toBe(false));
        phim('s');
        expect(audio.playbackRate).toBe(0.75);
        expect(moc()).toBe('0,75×');
        phim('S');
        expect(audio.playbackRate).toBe(1);

        const nhom = container.querySelector('[role="group"]')!;
        phim('ArrowRight', nhom);
        expect(dangChon()).toBe(0);
        const o = document.createElement('input');
        document.body.append(o);
        phim('s', o);
        phim(' ', o);
        expect(audio.playbackRate).toBe(1);
        expect(play).not.toHaveBeenCalled();
        o.remove();
        expect(screen.getByText('Phím tắt')).toBeTruthy();
    });

    it('đợt 27e: năm mốc tốc độ, bấm mốc nào file chạy mốc đó; phím S qua lại giữa 0,75 và mốc đang chọn; ← → trong dãy chỉ đổi mốc', async () => {
        const { audio, unmount } = await mo();
        await waitFor(() => expect((screen.getByRole('button', { name: 'Phát' }) as HTMLButtonElement).disabled).toBe(false));
        const day = screen.getByRole('radiogroup', { name: 'Tốc độ' });
        expect(within(day).getAllByRole('radio').map((x) => x.textContent)).toEqual(['0,5×', '0,75×', '1×', '1,25×', '1,5×']);
        expect(moc()).toBe('1×');
        fireEvent.click(screen.getByRole('radio', { name: '1,25×' }));
        expect(audio.playbackRate).toBe(1.25);
        expect(audio.defaultPlaybackRate).toBe(1.25);
        phim('s');
        expect(audio.playbackRate).toBe(0.75);
        phim('s');
        expect(audio.playbackRate).toBe(1.25);

        phim('ArrowRight', screen.getByRole('radio', { name: '1,25×' }));
        expect(audio.playbackRate).toBe(1.5);
        expect(document.activeElement).toBe(screen.getByRole('radio', { name: '1,5×' }));
        expect(dangChon()).toBe(0);
        expect(play).not.toHaveBeenCalled();
        unmount();

        // Mở bài khác: mốc vẫn như vừa chọn, máy phát nhận ngay
        const lai = await mo();
        expect(moc()).toBe('1,5×');
        await waitFor(() => expect(lai.audio.playbackRate).toBe(1.5));
    });

    it('đợt 27e: mở từ một bài của lộ trình thì nút trên ảnh ghi Về bài đang học, sang chép chính tả vẫn giữ đường về', async () => {
        giaNoiDung({ 'GET /api/v1/nghe/5': tuyenBai() });
        const ve = encodeURIComponent('/khoa-hoc/K05/S02/hoc?b=3');
        const r = renderApp(`/nghe/5/loi-thoai?ve=${ve}`);
        expect((await screen.findByRole('link', { name: 'Về bài đang học' })).getAttribute('href')).toBe('/khoa-hoc/K05/S02/hoc?b=3');
        expect(screen.getByRole('link', { name: 'Chép chính tả' }).getAttribute('href')).toBe(`/nghe/5?ve=${ve}`);
        r.unmount();
        renderApp('/nghe/5/loi-thoai?ve=https://evil.example');
        expect((await screen.findByRole('link', { name: 'Về danh sách bài nghe' })).getAttribute('href')).toBe('/nghe');
    });

    it('bài không mốc: chỉ có chữ, câu báo, không nút, phím không ăn', async () => {
        await mo({ timed: false });
        expect(screen.getByText('Bài này không có mốc thời gian nên không nghe theo từng câu được.')).toBeTruthy();
        expect(ds().getAllByRole('listitem')).toHaveLength(3);
        expect(screen.queryByRole('button', { name: /Nghe từ câu/ })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Phát' })).toBeNull();
        phim(' ');
        expect(play).not.toHaveBeenCalled();
    });

    it('YouTube chưa tải video: nút phát tắt', async () => {
        await mo({ kind: 'youtube', audio_url: null, video_id: 'aaaaaaaaaaa' });
        expect((screen.getByRole('button', { name: 'Phát' }) as HTMLButtonElement).disabled).toBe(true);
        expect((screen.getByRole('button', { name: 'Nghe từ câu 1' }) as HTMLButtonElement).disabled).toBe(true);
    });

    it('bài không có: trang không thấy', async () => {
        giaNoiDung({ 'GET /api/v1/nghe/9': () => ({ status: 404, json: { message: 'x' } }) });
        renderApp('/nghe/9/loi-thoai');
        expect(await screen.findByRole('heading', { level: 1, name: /Không tìm thấy/ })).toBeTruthy();
    });

    it('đợt 7a: câu có người nói (đậm) và bản dịch tiếng Anh; câu không có thì như cũ', async () => {
        await mo({
            segments: [
                { id: 11, start_ms: 0, end_ms: 3000, text: 'Guten Morgen.', speaker: 'Frau Weber', translation: 'Good morning.' },
                { id: 12, start_ms: 3000, end_ms: null, text: 'Hallo.' },
            ],
            segment_count: 2,
        });
        const dong = ds().getAllByRole('listitem');
        expect(within(dong[0]).getByText('Frau Weber').tagName).toBe('STRONG');
        expect(within(dong[0]).getByText('Good morning.').getAttribute('lang')).toBe('en');
        expect(dong[1].querySelector('strong')).toBeNull();
        expect(dong[1].querySelector('[lang="en"]')).toBeNull();
    });

    it('đợt 7b: bài giọng máy: bấm câu 2 thì giọng máy đọc từ câu 2, không có audio', async () => {
        const s = fakeSpeech();
        const { audio } = await mo({
            kind: 'tts',
            audio_url: null,
            segments: CAU.map((c, i) => ({ ...c, start_ms: i * 10000, end_ms: i * 10000 + 9999 })),
        });
        expect(audio).toBeNull();
        await waitFor(() => expect((screen.getByRole('button', { name: 'Nghe từ câu 2' }) as HTMLButtonElement).disabled).toBe(false));
        fireEvent.click(screen.getByRole('button', { name: 'Nghe từ câu 2' }));
        await act(() => new Promise((r) => setTimeout(r, 0)));
        expect(s.spoken.map((u) => u.text)).toEqual(['Ich hätte gern einen Kaffee.']);
        expect(dangChon()).toBe(1);

        // Đợt 18b: trình duyệt báo từng chữ thì tô đúng chữ đó
        const chu = (o: string) => [...document.querySelectorAll(`[data-chu="${o}"]`)].map((x) => x.textContent);
        act(() => void s.boundary(10));
        expect(chu('da')).toEqual(['Ich', 'hätte']);
        expect(chu('nay')).toEqual(['gern']);
        expect(chu('chua')).toEqual(['einen', 'Kaffee.']);
        expect(ds().getAllByRole('listitem').map((li) => li.dataset.dong)).toEqual(['da', 'nay', 'chua']);
        // Đọc xong câu 2 thì câu 3 sáng ngay
        await act(async () => s.finish());
        expect(dangChon()).toBe(2);
        vi.unstubAllGlobals();
    });

    it('đợt 18b: máy không có giọng Đức: báo cách thêm giọng, không tô câu nào', async () => {
        fakeSpeech([]);
        await mo({ kind: 'tts', audio_url: null, segments: CAU.map((c, i) => ({ ...c, start_ms: i * 10000, end_ms: i * 10000 + 9999 })) });
        await waitFor(() => expect((screen.getByRole('button', { name: 'Phát' }) as HTMLButtonElement).disabled).toBe(false));
        fireEvent.click(screen.getByRole('button', { name: 'Phát' }));
        expect((await screen.findByRole('alert')).textContent).toBeTruthy();
        expect(dangChon()).toBe(-1);
        expect(document.querySelectorAll('[data-chu]')).toHaveLength(0);
        vi.unstubAllGlobals();
    });
});
