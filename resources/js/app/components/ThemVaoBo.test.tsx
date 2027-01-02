// G5 tuần 1, mục tự kiểm 11: Thêm vào bộ trên trang thẻ; trang của thẻ tự viết.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { giaApi, toiMau, type Tuyen } from '../../test/fakeApi';
import { chiTiet } from '../../test/noiDungGia';
import { renderAppCoTaiKhoan } from '../../test/render';
import type { TheChiTiet } from '../lib/noiDung';

const bo = (id: number, name: string, has: boolean) => ({ id, slug: `bo-${id}`, name, description: null, count: 1, updated_at: 1, due: 0, new: 0, has });
const toi = (doi = {}): Record<string, Tuyen> => ({ 'GET /api/v1/toi': () => ({ json: { data: toiMau(doi) } }) });
const the = (id: number, doi: Partial<TheChiTiet> = {}): Record<string, Tuyen> => ({
    [`GET /api/v1/the/${id}`]: () => ({ json: { data: { ...chiTiet(id), ...doi } } }),
});

async function moThemVaoBo(tuyen: Record<string, Tuyen>) {
    const goi = giaApi({ ...toi(), ...the(2), ...tuyen });
    renderAppCoTaiKhoan('/tu/2');
    // Đợt 27f: Thêm vào bộ nằm trong phiếu của nút ba chấm
    fireEvent.click(await screen.findByRole('button', { name: 'Thêm lựa chọn' }));
    fireEvent.click(screen.getByRole('button', { name: 'Thêm vào bộ' }));
    expect(screen.getByRole('dialog', { name: 'Thêm vào bộ' })).toBeTruthy();
    return goi;
}

describe('Thêm vào bộ', () => {
    it('tích thì thêm, bỏ tích thì bỏ; có câu báo', async () => {
        const goi = await moThemVaoBo({
            'GET /api/v1/bo-cua-toi': () => ({
                json: { data: [bo(1, 'Bánh mì', false), bo(2, 'Ôn thi', true)], meta: { limit: 50, can_create: true, own_cards: 0 } },
            }),
            'POST /api/v1/bo-cua-toi/1/the': () => ({ json: { data: { added: 1, skipped: 0, count: 2 } } }),
            'DELETE /api/v1/bo-cua-toi/2/the/2': () => ({ json: { data: { deleted_card: false, count: 0 } } }),
        });
        const banhMi = (await screen.findByRole('checkbox', { name: 'Bánh mì' })) as HTMLInputElement;
        expect(goi.find((g) => g.url.startsWith('/api/v1/bo-cua-toi'))?.url).toBe('/api/v1/bo-cua-toi?the=2');
        expect(banhMi.checked).toBe(false);
        fireEvent.click(banhMi);
        expect(await screen.findByText('Đã thêm vào “Bánh mì”.')).toBeTruthy();
        expect(goi.find((g) => g.method === 'POST')?.body).toEqual({ card_ids: [2] });
        await waitFor(() => expect((screen.getByRole('checkbox', { name: 'Bánh mì' }) as HTMLInputElement).checked).toBe(true));

        fireEvent.click(screen.getByRole('checkbox', { name: 'Ôn thi' }));
        expect(await screen.findByText('Đã bỏ khỏi “Ôn thi”.')).toBeTruthy();
        expect(goi.some((g) => g.method === 'DELETE' && g.url === '/api/v1/bo-cua-toi/2/the/2')).toBe(true);
    });

    it('tạo bộ mới rồi thêm luôn', async () => {
        let tao = false;
        const goi = await moThemVaoBo({
            'GET /api/v1/bo-cua-toi': () => ({ json: { data: tao ? [bo(5, 'Mới', true)] : [], meta: { limit: 50, can_create: true, own_cards: 0 } } }),
            'POST /api/v1/bo-cua-toi': () => ((tao = true), { status: 201, json: { data: bo(5, 'Mới', false) } }),
            'POST /api/v1/bo-cua-toi/5/the': () => ({ json: { data: { added: 1, skipped: 0, count: 1 } } }),
        });
        fireEvent.change(await screen.findByLabelText('Tên bộ'), { target: { value: 'Mới' } });
        fireEvent.click(screen.getByRole('button', { name: 'Tạo bộ' }));
        await waitFor(() => expect(goi.some((g) => g.url === '/api/v1/bo-cua-toi/5/the')).toBe(true));
        expect(((await screen.findByRole('checkbox', { name: 'Mới' })) as HTMLInputElement).checked).toBe(true);
    });

    it('bộ đã đủ thẻ: hiện thông báo của máy chủ, ô vẫn chưa tích', async () => {
        await moThemVaoBo({
            'GET /api/v1/bo-cua-toi': () => ({ json: { data: [bo(1, 'Bánh mì', false)], meta: { limit: 50, can_create: true, own_cards: 0 } } }),
            'POST /api/v1/bo-cua-toi/1/the': () => ({ status: 422, json: { code: 'bo_day', message: 'Bộ này đã đủ 500 thẻ.' } }),
        });
        fireEvent.click(await screen.findByRole('checkbox', { name: 'Bánh mì' }));
        expect((await screen.findByRole('alert')).textContent).toBe('Bộ này đã đủ 500 thẻ.');
        expect((screen.getByRole('checkbox', { name: 'Bánh mì' }) as HTMLInputElement).checked).toBe(false);
    });

    it('không hiện với khách xem thử', async () => {
        giaApi({ ...toi({ guest: true }), ...the(2) });
        renderAppCoTaiKhoan('/tu/2');
        await screen.findByRole('heading', { level: 1 });
        expect(screen.getByRole('button', { name: 'Đánh dấu sao' })).toBeTruthy();
        expect(screen.queryByRole('button', { name: 'Thêm lựa chọn' })).toBeNull();
    });
});

describe('Trang của thẻ tự viết', () => {
    it('có nhãn; phiếu ba chấm có Sửa thẻ, không có Thêm vào bộ và Báo lỗi; không mời AI giải thích', async () => {
        giaApi({ ...toi({ ai: { state: 'ready' } as never }), ...the(2, { own: true, topic: null, nav: null }) });
        renderAppCoTaiKhoan('/tu/2');
        const dau = (await screen.findByRole('heading', { level: 1 })).closest('header') as HTMLElement;
        expect(within(dau).getByText('Thẻ tự viết')).toBeTruthy();
        expect(screen.queryByRole('button', { name: /^AI phân tích từ này/ })).toBeNull();
        fireEvent.click(within(dau).getByRole('button', { name: 'Thêm lựa chọn' }));
        const phieu = screen.getByRole('dialog', { name: 'das Brot' });
        expect(within(phieu).getByRole('button', { name: 'Sửa thẻ' })).toBeTruthy();
        expect(within(phieu).queryByRole('button', { name: 'Thêm vào bộ' })).toBeNull();
        expect(within(phieu).queryByRole('button', { name: /Báo lỗi/ })).toBeNull();
    });
});
