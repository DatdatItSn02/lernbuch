import { act, fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeSpeech } from '../../../test/fakeSpeech';
import { renderWith } from '../../../test/render';
import { batDauGhi, LoiGhiAm } from '../../lib/ghiAm';
import { GhiGon } from './GhiGon';

// Giao diện L, đợt 27f: khung ghi âm gọn ở thẻ từ: mở ra là ghi, dừng thì nghe bản mình cạnh bài mẫu; micro bị chặn thì chỉ cách bật.

vi.mock('../../lib/ghiAm', async (goc) => ({ ...(await goc<typeof import('../../lib/ghiAm')>()), batDauGhi: vi.fn() }));

let ghi: Parameters<typeof batDauGhi>[0];
const huy = vi.fn();

beforeEach(() => {
    huy.mockClear();
    vi.mocked(batDauGhi).mockReset();
    vi.mocked(batDauGhi).mockImplementation(async (p) => {
        ghi = p;
        return { dung: () => Promise.resolve(new Blob(['x'], { type: 'audio/webm' })), huy };
    });
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: () => 'blob:ban-ghi', revokeObjectURL: vi.fn() }));
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
        this.dispatchEvent(new Event('play'));
        return Promise.resolve();
    });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) {
        this.dispatchEvent(new Event('pause'));
    });
});
afterEach(() => vi.unstubAllGlobals());

const mo = async () => {
    let ra!: ReturnType<typeof renderWith>;
    await act(async () => void (ra = renderWith(<GhiGon mau={{ chu: 'der Vorschlag' }} toiDaGiay={15} />)));
    return ra;
};
const nut = (ten: string) => screen.getByRole('button', { name: ten });
const bam = (ten: string) => act(async () => void fireEvent.click(nut(ten)));

describe('GhiGon', () => {
    it('mở ra là ghi luôn; đồng hồ và sóng chạy; dừng thì có nút Bạn và Mẫu cạnh nhau', async () => {
        const giong = fakeSpeech();
        await mo();
        expect(batDauGhi).toHaveBeenCalledOnce();
        act(() => {
            ghi.onGiay?.(3);
            ghi.onMuc?.(0.6);
        });
        expect(screen.getByText('0:03 / 0:15')).toBeTruthy();
        expect([...document.querySelectorAll<HTMLElement>('[data-song] i')].at(-1)?.style.height).toBe('60%');
        // Đang ghi thì chưa có gì để nghe lại
        expect(screen.queryByRole('button', { name: /^Bạn/ })).toBeNull();

        await bam('Dừng');
        await bam('Bạn: Nghe bài của bạn');
        expect(nut('Bạn: Dừng nghe')).toBeTruthy();
        // Bấm Mẫu thì bản của mình im, giọng máy đọc từ
        await bam('Mẫu: Nghe bài mẫu');
        expect(nut('Bạn: Nghe bài của bạn')).toBeTruthy();
        expect(giong.spoken.at(-1)?.text).toBe('der Vorschlag');
    });

    it('bấm lại nút micro thì ghi lượt mới', async () => {
        fakeSpeech();
        await mo();
        await bam('Dừng');
        await bam('Nói lại');
        expect(batDauGhi).toHaveBeenCalledTimes(2);
        expect(document.querySelector('[data-ghi-nghe]')?.getAttribute('data-ghi-nghe')).toBe('ghi');
    });

    it('trình duyệt chặn micro: báo và chỉ cách bật; vẫn nghe được bài mẫu, nút Bạn khoá', async () => {
        fakeSpeech();
        vi.mocked(batDauGhi).mockRejectedValue(new LoiGhiAm('tu-choi'));
        await mo();
        expect(screen.getByRole('alert').textContent).toContain('micro');
        expect((nut('Bạn: Nghe bài của bạn') as HTMLButtonElement).disabled).toBe(true);
        expect((nut('Mẫu: Nghe bài mẫu') as HTMLButtonElement).disabled).toBe(false);
    });

    it('đóng khung khi đang ghi thì tắt micro', async () => {
        fakeSpeech();
        const { unmount } = await mo();
        unmount();
        expect(huy).toHaveBeenCalledOnce();
    });
});
