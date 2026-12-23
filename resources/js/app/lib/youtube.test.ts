import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CHO_TOI_DA_MS, duongNhung, GOC_YT, mayFile, mayYouTube, type TrangThaiPhat } from './youtube';

describe('trình phát YouTube qua postMessage', () => {
    let iframe: HTMLIFrameElement;
    let gui: ReturnType<typeof vi.fn>;
    let trangThai: TrangThaiPhat[];

    /** Các lệnh đã gửi tới iframe (đã đọc JSON). */
    const daGui = () => gui.mock.calls.map(([tin, dich]) => ({ ...(JSON.parse(tin as string) as { event?: string; func?: string; args?: unknown[]; id?: string; channel?: string }), dich }));
    const tinVe = (data: unknown, doi: Partial<MessageEventInit> = {}) =>
        window.dispatchEvent(new MessageEvent('message', { origin: GOC_YT, source: iframe.contentWindow, data, ...doi }));

    beforeEach(() => {
        vi.useFakeTimers();
        iframe = document.createElement('iframe');
        document.body.append(iframe);
        gui = vi.fn();
        iframe.contentWindow!.postMessage = gui as unknown as Window['postMessage'];
        trangThai = [];
    });
    afterEach(() => {
        iframe.remove();
        vi.useRealTimers();
    });

    it('đường dẫn nhúng: youtube-nocookie, enablejsapi, playsinline, origin của app', () => {
        expect(duongNhung('aaaaaaaaaaa', 'https://lernbuch.test')).toBe(
            'https://www.youtube-nocookie.com/embed/aaaaaaaaaaa?enablejsapi=1&playsinline=1&rel=0&origin=https%3A%2F%2Flernbuch.test',
        );
    });

    it('gửi listening mỗi 250 ms tới khi có tin đầu tiên; onReady thành san-sang; mọi tin gửi tới đúng tên miền', () => {
        const may = mayYouTube(iframe, (s) => trangThai.push(s), 'x');
        may.batDau();
        vi.advanceTimersByTime(600);
        expect(daGui()).toHaveLength(3);
        expect(daGui()[0]).toEqual({ event: 'listening', id: 'x', channel: 'widget', dich: GOC_YT });

        tinVe(JSON.stringify({ event: 'onReady' }));
        vi.advanceTimersByTime(CHO_TOI_DA_MS);
        expect(daGui()).toHaveLength(3);
        expect(trangThai).toEqual(['san-sang']);
        may.huy();
    });

    it('phat: seekTo đúng giây rồi playVideo; currentTime qua mốc cuối thì pauseVideo một lần; đổi mốc tốc độ; trạng thái theo playerState', () => {
        const may = mayYouTube(iframe, (s) => trangThai.push(s));
        may.batDau();
        tinVe(JSON.stringify({ event: 'onReady' }));
        gui.mockClear();

        may.phat(3000, 7000);
        may.datTocDo(0.75);
        may.datTocDo(1.5);
        expect(daGui().map((t) => [t.func, t.args])).toEqual([
            ['seekTo', [3, true]],
            ['playVideo', []],
            ['setPlaybackRate', [0.75]],
            ['setPlaybackRate', [1.5]],
        ]);

        gui.mockClear();
        tinVe(JSON.stringify({ event: 'infoDelivery', info: { currentTime: 5, playerState: 1 } }));
        expect(daGui()).toHaveLength(0);
        tinVe(JSON.stringify({ event: 'infoDelivery', info: { currentTime: 7.02 } }));
        tinVe(JSON.stringify({ event: 'infoDelivery', info: { currentTime: 7.3, playerState: 2 } }));
        expect(daGui().map((t) => t.func)).toEqual(['pauseVideo']);
        expect(trangThai).toEqual(['san-sang', 'dang-phat', 'dung']);

        gui.mockClear();
        may.phat(0, null);
        tinVe(JSON.stringify({ event: 'infoDelivery', info: { currentTime: 999 } }));
        expect(daGui().map((t) => t.func)).toEqual(['seekTo', 'playVideo']);
        may.huy();
    });

    it('bỏ qua tin sai origin, sai source, không phải JSON; 5 giây không có tin hợp lệ thì loi', () => {
        const may = mayYouTube(iframe, (s) => trangThai.push(s));
        may.batDau();
        tinVe(JSON.stringify({ event: 'onReady' }), { origin: 'https://www.youtube.com' });
        tinVe(JSON.stringify({ event: 'onReady' }), { source: window });
        tinVe('không phải json');
        vi.advanceTimersByTime(CHO_TOI_DA_MS - 1);
        expect(trangThai).toEqual([]);
        vi.advanceTimersByTime(1);
        expect(trangThai).toEqual(['loi']);
        const soLan = gui.mock.calls.length;
        vi.advanceTimersByTime(2000);
        expect(gui.mock.calls.length).toBe(soLan);
        may.huy();
    });

    it('onError (video riêng tư, không cho nhúng) thành loi; huỷ rồi thì không nghe tin nữa', () => {
        const may = mayYouTube(iframe, (s) => trangThai.push(s));
        may.batDau();
        tinVe(JSON.stringify({ event: 'onError', info: 150 }));
        expect(trangThai).toEqual(['loi']);
        may.huy();
        tinVe(JSON.stringify({ event: 'onReady' }));
        expect(trangThai).toEqual(['loi']);
    });
});

describe('vị trí và phát tiếp (việc từ, nghe, đọc A2)', () => {
    it('YouTube: chưa có tin thì null, nhớ currentTime gần nhất; tiepTuc gửi playVideo', () => {
        const iframe = document.createElement('iframe');
        document.body.append(iframe);
        const gui = vi.fn();
        iframe.contentWindow!.postMessage = gui as unknown as Window['postMessage'];
        const may = mayYouTube(iframe, () => {}, 'x');
        expect(may.viTriMs()).toBeNull();
        window.dispatchEvent(new MessageEvent('message', { origin: GOC_YT, source: iframe.contentWindow, data: JSON.stringify({ event: 'infoDelivery', info: { currentTime: 4.25 } }) }));
        expect(may.viTriMs()).toBe(4250);
        window.dispatchEvent(new MessageEvent('message', { origin: GOC_YT, source: iframe.contentWindow, data: JSON.stringify({ event: 'infoDelivery', info: { playerState: 1 } }) }));
        expect(may.viTriMs()).toBe(4250);
        may.tiepTuc();
        expect(JSON.parse(gui.mock.calls.at(-1)![0] as string)).toMatchObject({ event: 'command', func: 'playVideo' });
        may.huy();
        iframe.remove();
    });

    it('file: vị trí theo currentTime; tiepTuc gọi play mà không đổi currentTime', () => {
        const audio = document.createElement('audio');
        const play = vi.fn(() => Promise.resolve());
        audio.play = play as unknown as HTMLMediaElement['play'];
        const may = mayFile(audio, () => {});
        audio.currentTime = 2.5;
        expect(may.viTriMs()).toBe(2500);
        may.tiepTuc();
        expect(play).toHaveBeenCalledTimes(1);
        expect(audio.currentTime).toBe(2.5);
        may.huy();
    });
});

describe('trình phát file', () => {
    it('đặt currentTime, phát, dừng ở mốc cuối, đổi playbackRate; lỗi tải thành loi', () => {
        const audio = document.createElement('audio');
        const play = vi.fn(() => Promise.resolve());
        const pause = vi.fn();
        Object.assign(audio, { play, pause });
        const trangThai: TrangThaiPhat[] = [];
        const may = mayFile(audio, (s) => trangThai.push(s));

        may.phat(3000, 7000);
        expect(audio.currentTime).toBe(3);
        expect(play).toHaveBeenCalledOnce();
        audio.currentTime = 6.5;
        audio.dispatchEvent(new Event('timeupdate'));
        expect(pause).not.toHaveBeenCalled();
        audio.currentTime = 7;
        audio.dispatchEvent(new Event('timeupdate'));
        audio.dispatchEvent(new Event('timeupdate'));
        expect(pause).toHaveBeenCalledOnce();

        may.datTocDo(0.75);
        expect(audio.playbackRate).toBe(0.75);
        audio.dispatchEvent(new Event('error'));
        expect(trangThai).toEqual(['loi']);
        may.huy();
        audio.dispatchEvent(new Event('error'));
        expect(trangThai).toEqual(['loi']);
    });
});
