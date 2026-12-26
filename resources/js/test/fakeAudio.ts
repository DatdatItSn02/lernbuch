import { vi } from 'vitest';

/**
 * Thẻ <audio> giả cho giọng đọc tạo sẵn (lib/amThanh.ts dùng chung một thẻ cho mọi lần phát). Test tự báo phát xong hay hỏng; thieu: các
 * địa chỉ máy chủ không có file, hỏng ngay khi phát.
 */
export function fakeAudio({ thieu = () => false }: { thieu?: (url: string) => boolean } = {}) {
    const cacLan: { url: string; tocDo: number }[] = [];
    const so = { the: 0, load: 0 };
    let chan = false;
    class AudioGia {
        src = '';
        defaultPlaybackRate = 1;
        playbackRate = 1;
        preservesPitch = false;
        preload = '';
        paused = true;
        currentTime = 0;
        duration = NaN;
        private nghe = new Map<string, Set<() => void>>();
        addEventListener(ten: string, f: () => void) {
            if (!this.nghe.has(ten)) this.nghe.set(ten, new Set());
            this.nghe.get(ten)!.add(f);
        }
        removeEventListener(ten: string, f: () => void) {
            this.nghe.get(ten)?.delete(f);
        }
        play(): Promise<void> {
            if (chan) return Promise.reject(new DOMException('chặn tự phát', 'NotAllowedError'));
            this.paused = false;
            cacLan.push({ url: this.src, tocDo: this.defaultPlaybackRate });
            if (thieu(this.src)) return Promise.reject(new DOMException('404', 'NotSupportedError'));
            return Promise.resolve();
        }
        pause() {
            this.paused = true;
        }
        load() {
            so.load++;
        }
        bao(ten: string) {
            for (const f of [...(this.nghe.get(ten) ?? [])]) f();
        }
    }
    let nay: AudioGia | null = null;
    vi.stubGlobal('Audio', function () {
        so.the++;
        return (nay = new AudioGia());
    });
    return {
        /** Mọi lần phát theo thứ tự. */
        cacLan,
        so,
        get the() {
            return nay;
        },
        coTieng: () => nay?.bao('playing'),
        xong: () => nay?.bao('ended'),
        hong: () => nay?.bao('error'),
        chanPhat: (x = true) => void (chan = x),
    };
}
