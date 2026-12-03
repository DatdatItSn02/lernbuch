import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi } from '../../test/fakeApi';
import { LoiApi } from './api';
import { BAO_TOI_DA, baoLoiMay, datLaiBaoLoiChoTest, laLoiTaiChunk } from './baoLoiMay';

// G3 tuần 9, mục tự kiểm 16: lỗi của app gửi về Sổ lỗi; bỏ lỗi mạng, lỗi API, lỗi tiện ích, lúc mất mạng; tối đa 5, không trùng.

const cho = () => new Promise((xong) => setTimeout(xong, 0));

beforeEach(() => {
    datLaiBaoLoiChoTest();
    window.history.replaceState(null, '', '/app/tu/12?tim=bi-mat');
});

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    Object.defineProperty(navigator, 'onLine', {
        value: true,
        configurable: true,
    });
});

describe('baoLoiMay', () => {
    it('lỗi thường: gửi đúng kind, message, stack và path không có chuỗi truy vấn', async () => {
        const goi = giaApi({ 'POST /api/v1/loi-may': () => ({ status: 204 }) });
        const loi = new TypeError('x is undefined');
        expect(baoLoiMay(loi, 'error')).toBe(true);
        expect(baoLoiMay('chuỗi lạ', 'promise', 'at Ham (app.js:1)')).toBe(true);
        await cho();
        expect(goi.map((g) => g.body)).toEqual([
            {
                kind: 'error',
                message: 'TypeError: x is undefined',
                stack: loi.stack,
                path: '/app/tu/12',
            },
            {
                kind: 'promise',
                message: 'chuỗi lạ',
                stack: 'at Ham (app.js:1)',
                path: '/app/tu/12',
            },
        ]);
    });

    it('không gửi: LoiApi, AbortError, lỗi mạng, lỗi tải chunk, lỗi từ tiện ích, lúc mất mạng', async () => {
        const goi = giaApi({ 'POST /api/v1/loi-may': () => ({ status: 204 }) });
        const huy = new Error('aborted');
        huy.name = 'AbortError';
        const tienIch = new Error('lỗi tiện ích');
        tienIch.stack = 'Error\n    at chrome-extension://abc/content.js:1:1';
        for (const loi of [
            new LoiApi(500, null),
            huy,
            new TypeError('Failed to fetch'),
            new Error('Load failed'),
            new Error('ResizeObserver loop limit exceeded'),
            new TypeError('Failed to fetch dynamically imported module: /build/x.js'),
            tienIch,
        ]) {
            expect(baoLoiMay(loi, 'error')).toBe(false);
        }
        Object.defineProperty(navigator, 'onLine', {
            value: false,
            configurable: true,
        });
        expect(baoLoiMay(new Error('lúc mất mạng'), 'error')).toBe(false);
        await cho();
        expect(goi).toEqual([]);
    });

    it('mỗi thông điệp một lần, tối đa 5 lỗi mỗi lần tải trang; gửi hỏng thì bỏ qua', async () => {
        const goi = giaApi({
            'POST /api/v1/loi-may': () => ({ status: 500, json: {} }),
        });
        expect(baoLoiMay(new Error('trùng'), 'error')).toBe(true);
        expect(baoLoiMay(new Error('trùng'), 'error')).toBe(false);
        for (let i = 1; i < BAO_TOI_DA; i++) expect(baoLoiMay(new Error(`lỗi ${i}`), 'error')).toBe(true);
        expect(baoLoiMay(new Error('lỗi thứ sáu'), 'error')).toBe(false);
        await cho();
        expect(goi).toHaveLength(BAO_TOI_DA);
    });

    it('nhận ra lỗi tải chunk', () => {
        expect(laLoiTaiChunk(new TypeError('Failed to fetch dynamically imported module: /build/a.js'))).toBe(true);
        expect(laLoiTaiChunk(new Error('Loading chunk 12 failed.'))).toBe(true);
        expect(laLoiTaiChunk(new Error('x is undefined'))).toBe(false);
    });
});
