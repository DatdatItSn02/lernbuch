import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LoaiMuc } from '../lib/hoTro';
import { StoreProvider, initialState } from '../state/store';
import { TaiKhoanProvider, type Toi } from '../state/taiKhoan';
import { giaApi, toiMau, type LanGoi, type Tuyen } from '../../test/fakeApi';
import { giaNoiDung, tuyenThe } from '../../test/noiDungGia';
import { renderAppCoTaiKhoan } from '../../test/render';
import { NutBaoLoi } from './NutBaoLoi';

// Mục tự kiểm 15 (giao diện): nút Báo lỗi mở form tại chỗ, gửi đúng mục, kiểm lý do và mô tả, báo hết lượt, cảm ơn.

const DA_NHAN: Tuyen = () => ({ status: 201, json: { data: { id: 9 } } });

function mo(loai: LoaiMuc, ma: number, tuyen: Record<string, Tuyen> = {}, toi: Partial<Toi> = {}): LanGoi[] {
    const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau(toi) } }), 'POST /api/v1/bao-loi': DA_NHAN, ...tuyen });
    render(
        <StoreProvider initial={initialState()}>
            <TaiKhoanProvider>
                <NutBaoLoi loai={loai} ma={ma} />
            </TaiKhoanProvider>
        </StoreProvider>,
    );
    return goi;
}
const guiDi = (goi: LanGoi[]) => goi.filter((g) => g.method === 'POST' && g.url === '/api/v1/bao-loi');
const nutGui = () => screen.getByRole('button', { name: 'Gửi báo lỗi' }) as HTMLButtonElement;

afterEach(() => vi.restoreAllMocks());

describe('NutBaoLoi', () => {
    it.each([
        ['card', 7],
        ['card_example', 31],
        ['exercise', 120],
        ['grammar_lesson', 5],
        ['verb', 44],
    ] as const)('%s: gửi đúng target_type, target_id; xong thì đóng form và cảm ơn', async (loai, ma) => {
        const goi = mo(loai, ma);
        fireEvent.click(await screen.findByRole('button', { name: 'Báo lỗi' }));
        expect(nutGui().disabled).toBe(true);
        fireEvent.click(screen.getByRole('radio', { name: 'Lỗi chính tả' }));
        fireEvent.change(screen.getByLabelText('Mô tả thêm'), { target: { value: '  Thiếu dấu umlaut  ' } });
        expect(screen.getByText('16/1000')).toBeTruthy();
        fireEvent.click(nutGui());

        expect((await screen.findByRole('status')).textContent).toBe('Đã gửi. Cảm ơn bạn.');
        expect(guiDi(goi)[0].body).toEqual({ target_type: loai, target_id: ma, reason: 'typo', message: 'Thiếu dấu umlaut' });
        expect(screen.queryByRole('button', { name: 'Gửi báo lỗi' })).toBeNull();
    });

    it('không viết mô tả thì gửi message null', async () => {
        const goi = mo('card', 7);
        fireEvent.click(await screen.findByRole('button', { name: 'Báo lỗi' }));
        fireEvent.click(screen.getByRole('radio', { name: 'Âm thanh' }));
        fireEvent.click(nutGui());
        await screen.findByRole('status');
        expect(guiDi(goi)[0].body).toMatchObject({ reason: 'audio', message: null });
    });

    it('Khác mà chưa viết mô tả thì nút gửi tắt; quá 1.000 ký tự thì báo và tắt', async () => {
        const goi = mo('card', 7);
        fireEvent.click(await screen.findByRole('button', { name: 'Báo lỗi' }));
        fireEvent.click(screen.getByRole('radio', { name: 'Khác' }));
        expect(nutGui().disabled).toBe(true);
        expect(screen.getByText('Chọn Khác thì cần viết mô tả.')).toBeTruthy();
        const o = screen.getByLabelText('Mô tả thêm');
        fireEvent.change(o, { target: { value: '   ' } });
        expect(nutGui().disabled).toBe(true);
        fireEvent.change(o, { target: { value: 'a'.repeat(1001) } });
        expect(nutGui().disabled).toBe(true);
        expect(screen.getByText('Dài quá: tối đa 1000 ký tự.')).toBeTruthy();
        expect(o.getAttribute('aria-invalid')).toBe('true');
        fireEvent.change(o, { target: { value: 'Ví dụ sai ngữ cảnh' } });
        expect(nutGui().disabled).toBe(false);
        fireEvent.submit(nutGui().form as HTMLFormElement);
        await screen.findByRole('status');
        expect(guiDi(goi)).toHaveLength(1);
    });

    it('429: hiện câu báo của máy chủ, form vẫn mở', async () => {
        mo('card', 7, { 'POST /api/v1/bao-loi': () => ({ status: 429, json: { code: 'bao_loi_het_luot', message: 'Hôm nay bạn đã gửi 10 báo lỗi. Mai gửi tiếp nhé.' } }) });
        fireEvent.click(await screen.findByRole('button', { name: 'Báo lỗi' }));
        fireEvent.click(screen.getByRole('radio', { name: 'Sai nghĩa' }));
        fireEvent.click(nutGui());
        expect((await screen.findByRole('alert')).textContent).toBe('Hôm nay bạn đã gửi 10 báo lỗi. Mai gửi tiếp nhé.');
        expect(nutGui()).toBeTruthy();
    });

    it('Huỷ đóng form, không gửi gì', async () => {
        const goi = mo('verb', 44);
        fireEvent.click(await screen.findByRole('button', { name: 'Báo lỗi' }));
        fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }));
        expect(screen.queryByRole('radio')).toBeNull();
        expect(guiDi(goi)).toHaveLength(0);
    });

    it('bàn phím: mở thì tiêu điểm ở lý do đầu tiên; Huỷ hay gửi xong thì tiêu điểm về nút Báo lỗi', async () => {
        mo('card', 7);
        fireEvent.click(await screen.findByRole('button', { name: 'Báo lỗi' }));
        expect(document.activeElement).toBe(screen.getAllByRole('radio')[0]);
        fireEvent.click(screen.getByRole('button', { name: 'Huỷ' }));
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Báo lỗi' }));

        fireEvent.click(screen.getByRole('button', { name: 'Báo lỗi' }));
        fireEvent.click(screen.getByRole('radio', { name: 'Lỗi chính tả' }));
        fireEvent.click(nutGui());
        await screen.findByRole('status');
        expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Báo lỗi' }));
    });

    it('khách xem thử không thấy nút', async () => {
        const goi = mo('card', 7, {}, { guest: true });
        await waitFor(() => expect(goi.some((g) => g.url === '/api/v1/toi')).toBe(true));
        await new Promise((r) => setTimeout(r, 20));
        expect(screen.queryByRole('button', { name: 'Báo lỗi' })).toBeNull();
    });
});

describe('Báo lỗi trên thẻ từ', () => {
    it('có nút cho thẻ và cho từng câu ví dụ; câu ví dụ gửi card_example với id của câu', async () => {
        const goi = giaNoiDung({
            'GET /api/v1/toi': () => ({ json: { data: toiMau() } }),
            'POST /api/v1/bao-loi': DA_NHAN,
            ...tuyenThe(1, { examples: [{ id: 11, sentence: 'Ich möchte zwei Brötchen, bitte.', translations: { vi: 'Cho tôi hai cái bánh mì nhỏ.' } }] }),
        });
        renderAppCoTaiKhoan('/tu/1');
        const nutCau = await screen.findByRole('button', { name: 'Báo lỗi câu: Ich möchte zwei Brötchen, bitte.' });
        expect(screen.getAllByRole('button', { name: /^Báo lỗi/ })).toHaveLength(2);
        fireEvent.click(nutCau);
        const form = screen.getByRole('form', { name: 'Báo lỗi câu: Ich möchte zwei Brötchen, bitte.' });
        fireEvent.click(within(form).getByRole('radio', { name: 'Ngữ pháp' }));
        fireEvent.click(within(form).getByRole('button', { name: 'Gửi báo lỗi' }));
        await waitFor(() => expect(guiDi(goi)).toHaveLength(1));
        expect(guiDi(goi)[0].body).toEqual({ target_type: 'card_example', target_id: 11, reason: 'grammar', message: null });
    });
});
