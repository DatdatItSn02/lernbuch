// Trình phát YouTube cho bài nghe (G5 tuần 3): KHÔNG nạp script của YouTube. Chỉ một iframe youtube-nocookie với
// enablejsapi=1 và nói chuyện qua postMessage (giao thức của trình phát nhúng). Chỉ nhận tin từ đúng tên miền đó
// và đúng cửa sổ của iframe; tin không phải JSON thì bỏ qua.

import type { TocDo } from './tocDo';

export const GOC_YT = 'https://www.youtube-nocookie.com';

/** Trạng thái chung của trình phát (file hay YouTube). */
export type TrangThaiPhat = 'dang-tai' | 'san-sang' | 'dang-phat' | 'dung' | 'loi';

/** Giao diện chung cho hai nguồn. denMs null: phát tới hết. */
export interface MayPhat {
    phat(tuMs: number, denMs: number | null): void;
    dung(): void;
    /** Đổi tốc độ (đợt 27e: năm mốc); đang phát thì ăn ngay. */
    datTocDo(tocDo: TocDo): void;
    /** Vị trí đang phát (ms); chưa biết thì null (YouTube: chưa nhận tin nào có currentTime). */
    viTriMs(): number | null;
    /** Phát tiếp từ chỗ đang dừng, giữ mốc dừng cũ. */
    tiepTuc(): void;
    huy(): void;
}

/** Đường dẫn nhúng; origin là origin của app (YouTube cần để gửi tin về). */
export function duongNhung(ma: string, origin: string): string {
    const q = new URLSearchParams({ enablejsapi: '1', playsinline: '1', rel: '0', origin });
    return `${GOC_YT}/embed/${encodeURIComponent(ma)}?${q.toString()}`;
}

export const NGHE_MOI_MS = 250;
export const CHO_TOI_DA_MS = 5000;

type TinYT = { event?: unknown; info?: unknown };

/**
 * Điều khiển một iframe YouTube đã có trong trang. Gọi batDau() sau sự kiện load của iframe: gửi "listening"
 * mỗi 250 ms tới khi có tin đầu tiên; 5 giây không có tin thì báo 'loi'.
 */
export function mayYouTube(iframe: HTMLIFrameElement, bao: (s: TrangThaiPhat) => void, ma = 'lernbuch-nghe'): MayPhat & { batDau(): void } {
    let daNhan = false;
    let den: number | null = null;
    let viTri: number | null = null;
    let lap: ReturnType<typeof setInterval> | undefined;
    let hetGio: ReturnType<typeof setTimeout> | undefined;

    const gui = (tin: Record<string, unknown>) => iframe.contentWindow?.postMessage(JSON.stringify(tin), GOC_YT);
    const lenh = (func: string, args: unknown[] = []) => gui({ event: 'command', func, args, id: ma, channel: 'widget' });
    const thoiCho = () => {
        clearInterval(lap);
        clearTimeout(hetGio);
    };

    const nhan = (e: MessageEvent) => {
        if (e.origin !== GOC_YT || e.source !== iframe.contentWindow) return;
        let tin: TinYT;
        try {
            tin = typeof e.data === 'string' ? (JSON.parse(e.data) as TinYT) : (e.data as TinYT);
        } catch {
            return;
        }
        if (!tin || typeof tin !== 'object') return;
        if (!daNhan) {
            daNhan = true;
            thoiCho();
        }
        if (tin.event === 'onReady') bao('san-sang');
        else if (tin.event === 'onError') {
            den = null;
            bao('loi');
        } else if (tin.event === 'infoDelivery' && tin.info && typeof tin.info === 'object') {
            const info = tin.info as { currentTime?: unknown; playerState?: unknown };
            if (typeof info.currentTime === 'number') viTri = info.currentTime * 1000;
            if (typeof info.currentTime === 'number' && den !== null && info.currentTime * 1000 >= den) {
                den = null;
                lenh('pauseVideo');
            }
            if (info.playerState === 1) bao('dang-phat');
            else if (info.playerState === 2 || info.playerState === 0) bao('dung');
        }
    };
    window.addEventListener('message', nhan);

    return {
        batDau() {
            thoiCho();
            const goi = () => gui({ event: 'listening', id: ma, channel: 'widget' });
            goi();
            lap = setInterval(() => {
                if (!daNhan) goi();
            }, NGHE_MOI_MS);
            hetGio = setTimeout(() => {
                clearInterval(lap);
                if (!daNhan) bao('loi');
            }, CHO_TOI_DA_MS);
        },
        phat(tuMs, denMs) {
            den = denMs;
            lenh('seekTo', [tuMs / 1000, true]);
            lenh('playVideo');
        },
        dung() {
            den = null;
            lenh('pauseVideo');
        },
        datTocDo(tocDo) {
            lenh('setPlaybackRate', [tocDo]);
        },
        viTriMs() {
            return viTri;
        },
        tiepTuc() {
            lenh('playVideo');
        },
        huy() {
            thoiCho();
            window.removeEventListener('message', nhan);
        },
    };
}

/** Điều khiển thẻ <audio> (bài file): đặt currentTime, phát, tới mốc cuối thì dừng. */
export function mayFile(audio: HTMLAudioElement, bao: (s: TrangThaiPhat) => void): MayPhat {
    let den: number | null = null;
    const nghe: [string, () => void][] = [
        ['loadedmetadata', () => bao('san-sang')],
        ['play', () => bao('dang-phat')],
        ['pause', () => bao('dung')],
        ['ended', () => bao('dung')],
        ['error', () => bao('loi')],
        [
            'timeupdate',
            () => {
                if (den !== null && audio.currentTime * 1000 >= den) {
                    den = null;
                    audio.pause();
                }
            },
        ],
    ];
    for (const [ten, f] of nghe) audio.addEventListener(ten, f);

    return {
        phat(tuMs, denMs) {
            den = denMs;
            audio.currentTime = tuMs / 1000;
            void audio.play()?.catch(() => bao('loi'));
        },
        dung() {
            den = null;
            audio.pause();
        },
        datTocDo(tocDo) {
            // defaultPlaybackRate: trình duyệt đưa tốc độ về mức này khi nạp file
            audio.defaultPlaybackRate = tocDo;
            audio.playbackRate = tocDo;
        },
        viTriMs() {
            return audio.currentTime * 1000;
        },
        tiepTuc() {
            void audio.play()?.catch(() => bao('loi'));
        },
        huy() {
            for (const [ten, f] of nghe) audio.removeEventListener(ten, f);
        },
    };
}
