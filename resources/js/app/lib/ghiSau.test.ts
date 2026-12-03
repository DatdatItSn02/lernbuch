import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi } from '../../test/fakeApi';
import { cat, datLaiGhiSauChoTest, GHI_SAU_TOI_DA, guiGhiSau, KHOA_GHI_SAU, soGhiCho, suaHoacCho, boGhiSau } from './ghiSau';

// G3 tuần 9, mục tự kiểm 9: việc ghi nhỏ khi mất mạng.

const matMang = () => {
    throw new TypeError('Failed to fetch');
};
const hang = () => JSON.parse(localStorage.getItem(KHOA_GHI_SAU) ?? '[]') as { duong: string; than: Record<string, unknown> }[];

beforeEach(() => datLaiGhiSauChoTest());
afterEach(() => {
    vi.unstubAllGlobals();
    datLaiGhiSauChoTest();
});

describe('ghiSau', () => {
    it('có mạng: gọi thẳng, trả dữ liệu, không cất', async () => {
        giaApi({ 'PUT /api/v1/the/5/so-tay': () => ({ json: { data: { starred: true } } }) });
        expect(await suaHoacCho('/the/5/so-tay', { starred: true })).toEqual({ data: { starred: true } });
        expect(soGhiCho()).toBe(0);
    });

    it('mất mạng: trả cho, có trong hàng; cùng đường thì gộp thân', async () => {
        giaApi({ 'PUT /api/v1/the/5/so-tay': matMang });
        expect(await suaHoacCho('/the/5/so-tay', { starred: true })).toBe('cho');
        expect(await suaHoacCho('/the/5/so-tay', { note: 'ghi' })).toBe('cho');
        expect(await suaHoacCho('/the/5/so-tay', { starred: false })).toBe('cho');
        expect(hang()).toHaveLength(1);
        expect(hang()[0].than).toEqual({ starred: false, note: 'ghi' });
        expect(soGhiCho()).toBe(1);
    });

    it('lỗi khác mạng (500) thì ném ra, không cất', async () => {
        giaApi({ 'PUT /api/v1/the/5/so-tay': () => ({ status: 500, json: {} }) });
        await expect(suaHoacCho('/the/5/so-tay', { starred: true })).rejects.toMatchObject({ trangThai: 500 });
        expect(soGhiCho()).toBe(0);
    });

    it('có mạng lại: gửi đúng thứ tự; 422, 404 bỏ và gửi tiếp', async () => {
        cat('/the/1/so-tay', { starred: true });
        cat('/the/2/tam-ngung', { suspended: true });
        cat('/ngu-phap/x/da-doc', { read: true });
        const goi = giaApi({
            'PUT /api/v1/the/1/so-tay': () => ({ status: 404, json: {} }),
            'PUT /api/v1/the/2/tam-ngung': () => ({ status: 422, json: { errors: {} } }),
            'PUT /api/v1/ngu-phap/x/da-doc': () => ({ json: { data: { read: true } } }),
        });
        await guiGhiSau();
        expect(goi.map((g) => g.url)).toEqual(['/api/v1/the/1/so-tay', '/api/v1/the/2/tam-ngung', '/api/v1/ngu-phap/x/da-doc']);
        expect(soGhiCho()).toBe(0);
    });

    it('500, 401, mất mạng: dừng, giữ nguyên', async () => {
        for (const tra of [() => ({ status: 500, json: {} }), () => ({ status: 401, json: {} }), matMang]) {
            datLaiGhiSauChoTest();
            cat('/the/1/so-tay', { starred: true });
            cat('/the/2/so-tay', { starred: true });
            const goi = giaApi({ 'PUT /api/v1/the/1/so-tay': tra, 'PUT /api/v1/the/2/so-tay': () => ({ json: {} }) });
            await guiGhiSau();
            expect(goi).toHaveLength(1);
            expect(soGhiCho()).toBe(2);
        }
    });

    it('quá tối đa thì bỏ việc cũ nhất', () => {
        for (let i = 0; i <= GHI_SAU_TOI_DA; i++) cat(`/the/${i}/so-tay`, { starred: true });
        expect(hang()).toHaveLength(GHI_SAU_TOI_DA);
        expect(hang()[0].duong).toBe('/the/1/so-tay');
    });

    it('gửi lúc hàng rỗng xong thì lần gửi sau vẫn chạy (không kẹt dấu đang gửi)', async () => {
        const goi = giaApi({ 'PUT /api/v1/the/1/so-tay': () => ({ json: {} }) });
        await guiGhiSau();
        cat('/the/1/so-tay', { starred: true });
        await guiGhiSau();
        expect(goi).toHaveLength(1);
        expect(soGhiCho()).toBe(0);
    });

    it('boGhiSau xoá sạch; localStorage hỏng không ném lỗi', () => {
        cat('/the/1/so-tay', { starred: true });
        boGhiSau();
        expect(soGhiCho()).toBe(0);
        localStorage.setItem(KHOA_GHI_SAU, '{hỏng');
        datLaiGhiSauChoTest();
        localStorage.setItem(KHOA_GHI_SAU, '{hỏng');
        expect(soGhiCho()).toBe(0);
        expect(() => cat('/the/1/so-tay', { starred: true })).not.toThrow();
    });
});
