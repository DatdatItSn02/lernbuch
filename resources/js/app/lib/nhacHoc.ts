// Nhắc học (G3 tuần 7): cài đặt của máy chủ và đăng ký web push của máy này.
import { api } from './api';

export type NhacHocApi = { time: string | null; email: boolean; devices: number; push_key: string; timezone: string };
export type KetQuaPush = 'bat' | 'khong-ho-tro' | 'bi-chan' | 'loi';

/** Giờ chọn được: 05:00 đến 23:30, cách 30 phút. */
export const GIO_NHAC: readonly string[] = Array.from({ length: 38 }, (_, i) => `${String(5 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

export const hoTroPush = () =>
    typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

/** Khoá công khai base64url sang byte cho applicationServerKey. */
export function khoaSangByte(khoa: string): Uint8Array<ArrayBuffer> {
    const b64 = (khoa + '='.repeat((4 - (khoa.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/');
    const chu = atob(b64);
    const ra = new Uint8Array(new ArrayBuffer(chu.length));
    for (let i = 0; i < chu.length; i++) ra[i] = chu.charCodeAt(i);
    return ra;
}

const giongNhau = (a: ArrayBuffer | null, b: Uint8Array) => {
    if (!a || a.byteLength !== b.length) return false;
    const x = new Uint8Array(a);
    return x.every((v, i) => v === b[i]);
};

/** Đăng ký service worker hiện có (không chờ serviceWorker.ready: lúc dev và trong test trình duyệt không có service worker). */
async function dangKySw(): Promise<ServiceWorkerRegistration | null> {
    if (!hoTroPush()) return null;
    return (await navigator.serviceWorker.getRegistration()) ?? null;
}

/** Máy này đang nhận thông báo chưa. */
export async function dangCoPush(): Promise<PushSubscription | null> {
    try {
        const sw = await dangKySw();
        return sw ? await sw.pushManager.getSubscription() : null;
    } catch {
        return null;
    }
}

/** Gửi lại đăng ký đang có lên máy chủ (làm mới khi mở Cài đặt). */
export async function guiLaiPush(): Promise<void> {
    const dk = await dangCoPush();
    if (dk) await api.gui('/nhac-hoc/thiet-bi', dk.toJSON()).catch(() => {});
}

export async function batPush(khoa: string): Promise<KetQuaPush> {
    const sw = await dangKySw();
    if (!sw) return 'khong-ho-tro';
    try {
        if ((await Notification.requestPermission()) !== 'granted') return 'bi-chan';
        const byte = khoaSangByte(khoa);
        const cu = await sw.pushManager.getSubscription();
        if (cu && !giongNhau(cu.options.applicationServerKey, byte)) await cu.unsubscribe();
        const dk = cu && giongNhau(cu.options.applicationServerKey, byte) ? cu : await sw.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: byte });
        await api.gui('/nhac-hoc/thiet-bi', dk.toJSON());
        return 'bat';
    } catch {
        return 'loi';
    }
}

export async function tatPush(): Promise<void> {
    const dk = await dangCoPush();
    if (!dk) return;
    const endpoint = dk.endpoint;
    await dk.unsubscribe().catch(() => false);
    await api.xoa('/nhac-hoc/thiet-bi', { endpoint });
}
