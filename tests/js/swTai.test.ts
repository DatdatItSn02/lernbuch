// @vitest-environment node
// G3 tuần 9, mục tự kiểm 7: service worker trả bản người học đã tải (KHO_TAI) khi mất mạng và KHO_API không có;
// 401 xoá cả hai kho; activate không xoá KHO_TAI. Nạp resources/sw/sw.js vào một self giả, caches giả trong bộ nhớ.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';

const NGUON = readFileSync(fileURLToPath(new URL('../../resources/sw/sw.js', import.meta.url)), 'utf8');
const GOC = 'https://lernbuch.test';
type NgheFn = (e: unknown) => void;

function khoGia() {
    const cac = new Map<string, Map<string, Response>>();
    const mo = async (ten: string) => {
        if (!cac.has(ten)) cac.set(ten, new Map());
        const k = cac.get(ten)!;
        return {
            match: async (yc: Request | string) => k.get(typeof yc === 'string' ? yc : yc.url)?.clone(),
            put: async (yc: Request | string, r: Response) => void k.set(typeof yc === 'string' ? yc : yc.url, r),
            keys: async () => [...k.keys()].map((u) => new Request(u)),
            delete: async (yc: Request | string) => k.delete(typeof yc === 'string' ? yc : yc.url),
        };
    };
    const caches = {
        open: mo,
        delete: vi.fn(async (ten: string) => cac.delete(ten)),
        keys: async () => [...cac.keys()],
        match: async () => undefined,
    };
    return { caches, cac };
}

function napSw(fetchGia: (yc: Request) => Promise<Response>) {
    const nghe: Record<string, NgheFn> = {};
    const { caches, cac } = khoGia();
    const self = {
        addEventListener: (ten: string, fn: NgheFn) => (nghe[ten] = fn),
        clients: { claim: vi.fn(async () => {}) },
        location: { origin: GOC },
        skipWaiting: vi.fn(),
    };
    new Function('self', 'fetch', 'caches', NGUON)(self, fetchGia, caches);
    const lay = async (duong: string): Promise<Response> => {
        let tra: Promise<Response> | undefined;
        const cho: Promise<unknown>[] = [];
        nghe.fetch({ request: new Request(GOC + duong), respondWith: (p: Promise<Response>) => (tra = p), waitUntil: (p: Promise<unknown>) => cho.push(p) });
        if (!tra) throw new Error('không xử lý');
        const r = await tra;
        await Promise.all(cho);
        return r;
    };
    return { lay, caches, cac, nghe };
}

const matMang = () => Promise.reject(new TypeError('Failed to fetch'));

describe('service worker: bản đã tải', () => {
    it('mất mạng, KHO_API không có, KHO_TAI có: trả bản tải kèm đầu bản lưu', async () => {
        const sw = napSw(matMang);
        await (await sw.caches.open('lernbuch-tai-v1')).put(`${GOC}/api/v1/ngu-phap/g-A1-1`, new Response('{"data":{"slug":"g-A1-1"}}', { status: 200 }));
        const r = await sw.lay('/api/v1/ngu-phap/g-A1-1');
        expect(r.status).toBe(200);
        expect(r.headers.get('X-Lernbuch-Ban-Luu')).toBe('1');
        expect(await r.json()).toEqual({ data: { slug: 'g-A1-1' } });
    });

    it('KHO_API có thì dùng KHO_API trước', async () => {
        const sw = napSw(matMang);
        await (await sw.caches.open('lernbuch-api-v1')).put(`${GOC}/api/v1/bai-tap`, new Response('"api"'));
        await (await sw.caches.open('lernbuch-tai-v1')).put(`${GOC}/api/v1/bai-tap`, new Response('"tai"'));
        expect(await (await sw.lay('/api/v1/bai-tap')).json()).toBe('api');
    });

    it('cả hai không có: lỗi như cũ', async () => {
        const sw = napSw(matMang);
        await expect(sw.lay('/api/v1/ngu-phap')).rejects.toThrow('Failed to fetch');
    });

    it('máy chủ trả 401: xoá cả KHO_API và KHO_TAI', async () => {
        const sw = napSw(() => Promise.resolve(new Response('{}', { status: 401 })));
        await sw.caches.open('lernbuch-tai-v1');
        await sw.caches.open('lernbuch-api-v1');
        await sw.lay('/api/v1/ngu-phap');
        expect(sw.caches.delete).toHaveBeenCalledWith('lernbuch-api-v1');
        expect(sw.caches.delete).toHaveBeenCalledWith('lernbuch-tai-v1');
    });

    it('activate xoá khung cũ, giữ KHO_TAI', async () => {
        const sw = napSw(matMang);
        await sw.caches.open('lernbuch-tai-v1');
        await sw.caches.open('lernbuch-khung-cu');
        let hua: Promise<unknown> = Promise.resolve();
        sw.nghe.activate({ waitUntil: (p: Promise<unknown>) => (hua = p) });
        await hua;
        expect(sw.cac.has('lernbuch-tai-v1')).toBe(true);
        expect(sw.cac.has('lernbuch-khung-cu')).toBe(false);
    });
});
