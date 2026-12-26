import { act, fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeAudio } from '../../test/fakeAudio';
import { fakeSpeech } from '../../test/fakeSpeech';
import { AudioButton } from '../components/AudioButton';
import { batDauNghe, CHO_FILE_MS, datTocDoFile, dungPhat, nghe, phanDaPhat, taiTruocGiong, TOC_DO_CHAM } from './amThanh';
import { datThuMucGiong, diaChiGiong } from './giongDoc';

// Giọng đọc tạo sẵn (docs/viec-giong-lernbuch.md): file của giọng Lernbuch trước, giọng tiếng Đức của máy là dự phòng.
const nhip = () => new Promise((r) => setTimeout(r, 0));

afterEach(() => vi.useRealTimers());

describe('nghe: file của giọng Lernbuch trước', () => {
    it('web có bộ giọng: phát file theo địa chỉ tính từ chữ, không dùng giọng của máy', async () => {
        const synth = fakeSpeech();
        const am = fakeAudio();
        datThuMucGiong('/audio');
        const kq = nghe('das Brötchen');
        // Phát ngay trong lượt bấm (iPhone chặn nếu chờ sang nhịp sau)
        expect(am.cacLan).toEqual([{ url: diaChiGiong('das Brötchen'), tocDo: 1 }]);
        am.xong();
        expect(await kq).toBe('ok');
        expect(synth.spoken).toHaveLength(0);
    });

    it('thẻ còn địa chỉ file của giọng cũ thì bỏ qua, vẫn đọc giọng Lernbuch; nghe chậm ở 0,75, giữ cao độ', async () => {
        const am = fakeAudio();
        datThuMucGiong('/audio');
        const kq = nghe('das Brötchen', { url: '/audio/de_DE-kerstin-low/2a/2aa53b81696a0f3cca04aca687df1cfa4409c930.mp3', cham: true });
        expect(am.cacLan).toEqual([{ url: diaChiGiong('das Brötchen'), tocDo: TOC_DO_CHAM }]);
        expect(am.the?.playbackRate).toBe(TOC_DO_CHAM);
        expect(am.the?.preservesPitch).toBe(true);
        am.xong();
        expect(await kq).toBe('ok');
    });

    it('máy chủ không có file (thẻ tự viết): đọc bằng giọng của máy; lần sau không hỏi lại', async () => {
        const synth = fakeSpeech();
        const am = fakeAudio({ thieu: () => true });
        datThuMucGiong('/audio');
        for (const lan of [1, 2]) {
            const kq = nghe('der Quatschkram');
            await nhip();
            synth.finish();
            expect(await kq, `lần ${lan}`).toBe('ok');
        }
        expect(synth.spoken).toHaveLength(2);
        expect(am.cacLan).toHaveLength(1);
    });

    it('mất mạng: đọc bằng giọng của máy, có mạng lại thì vẫn thử file', async () => {
        const mang = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
        const synth = fakeSpeech([{ lang: 'de-DE', name: 'Google Deutsch', localService: false }]);
        let co = false;
        const am = fakeAudio({ thieu: () => !co });
        datThuMucGiong('/audio');
        const kq = nghe('das Brot');
        await nhip();
        expect(synth.spoken).toHaveLength(1);
        synth.finish();
        expect(await kq).toBe('ok');
        co = true;
        mang.mockReturnValue(true);
        const kq2 = nghe('das Brot');
        am.xong();
        expect(await kq2).toBe('ok');
        expect(synth.spoken).toHaveLength(1);
    });

    it('trình duyệt chặn phát: đọc bằng giọng của máy, lần sau vẫn thử file', async () => {
        const synth = fakeSpeech();
        const am = fakeAudio();
        datThuMucGiong('/audio');
        am.chanPhat();
        const kq = nghe('das Brot');
        await nhip();
        synth.finish();
        expect(await kq).toBe('ok');
        am.chanPhat(false);
        const kq2 = nghe('das Brot');
        am.xong();
        expect(await kq2).toBe('ok');
        expect(synth.spoken).toHaveLength(1);
    });

    it('mạng yếu, 5 giây chưa có tiếng: dừng file, đọc bằng giọng của máy; đã có tiếng thì không cắt', async () => {
        vi.useFakeTimers();
        const synth = fakeSpeech();
        const am = fakeAudio();
        datThuMucGiong('/audio');
        const kq = nghe('das Brot');
        await vi.advanceTimersByTimeAsync(CHO_FILE_MS);
        expect(am.the?.paused).toBe(true);
        expect(synth.spoken).toHaveLength(1);
        synth.finish();
        expect(await kq).toBe('ok');

        const kq2 = nghe('Ein langer Satz.');
        am.coTieng();
        await vi.advanceTimersByTimeAsync(CHO_FILE_MS * 3);
        expect(synth.spoken).toHaveLength(1);
        am.xong();
        expect(await kq2).toBe('ok');
    });

    it('bấm nghe lần nữa khi đang phát: lần trước interrupted, không rơi xuống giọng của máy; vẫn một thẻ audio', async () => {
        const synth = fakeSpeech();
        const am = fakeAudio();
        datThuMucGiong('/audio');
        const dau = nghe('das Brot');
        const sau = nghe('das Brot');
        expect(await dau).toBe('interrupted');
        am.xong();
        expect(await sau).toBe('ok');
        expect(am.cacLan).toHaveLength(2);
        expect(am.so.the).toBe(1);
        expect(synth.spoken).toHaveLength(0);
    });

    it('file không có, máy không có giọng Đức: no-voice; trình duyệt cũ không có cả hai: unsupported', async () => {
        fakeSpeech([{ lang: 'en-US', name: 'Sam' }]);
        fakeAudio({ thieu: () => true });
        datThuMucGiong('/audio');
        expect(await nghe('die Zahl')).toBe('no-voice');
        vi.unstubAllGlobals();
        vi.stubGlobal('Audio', undefined);
        expect(await nghe('die Zahl')).toBe('unsupported');
    });
});

// Web chưa bật bộ giọng (chưa có thẻ meta giong-doc): như trước 26/12/2026, giọng của máy trước, file Piper của thẻ là dự phòng.
describe('nghe: web chưa bật bộ giọng', () => {
    const PIPER = '/audio/de_DE-kerstin-low/2a/2aa53b81696a0f3cca04aca687df1cfa4409c930.mp3';

    it('đọc bằng giọng của máy dù thẻ có file, gọi ngay trong lượt bấm; nghe chậm 0,6', async () => {
        const synth = fakeSpeech();
        const am = fakeAudio();
        for (const url of [PIPER, null]) {
            const kq = nghe('das Brötchen', { url, cham: true });
            expect(synth.spoken.at(-1)?.rate).toBe(0.6);
            synth.finish();
            expect(await kq).toBe('ok');
        }
        expect(synth.spoken.map((u) => u.text)).toEqual(['das Brötchen', 'das Brötchen']);
        expect(am.cacLan).toHaveLength(0);
    });

    it('máy không có giọng Đức hay giọng lỗi: phát file; file cũng không có thì no-voice', async () => {
        const synth = fakeSpeech([{ lang: 'en-US', name: 'Sam' }]);
        let co = true;
        const am = fakeAudio({ thieu: () => !co });
        const kq = nghe('zählen', { url: PIPER, cham: true });
        await nhip();
        expect(am.cacLan).toEqual([{ url: PIPER, tocDo: TOC_DO_CHAM }]);
        am.xong();
        expect(await kq).toBe('ok');
        expect(synth.spoken).toHaveLength(0);

        co = false;
        expect(await nghe('die Zahl', { url: PIPER })).toBe('no-voice');
        expect(await nghe('die Zahl')).toBe('no-voice');
    });

    it('trình duyệt không có giọng đọc, hoặc mất mạng mà giọng của máy là giọng qua mạng: phát file ngay', async () => {
        const am = fakeAudio();
        const kq = nghe('zahlen', { url: PIPER });
        expect(am.cacLan).toHaveLength(1);
        am.xong();
        expect(await kq).toBe('ok');

        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
        const synth = fakeSpeech([{ lang: 'de-DE', name: 'Google Deutsch', localService: false }]);
        const kq2 = nghe('das Brot', { url: PIPER });
        expect(am.cacLan).toHaveLength(2);
        am.xong();
        expect(await kq2).toBe('ok');
        expect(synth.spoken).toHaveLength(0);
    });

    it('bấm nghe lần nữa khi đang đọc: lần trước interrupted, không rơi xuống file; không đọc được gì: unsupported', async () => {
        const synth = fakeSpeech();
        const am = fakeAudio();
        const dau = nghe('das Brot', { url: PIPER });
        const sau = nghe('das Brot', { url: PIPER });
        expect(await dau).toBe('interrupted');
        synth.finish();
        expect(await sau).toBe('ok');
        expect(am.cacLan).toHaveLength(0);
        vi.unstubAllGlobals();
        vi.stubGlobal('Audio', undefined);
        expect(await nghe('das Brot', { url: PIPER })).toBe('unsupported');
    });
});

describe('đổi tốc độ, vị trí, tải trước', () => {
    it('đổi tốc độ file đang phát không phát lại; vị trí theo độ dài file, chưa biết độ dài thì 0, đã dừng thì null', async () => {
        const am = fakeAudio();
        datThuMucGiong('/audio');
        expect(phanDaPhat()).toBeNull();
        void nghe('Guten Tag!');
        expect(phanDaPhat()).toBe(0);
        Object.assign(am.the!, { duration: 2, currentTime: 0.5 });
        expect(phanDaPhat()).toBe(0.25);
        datTocDoFile(1.5);
        expect(am.the?.playbackRate).toBe(1.5);
        expect(am.cacLan).toHaveLength(1);
        dungPhat();
        expect(am.the?.paused).toBe(true);
        expect(phanDaPhat()).toBeNull();
    });

    it('tải trước: 404 thì nhớ là không có; mạng lỗi thì thôi', async () => {
        datThuMucGiong('/audio');
        const url = diaChiGiong('der Quatschkram')!;
        vi.stubGlobal('fetch', vi.fn(async () => ({ status: 404 })));
        taiTruocGiong(url);
        await nhip();
        expect(diaChiGiong('der Quatschkram')).toBeNull();
        vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('mạng'))));
        const kia = diaChiGiong('das Brot');
        taiTruocGiong(kia);
        taiTruocGiong(null);
        await nhip();
        expect(diaChiGiong('das Brot')).toBe(kia);
    });
});

describe('mở thẻ audio ở cú chạm đầu tiên', () => {
    it('một lần, không phát tiếng; lần nghe sau dùng lại chính thẻ đó', async () => {
        const am = fakeAudio();
        datThuMucGiong('/audio');
        batDauNghe();
        window.dispatchEvent(new MouseEvent('click'));
        window.dispatchEvent(new MouseEvent('click'));
        expect(am.so).toEqual({ the: 1, load: 1 });
        expect(am.cacLan).toHaveLength(0);
        const kq = nghe('das Brot');
        am.xong();
        expect(await kq).toBe('ok');
        expect(am.so.the).toBe(1);
    });

    it('web chưa bật bộ giọng thì không làm gì', () => {
        const am = fakeAudio();
        batDauNghe();
        window.dispatchEvent(new MouseEvent('click'));
        expect(am.so.the).toBe(0);
    });
});

describe('nút nghe', () => {
    it('có file: bấm thì phát file, đang phát thì nút báo bận, xong thì thôi', async () => {
        const am = fakeAudio();
        datThuMucGiong('/audio');
        render(createElement(AudioButton, { text: 'das Brötchen' }));
        const nut = screen.getByRole('button', { name: 'Nghe' });
        fireEvent.click(nut);
        expect(nut.getAttribute('aria-busy')).toBe('true');
        await act(async () => am.xong());
        expect(nut.getAttribute('aria-busy')).toBe('false');
        expect(screen.queryByRole('status')).toBeNull();
    });

    it('không có file, máy không có giọng Đức: nút báo nhẹ cách thêm giọng, trang vẫn dùng được', async () => {
        fakeSpeech([]);
        fakeAudio({ thieu: () => true });
        datThuMucGiong('/audio');
        render(createElement(AudioButton, { text: 'das Brötchen' }));
        const nut = screen.getByRole('button', { name: 'Nghe' });
        await act(async () => {
            fireEvent.click(nut);
            await new Promise((r) => setTimeout(r, 1600));
        });
        expect(screen.getByRole('status').textContent).toContain('chưa có giọng đọc tiếng Đức');
        expect(nut.getAttribute('aria-busy')).toBe('false');
    });
});
