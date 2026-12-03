// Web push giả cho test giao diện (G3 tuần 7): navigator.serviceWorker, PushManager, Notification.
import { vi, type Mock } from 'vitest';

export type PushGia = {
    quyen: NotificationPermission;
    coSw: boolean;
    dangKy: { endpoint: string; key: Uint8Array } | null;
    subscribe: Mock<(o: { applicationServerKey: Uint8Array; userVisibleOnly?: boolean }) => void>;
    unsubscribe: Mock<(endpoint: string) => void>;
};

const KHOA_CU = new Uint8Array([4, 9, 9]);

/** Cài trình duyệt giả có push. coDangKy: máy đã đăng ký sẵn (khoá cũ khác khoá máy chủ khi khoaCu). */
export function caiPushGia(doi: Partial<Pick<PushGia, 'quyen' | 'coSw'>> & { coDangKy?: boolean; khoaCu?: boolean } = {}): PushGia {
    const g: PushGia = {
        quyen: doi.quyen ?? 'granted',
        coSw: doi.coSw ?? true,
        dangKy: doi.coDangKy ? { endpoint: 'https://fcm.googleapis.com/fcm/send/cu', key: doi.khoaCu ? KHOA_CU : new Uint8Array() } : null,
        subscribe: vi.fn(),
        unsubscribe: vi.fn(),
    };
    const doiTuong = (dk: NonNullable<PushGia['dangKy']>) => ({
        endpoint: dk.endpoint,
        options: { applicationServerKey: dk.key.buffer.slice(dk.key.byteOffset, dk.key.byteOffset + dk.key.byteLength) },
        toJSON: () => ({ endpoint: dk.endpoint, keys: { p256dh: 'BPkhoa', auth: 'xac-thuc' } }),
        unsubscribe: async () => {
            g.unsubscribe(dk.endpoint);
            g.dangKy = null;
            return true;
        },
    });
    const pushManager = {
        getSubscription: async () => (g.dangKy ? doiTuong(g.dangKy) : null),
        subscribe: async (o: { applicationServerKey: Uint8Array }) => {
            g.subscribe(o);
            g.dangKy = { endpoint: 'https://fcm.googleapis.com/fcm/send/moi', key: new Uint8Array(o.applicationServerKey) };
            return doiTuong(g.dangKy);
        },
    };
    vi.stubGlobal('PushManager', function PushManager() {});
    vi.stubGlobal('Notification', { requestPermission: async () => g.quyen });
    Object.defineProperty(navigator, 'serviceWorker', {
        configurable: true,
        value: { getRegistration: async () => (g.coSw ? { pushManager } : undefined) },
    });
    return g;
}

export function goPushGia(): void {
    vi.unstubAllGlobals();
    delete (navigator as unknown as Record<string, unknown>).serviceWorker;
}
