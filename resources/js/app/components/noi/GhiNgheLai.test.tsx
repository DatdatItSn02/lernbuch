import { act, fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeSpeech } from '../../../test/fakeSpeech';
import { renderWith } from '../../../test/render';
import { batDauGhi, coMicro, LoiGhiAm } from '../../lib/ghiAm';
import { tachCauMau } from '../../lib/noi';
import { GhiNgheLai, gomSong, SO_COT } from './GhiNgheLai';

// Giao diện L, đợt 18e: ghi âm rồi nghe lại, bài mẫu bằng giọng máy; từ chối micro; gỡ màn thì tắt micro và thu hồi blob.

vi.mock('../../lib/ghiAm', async (goc) => ({ ...(await goc<typeof import('../../lib/ghiAm')>()), batDauGhi: vi.fn(), coMicro: vi.fn(() => true) }));

type ThamSo = Parameters<typeof batDauGhi>[0];
let ghi: ThamSo;
const huy = vi.fn();
const dung = vi.fn(() => Promise.resolve(new Blob(['x'], { type: 'audio/webm' })));
const taoUrl = vi.fn(() => 'blob:ban-ghi');
const boUrl = vi.fn();

beforeEach(() => {
    vi.mocked(coMicro).mockReturnValue(true);
    vi.mocked(batDauGhi).mockImplementation(async (p) => {
        ghi = p;
        return { dung, huy };
    });
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: taoUrl, revokeObjectURL: boUrl }));
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
        this.dispatchEvent(new Event('play'));
        return Promise.resolve();
    });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
        this.dispatchEvent(new Event('pause'));
    });
});
afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
});

const bam = (ten: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name: ten })));
const cot = () => [...document.querySelectorAll<HTMLElement>('[data-song] i')];

describe('GhiNgheLai', () => {
    it('ghi, đồng hồ và dải sóng chạy, dừng thì nghe lại được; báo đã ghi xong; Nói lại thu hồi bản cũ', async () => {
        const xong = vi.fn();
        renderWith(<GhiNgheLai toiDaGiay={90} onGhiXong={xong} />);
        expect(screen.getByText(/không gửi đi/)).toBeTruthy();
        await bam('Bấm để nói');
        expect(within(screen.getByRole('group')).getByRole('status').textContent).toContain('Đang ghi');
        act(() => {
            ghi.onGiay?.(8);
            ghi.onMuc?.(0.5);
        });
        expect(screen.getByText('0:08')).toBeTruthy();
        expect(screen.getByText('/ 1:30')).toBeTruthy();
        expect(cot()).toHaveLength(SO_COT);
        expect(cot().at(-1)?.style.height).toBe('50%');

        await bam('Dừng');
        expect(xong).toHaveBeenCalledOnce();
        expect(document.querySelector('audio')?.getAttribute('src')).toBe('blob:ban-ghi');
        await bam('Nghe bài của bạn');
        expect(screen.getByRole('button', { name: 'Dừng nghe' })).toBeTruthy();
        const audio = document.querySelector('audio')!;
        Object.defineProperty(audio, 'currentTime', { value: 4, configurable: true });
        fireEvent.timeUpdate(audio);
        expect(cot().filter((x) => x.className.includes('bg-nhan'))).toHaveLength(SO_COT / 2);

        await bam('Nói lại');
        await bam('Dừng');
        expect(boUrl).toHaveBeenCalledWith('blob:ban-ghi');
    });

    it('hết giờ thì tự dừng', async () => {
        renderWith(<GhiNgheLai toiDaGiay={5} />);
        await bam('Bấm để nói');
        await act(async () => ghi.onTuDung?.());
        expect(screen.getByRole('button', { name: 'Nghe bài của bạn' })).toBeTruthy();
    });

    it('bài mẫu: giọng của máy đọc từng câu; bấm ghi thì bài mẫu dừng', async () => {
        const s = fakeSpeech();
        renderWith(<GhiNgheLai toiDaGiay={60} mau={{ chu: 'Ich reise gern. Und Sie?' }} />);
        await bam('Nghe bài mẫu');
        expect(s.spoken.map((u) => u.text)).toEqual(['Ich reise gern.']);
        await act(async () => s.finish());
        expect(s.spoken.at(-1)?.text).toBe('Und Sie?');
        await bam('Bấm để nói');
        expect(s.speaking).toBe(false);
        expect(screen.getByRole('button', { name: 'Nghe bài mẫu' })).toBeTruthy();
    });

    it('từ chối quyền: báo và chỉ cách bật lại, bấm nói lại được', async () => {
        vi.mocked(batDauGhi).mockRejectedValueOnce(new LoiGhiAm('tu-choi'));
        renderWith(<GhiNgheLai toiDaGiay={60} />);
        await bam('Bấm để nói');
        expect(screen.getByRole('alert').textContent).toContain('Trình duyệt chưa được phép dùng micro');
        expect(screen.getByRole('alert').textContent).toContain('chọn Micro');
        await bam('Bấm để nói');
        expect(screen.getByRole('button', { name: 'Dừng' })).toBeTruthy();
    });

    it('trình duyệt không ghi được: câu giải thích, không có nút', () => {
        vi.mocked(coMicro).mockReturnValue(false);
        renderWith(<GhiNgheLai toiDaGiay={60} />);
        expect(screen.getByText(/không ghi âm được/)).toBeTruthy();
        expect(screen.queryByRole('button')).toBeNull();
    });

    it('gỡ màn: đang ghi thì tắt micro, đang chờ quyền mà gỡ thì tắt ngay khi được cấp; có bản ghi thì thu hồi', async () => {
        const a = renderWith(<GhiNgheLai toiDaGiay={60} />);
        await bam('Bấm để nói');
        a.unmount();
        expect(huy).toHaveBeenCalledOnce();

        let cap: (p: { dung: typeof dung; huy: typeof huy }) => void = () => undefined;
        vi.mocked(batDauGhi).mockImplementationOnce(() => new Promise((r) => (cap = r)));
        const b = renderWith(<GhiNgheLai toiDaGiay={60} />);
        await bam('Bấm để nói');
        expect(within(screen.getByRole('group')).getByRole('status').textContent).toContain('Đang chờ');
        b.unmount();
        await act(async () => cap({ dung, huy }));
        expect(huy).toHaveBeenCalledTimes(2);

        const c = renderWith(<GhiNgheLai toiDaGiay={60} />);
        await bam('Bấm để nói');
        await bam('Dừng');
        boUrl.mockClear();
        c.unmount();
        expect(boUrl).toHaveBeenCalledWith('blob:ban-ghi');
    });
});

it('gomSong gom về đúng số cột; tachCauMau chia câu và dòng', () => {
    expect(gomSong([], 3)).toEqual([0, 0, 0]);
    expect(gomSong([0.1, 0.9, 0.2, 0.3], 2)).toEqual([0.9, 0.3]);
    expect(gomSong([0.5], 3)).toEqual([0.5, 0.5, 0.5]);
    expect(tachCauMau('Hallo! Wie geht es?\nGut.')).toEqual(['Hallo!', 'Wie geht es?', 'Gut.']);
});
