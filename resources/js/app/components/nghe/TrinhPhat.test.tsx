// G5 tuần 3, mục tự kiểm 11: trình phát của bài nghe (bấm rồi mới tải YouTube).
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TrinhPhat } from './TrinhPhat';

const yt = { kind: 'youtube' as const, audio_url: null, video_id: 'aaaaaaaaaaa', title: 'Am Bahnhof', timed: true };
const file = { kind: 'file' as const, audio_url: '/audio/nghe/cafe.wav', video_id: null, title: 'Im Café', timed: true };

describe('trình phát bài nghe', () => {
    it('YouTube: trước khi bấm tải không có iframe, chỉ có câu báo; bấm tải thì có iframe youtube-nocookie, không referrerpolicy', () => {
        const onMay = vi.fn();
        const onTrangThai = vi.fn();
        const { container } = render(<TrinhPhat bai={yt} onMay={onMay} onTrangThai={onTrangThai} />);
        expect(container.querySelector('iframe')).toBeNull();
        expect(screen.getByText(/YouTube nhận địa chỉ IP của bạn/)).toBeTruthy();
        expect(onMay).not.toHaveBeenCalled();

        fireEvent.click(screen.getByRole('button', { name: 'Tải video từ YouTube' }));
        const iframe = screen.getByTitle('Trình phát của "Am Bahnhof"') as HTMLIFrameElement;
        expect(iframe.src).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/aaaaaaaaaaa\?enablejsapi=1&playsinline=1&rel=0&origin=/);
        expect(iframe.getAttribute('allow')).toBe('autoplay; encrypted-media');
        expect(iframe.hasAttribute('referrerpolicy')).toBe(false);
        expect(onTrangThai).toHaveBeenCalledWith('dang-tai');
        expect(onMay).toHaveBeenLastCalledWith(expect.objectContaining({ phat: expect.any(Function), batDau: expect.any(Function) }));
    });

    it('file có mốc: audio ẩn, không điều khiển; không có mốc: hiện điều khiển; gỡ thì báo null', () => {
        const onMay = vi.fn();
        const { container, rerender, unmount } = render(<TrinhPhat bai={file} onMay={onMay} onTrangThai={() => {}} />);
        const audio = container.querySelector('audio')!;
        expect(audio.getAttribute('preload')).toBe('metadata');
        expect(audio.controls).toBe(false);
        expect(onMay).toHaveBeenLastCalledWith(expect.objectContaining({ phat: expect.any(Function) }));

        rerender(<TrinhPhat bai={{ ...file, timed: false }} onMay={onMay} onTrangThai={() => {}} />);
        expect(container.querySelector('audio')!.controls).toBe(true);
        unmount();
        expect(onMay).toHaveBeenLastCalledWith(null);
    });

    it('đợt 7b: bài giọng máy có mốc: không có audio, có dòng giọng máy, đưa máy phát; không mốc (nghe hiểu): có nút nghe lời thoại', () => {
        const tts = { kind: 'tts' as const, audio_url: null, video_id: null, title: 'K01A · Dialog', timed: true, segments: [{ id: 1, start_ms: 0, end_ms: 9999, text: 'Hallo!' }] };
        const onMay = vi.fn();
        const { container, rerender } = render(<TrinhPhat bai={tts} onMay={onMay} onTrangThai={() => {}} />);
        expect(container.querySelector('audio')).toBeNull();
        expect(screen.getByText('Đọc bằng giọng có sẵn của máy bạn.')).toBeTruthy();
        expect(onMay).toHaveBeenLastCalledWith(expect.objectContaining({ phat: expect.any(Function), viTriMs: expect.any(Function) }));

        rerender(<TrinhPhat bai={{ ...tts, timed: false }} onMay={onMay} onTrangThai={() => {}} />);
        expect(screen.getByRole('button', { name: 'Nghe lời thoại' })).toBeTruthy();
    });
});
