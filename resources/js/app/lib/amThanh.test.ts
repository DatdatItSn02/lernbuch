import { act, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeSpeech } from '../../test/fakeSpeech';
import { AudioButton } from '../components/AudioButton';
import { TOC_DO_CHAM, dungPhat, nghe } from './amThanh';

// Mục tự kiểm 11 (G3 tuần 2 đổi thứ tự): từ đọc bằng giọng tiếng Đức của trình duyệt trước, cùng giọng với câu ví dụ;
// file Piper là dự phòng khi máy không có giọng Đức, giọng lỗi, hoặc mất mạng với giọng qua mạng.
// Không có giọng và không có file thì báo nhẹ, trang không lỗi.

/** Thẻ <audio> giả: ghi địa chỉ và tốc độ, test tự báo phát xong hay lỗi. */
class AudioGia {
    static cacLan: AudioGia[] = [];
    static play: (a: AudioGia) => Promise<void> = () => Promise.resolve();
    src: string;
    playbackRate = 1;
    preservesPitch = false;
    preload = '';
    paused = true;
    private nghe: Record<string, (() => void)[]> = {};
    constructor(src: string) {
        this.src = src;
        AudioGia.cacLan.push(this);
    }
    addEventListener(ten: string, fn: () => void) {
        (this.nghe[ten] ??= []).push(fn);
    }
    play() {
        this.paused = false;
        return AudioGia.play(this);
    }
    pause() {
        this.paused = true;
    }
    bao(ten: 'ended' | 'error') {
        this.nghe[ten]?.forEach((f) => f());
    }
}

const URL_FILE = '/audio/de_DE-thorsten-medium/2a/2aa53b81696a0f3cca04aca687df1cfa4409c930.mp3';
const cuoi = () => AudioGia.cacLan[AudioGia.cacLan.length - 1];
const nhip = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
    AudioGia.cacLan = [];
    AudioGia.play = () => Promise.resolve();
    vi.stubGlobal('Audio', AudioGia);
});

afterEach(() => {
    dungPhat();
    vi.unstubAllGlobals();
});

describe('nghe: giọng trình duyệt trước, file Piper dự phòng', () => {
    it('1. máy có giọng Đức, thẻ có file: đọc bằng giọng trình duyệt, không tạo Audio; nghe chậm ở 0,6', async () => {
        const synth = fakeSpeech();
        const kq = nghe('das Brötchen', { url: URL_FILE, cham: true });
        expect(synth.spoken.map((u) => [u.text, u.rate])).toEqual([['das Brötchen', 0.6]]);
        synth.finish();
        expect(await kq).toBe('ok');
        expect(AudioGia.cacLan).toHaveLength(0);
    });

    it('2. máy có giọng nam và nữ: từ và câu ví dụ cùng một giọng nữ', async () => {
        const synth = fakeSpeech([
            { lang: 'de-DE', name: 'Microsoft Stefan - German (Germany)' },
            { lang: 'de-DE', name: 'Microsoft Katja - German (Germany)' },
        ]);
        const tu = nghe('das Brötchen', { url: URL_FILE });
        synth.finish();
        expect(await tu).toBe('ok');
        const cau = nghe('Ich kaufe ein Brötchen.');
        synth.finish();
        expect(await cau).toBe('ok');
        const giong = synth.spoken.map((u) => (u.voice as { name: string }).name);
        expect(giong).toEqual(['Microsoft Katja - German (Germany)', 'Microsoft Katja - German (Germany)']);
        expect(AudioGia.cacLan).toHaveLength(0);
    });

    it('3. máy không có giọng Đức, có file: phát file; nghe chậm 0,65, giữ cao độ', async () => {
        const synth = fakeSpeech([{ lang: 'en-US', name: 'Sam' }]);
        const kq = nghe('zählen', { url: URL_FILE, cham: true });
        await nhip();
        expect(cuoi().src).toBe(URL_FILE);
        expect(cuoi().playbackRate).toBe(TOC_DO_CHAM);
        expect(cuoi().preservesPitch).toBe(true);
        cuoi().bao('ended');
        expect(await kq).toBe('ok');
        expect(synth.spoken).toHaveLength(0);
    });

    it('4. trình duyệt không có speechSynthesis, có file: phát file ngay, không ném lỗi', async () => {
        const kq = nghe('zahlen', { url: URL_FILE });
        expect(cuoi().src).toBe(URL_FILE);
        cuoi().bao('ended');
        expect(await kq).toBe('ok');
    });

    it('5. giọng trình duyệt lỗi thật, có file: phát file', async () => {
        const synth = fakeSpeech();
        const kq = nghe('die Zahl', { url: URL_FILE });
        synth.fail('synthesis-failed');
        await nhip();
        expect(cuoi().src).toBe(URL_FILE);
        cuoi().bao('ended');
        expect(await kq).toBe('ok');
    });

    it('6. bấm nghe lần nữa khi đang đọc: lần trước interrupted, không rơi xuống file', async () => {
        const synth = fakeSpeech();
        const dau = nghe('das Brot', { url: URL_FILE });
        const sau = nghe('das Brot', { url: URL_FILE });
        expect(await dau).toBe('interrupted');
        synth.finish();
        expect(await sau).toBe('ok');
        expect(AudioGia.cacLan).toHaveLength(0);
        expect(synth.spoken).toHaveLength(2);
    });

    it('7. không giọng Đức, file 404: trả no-voice (lời nhắc của giọng trình duyệt), không ném lỗi', async () => {
        fakeSpeech([{ lang: 'en-US', name: 'Sam' }]);
        const kq = nghe('die Zahl', { url: URL_FILE });
        await nhip();
        cuoi().bao('error');
        expect(await kq).toBe('no-voice');
    });

    it('8. không giọng Đức, không file: no-voice; trình duyệt chặn phát file cũng vậy', async () => {
        fakeSpeech([{ lang: 'en-US', name: 'Sam' }]);
        expect(await nghe('die Zahl')).toBe('no-voice');
        expect(AudioGia.cacLan).toHaveLength(0);
        AudioGia.play = () => Promise.reject(new DOMException('chặn tự phát', 'NotAllowedError'));
        expect(await nghe('die Zahl', { url: URL_FILE })).toBe('no-voice');
    });

    it('9. mất mạng với giọng qua mạng: phát file ngay; giọng cài trên máy thì vẫn đọc bằng giọng trình duyệt', async () => {
        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
        const mang = fakeSpeech([{ lang: 'de-DE', name: 'Google Deutsch', localService: false }]);
        const kq = nghe('das Brot', { url: URL_FILE });
        expect(mang.spoken).toHaveLength(0);
        expect(cuoi().src).toBe(URL_FILE);
        cuoi().bao('ended');
        expect(await kq).toBe('ok');

        const may = fakeSpeech([{ lang: 'de-DE', name: 'Anna', localService: true }]);
        const kq2 = nghe('das Brot', { url: URL_FILE });
        expect(may.spoken.map((u) => u.text)).toEqual(['das Brot']);
        may.finish();
        expect(await kq2).toBe('ok');
        expect(AudioGia.cacLan).toHaveLength(1);
    });

    it('9b. mất mạng, giọng qua mạng mà thẻ không có file: vẫn thử giọng trình duyệt', async () => {
        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
        const synth = fakeSpeech([{ lang: 'de-DE', name: 'Google Deutsch', localService: false }]);
        const kq = nghe('das Brot');
        expect(synth.spoken).toHaveLength(1);
        synth.finish();
        expect(await kq).toBe('ok');
    });

    it('10. file dự phòng đang phát rồi bấm nghe lại: file dừng, lần trước interrupted', async () => {
        fakeSpeech([{ lang: 'en-US', name: 'Sam' }]);
        const dau = nghe('das Brot', { url: URL_FILE });
        await nhip();
        const truoc = cuoi();
        const sau = nghe('das Brot', { url: URL_FILE });
        expect(truoc.paused).toBe(true);
        expect(await dau).toBe('interrupted');
        await nhip();
        cuoi().bao('ended');
        expect(await sau).toBe('ok');
        expect(AudioGia.cacLan).toHaveLength(2);
    });
});

describe('nút nghe với file audio', () => {
    it('file lỗi, máy không có giọng Đức: nút báo nhẹ cách thêm giọng, trang vẫn dùng được', async () => {
        fakeSpeech([]);
        render(createElement(AudioButton, { text: 'das Brötchen', url: URL_FILE }));
        const nut = screen.getByRole('button', { name: 'Nghe' });
        await act(async () => {
            fireEvent.click(nut);
            await new Promise((r) => setTimeout(r, 1600));
            cuoi().bao('error');
            await nhip();
        });
        expect(screen.getByRole('status').textContent).toContain('chưa có giọng đọc tiếng Đức');
        expect(nut.getAttribute('aria-busy')).toBe('false');
    });

    it('có file và có giọng Đức: bấm nghe chậm thì đọc bằng giọng trình duyệt ở 0,6, không phát file', async () => {
        const synth = fakeSpeech();
        render(createElement(AudioButton, { text: 'das Brötchen', url: URL_FILE, slow: true }));
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Nghe chậm' }));
        });
        expect(synth.spoken.map((u) => [u.text, u.rate])).toEqual([['das Brötchen', 0.6]]);
        await act(async () => synth.finish());
        expect(AudioGia.cacLan).toHaveLength(0);
        expect(screen.queryByRole('status')).toBeNull();
    });

    it('có file, máy không có giọng Đức: nút phát file, không báo gì', async () => {
        fakeSpeech([{ lang: 'en-US', name: 'Sam' }]);
        render(createElement(AudioButton, { text: 'das Brötchen', url: URL_FILE }));
        await act(async () => {
            fireEvent.click(screen.getByRole('button', { name: 'Nghe' }));
            await nhip();
        });
        expect(cuoi().src).toBe(URL_FILE);
        await act(async () => cuoi().bao('ended'));
        expect(screen.queryByRole('status')).toBeNull();
    });
});
