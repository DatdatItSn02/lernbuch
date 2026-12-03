import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { giaApi } from '../../test/fakeApi';
import { datLaiBaoLoiChoTest } from '../lib/baoLoiMay';
import { KHOA_TAI_LAI_CHUNK, RanhGioiLoi, taiLaiTrang } from './RanhGioiLoi';

// G3 tuần 9, mục tự kiểm 16: màn con ném lỗi thì hiện lời báo và gửi 'react'; đổi key (chuyển trang) thì hết;
// lỗi tải chunk thì tự tải lại một lần, lần hai hiện lời báo.

function Nem({ loi }: { loi: Error }): never {
    throw loi;
}

const cho = () => new Promise((xong) => setTimeout(xong, 0));

beforeEach(() => {
    datLaiBaoLoiChoTest();
    window.sessionStorage.clear();
    vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('RanhGioiLoi', () => {
    it('con ném lỗi: hiện màn lỗi, gửi kind react; đổi key thì hiện lại nội dung', async () => {
        const goi = giaApi({ 'POST /api/v1/loi-may': () => ({ status: 204 }) });
        const r = render(
            <RanhGioiLoi key="a">
                <Nem loi={new Error('màn hỏng')} />
            </RanhGioiLoi>,
        );
        expect(screen.getByRole('alert').textContent).toContain('Có lỗi xảy ra');
        expect(screen.getByRole('link', { name: 'Về Hôm nay' }).getAttribute('href')).toBe('/app/hom-nay');
        await cho();
        expect(goi).toHaveLength(1);
        expect(goi[0].body).toMatchObject({
            kind: 'react',
            message: 'màn hỏng',
        });
        expect((goi[0].body as { stack: string }).stack).toContain('Nem');

        r.rerender(
            <RanhGioiLoi key="b">
                <p>Màn mới</p>
            </RanhGioiLoi>,
        );
        expect(screen.getByText('Màn mới')).toBeTruthy();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('nút Tải lại trang tải lại', () => {
        giaApi({ 'POST /api/v1/loi-may': () => ({ status: 204 }) });
        const taiLai = vi.spyOn(taiLaiTrang, 'chay').mockImplementation(() => {});
        render(
            <RanhGioiLoi>
                <Nem loi={new Error('x')} />
            </RanhGioiLoi>,
        );
        screen.getByRole('button', { name: 'Tải lại trang' }).click();
        expect(taiLai).toHaveBeenCalledOnce();
    });

    it('lỗi tải chunk: tự tải lại một lần (không gửi), lần hai trong lúc ngắn thì hiện màn lỗi', async () => {
        const goi = giaApi({ 'POST /api/v1/loi-may': () => ({ status: 204 }) });
        const taiLai = vi.spyOn(taiLaiTrang, 'chay').mockImplementation(() => {});
        const chunk = () => new TypeError('Failed to fetch dynamically imported module: /build/assets/HomNay-abc.js');

        const lan1 = render(
            <RanhGioiLoi>
                <Nem loi={chunk()} />
            </RanhGioiLoi>,
        );
        expect(taiLai).toHaveBeenCalledOnce();
        expect(window.sessionStorage.getItem(KHOA_TAI_LAI_CHUNK)).not.toBeNull();
        expect(screen.queryByRole('alert')).toBeNull();
        lan1.unmount();

        render(
            <RanhGioiLoi>
                <Nem loi={chunk()} />
            </RanhGioiLoi>,
        );
        expect(taiLai).toHaveBeenCalledOnce();
        expect(screen.getByRole('alert').textContent).toContain('Có lỗi xảy ra');
        await cho();
        expect(goi).toEqual([]);
    });
});
