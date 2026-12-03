// @vitest-environment node
// G3 tuần 7, mục tự kiểm 15: service worker nhận push (không nội dung) thì hỏi máy chủ câu chữ rồi luôn hiện thông báo;
// bấm thông báo thì mở hoặc chuyển cửa sổ app tới đúng trang. Nạp resources/sw/sw.js vào một self giả.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const NGUON = readFileSync(fileURLToPath(new URL('../../resources/sw/sw.js', import.meta.url)), 'utf8');
type NgheFn = (e: unknown) => void;

function napSw(fetchGia: (url: string) => Promise<Response>) {
    const nghe: Record<string, NgheFn> = {};
    const hien = vi.fn(async () => {});
    const cuaSo: { url: string; focus: ReturnType<typeof vi.fn>; navigate: ReturnType<typeof vi.fn> }[] = [];
    const openWindow = vi.fn(async () => null);
    const self = {
        addEventListener: (ten: string, fn: NgheFn) => (nghe[ten] = fn),
        registration: { showNotification: hien },
        clients: { matchAll: vi.fn(async () => cuaSo), openWindow, claim: vi.fn() },
        location: { origin: 'https://lernbuch.test' },
        skipWaiting: vi.fn(),
    };
    new Function('self', 'fetch', 'caches', NGUON)(self, fetchGia, {});
    const phat = async (ten: string, them: Record<string, unknown> = {}) => {
        let hua: Promise<unknown> = Promise.resolve();
        nghe[ten]({ waitUntil: (p: Promise<unknown>) => (hua = p), ...them });
        await hua;
    };
    return { phat, hien, cuaSo, openWindow };
}

const traVe = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status }));

describe('service worker: nhắc học', () => {
    beforeEach(() => vi.useRealTimers());

    it('máy chủ trả 200: hiện đúng tiêu đề, câu và đường dẫn; hỏi đúng địa chỉ, có cookie', async () => {
        const fetchGia = vi.fn(() => traVe(200, { data: { title: 'Lernbuch', body: 'Có 3 thẻ đang chờ ôn.', url: '/app/hom-nay' } }));
        const sw = napSw(fetchGia);
        await sw.phat('push');
        expect(fetchGia).toHaveBeenCalledWith('/api/v1/nhac-hoc/noi-dung', expect.objectContaining({ credentials: 'same-origin' }));
        expect(sw.hien).toHaveBeenCalledWith('Lernbuch', expect.objectContaining({ body: 'Có 3 thẻ đang chờ ôn.', tag: 'nhac-hoc', data: { url: '/app/hom-nay' } }));
    });

    it('401, lỗi mạng, dữ liệu lạ: vẫn hiện thông báo mặc định', async () => {
        for (const fetchGia of [() => traVe(401, {}), () => Promise.reject(new Error('mất mạng')), () => traVe(200, { data: { title: 5 } })]) {
            const sw = napSw(fetchGia);
            await sw.phat('push');
            expect(sw.hien).toHaveBeenCalledWith('Lernbuch', expect.objectContaining({ body: 'Time to study · Đến giờ học', data: { url: '/app/hom-nay' } }));
        }
    });

    it('máy chủ chậm quá 5 giây: hiện thông báo mặc định', async () => {
        vi.useFakeTimers();
        const sw = napSw(() => new Promise<Response>(() => {}));
        const xong = sw.phat('push');
        await vi.advanceTimersByTimeAsync(5001);
        await xong;
        expect(sw.hien).toHaveBeenCalledTimes(1);
    });

    it('bấm thông báo: có cửa sổ app thì đưa lên và chuyển trang; không có thì mở cửa sổ mới', async () => {
        const dong = vi.fn();
        const sw = napSw(() => traVe(500, {}));
        await sw.phat('notificationclick', { notification: { close: dong, data: { url: '/app/hom-nay' } } });
        expect(dong).toHaveBeenCalled();
        expect(sw.openWindow).toHaveBeenCalledWith('/app/hom-nay');

        const cua = { url: 'https://lernbuch.test/app/tra-tu', focus: vi.fn(async () => {}), navigate: vi.fn(async () => {}) };
        sw.cuaSo.push(cua);
        await sw.phat('notificationclick', { notification: { close: dong, data: { url: '/app/hom-nay' } } });
        expect(cua.focus).toHaveBeenCalled();
        expect(cua.navigate).toHaveBeenCalledWith('/app/hom-nay');
        expect(sw.openWindow).toHaveBeenCalledTimes(1);
    });
});
