// G5 tuần 4, mục tự kiểm 17 (phần D): AI rút từ của bài nghe; chọn, lưu vào bộ mới và bộ có sẵn; lỗi 409 xoá danh sách.
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { TrangThaiAi } from '../../lib/ai';
import { giaApi, toiMau, type Tuyen } from '../../../test/fakeApi';
import { renderAppCoTaiKhoan } from '../../../test/render';

const SAN_SANG: TrangThaiAi = { state: 'ready', consent_version: 'x', limit: 3, used: 0, reset_at: 0 };
const META = { cached: false, limit: 3, used: 1, remaining: 2, reset_at: 0 };
const BAI = { id: 5, title: 'Im Café', level: 'A1', kind: 'file', timed: true, own: false, passed: 0, audio_url: null, video_id: null, segments: [], segment_count: 3, progress: {}, transcript: null };
const MUC = [
    { i: 0, de: 'Kaffee', type: 'word', article: 'der', forms: 'die Kaffees', vi: 'cà phê', example_de: 'Ich hätte gern einen Kaffee.', example_vi: 'Tôi muốn một ly cà phê.', have: false },
    { i: 1, de: 'Guten Morgen', type: 'phrase', article: '', forms: '', vi: 'chào buổi sáng', example_de: '', example_vi: '', have: true },
    { i: 2, de: 'warten auf + Akk', type: 'verb_prep', article: '', forms: '', vi: 'chờ', example_de: '', example_vi: '', have: false },
];

function mo(doi: Record<string, Tuyen> = {}, ai: TrangThaiAi = SAN_SANG) {
    const goi = giaApi({
        'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai }) } }),
        'GET /api/v1/nghe/5': () => ({ json: { data: BAI } }),
        'GET /api/v1/bo-cua-toi': () => ({ json: { data: [{ id: 9, slug: 'bo-9', name: 'Của tôi', description: null, count: 2, updated_at: 0 }], meta: {} } }),
        'POST /api/v1/nghe/5/tu-vung': () => ({ json: { data: { items: MUC, truncated: true }, meta: META } }),
        'POST /api/v1/nghe/5/tu-vung/luu': () => ({ status: 201, json: { data: { deck_id: 11, slug: 'bo-11', saved: 2, skipped: 0 } } }),
        ...doi,
    });
    renderAppCoTaiKhoan('/nghe/5/tu-vung');
    return goi;
}

describe('Từ vựng của bài nghe (AI rút từ)', () => {
    it('rút: danh sách có checkbox và nhãn, mục đã có không chọn sẵn, loại bằng chữ, câu báo cắt bớt; lưu vào bộ mới với tên mặc định', async () => {
        const goi = mo();
        expect(await screen.findByRole('heading', { level: 1, name: 'Từ vựng của bài: Im Café' })).toBeTruthy();
        fireEvent.click(await screen.findByRole('button', { name: 'Lọc từ' }));

        const kaffee = (await screen.findByRole('checkbox', { name: 'der Kaffee' })) as HTMLInputElement;
        const morgen = screen.getByRole('checkbox', { name: 'Guten Morgen' }) as HTMLInputElement;
        expect([kaffee.checked, morgen.checked]).toEqual([true, false]);
        expect(screen.getByText(/Đã có trong thẻ của bạn/)).toBeTruthy();
        expect(screen.getByText('Động từ + giới từ')).toBeTruthy();
        expect(screen.getByText('AI, chưa duyệt')).toBeTruthy();
        expect(screen.getByText('Bài dài: AI chỉ đọc phần đầu của lời thoại.')).toBeTruthy();
        expect(screen.getByText('Còn 2 lượt AI hôm nay.')).toBeTruthy();

        fireEvent.click(screen.getByRole('button', { name: 'Lưu 2 thẻ' }));
        await waitFor(() => expect(screen.getByText(/Đã lưu 2 thẻ vào bộ Bài nghe: Im Café\./)).toBeTruthy());
        expect(screen.getByRole('link', { name: 'Mở bộ' }).getAttribute('href')).toBe('/bo-the/11');
        expect(goi.filter((g) => g.method === 'POST').at(-1)?.body).toEqual({ items: [{ i: 0, de: 'Kaffee' }, { i: 2, de: 'warten auf + Akk' }], name: 'Bài nghe: Im Café' });
    });

    it('lưu vào bộ có sẵn; bỏ chọn hết thì nút lưu tắt; lỗi 409 hiện chữ và xoá danh sách', async () => {
        let lan = 0;
        const goi = mo({
            'POST /api/v1/nghe/5/tu-vung/luu': () =>
                ++lan === 1
                    ? { status: 201, json: { data: { deck_id: 9, slug: 'bo-9', saved: 1, skipped: 0 } } }
                    : { status: 409, json: { code: 'rut_tu_doi', message: 'Danh sách gợi ý đã thay đổi. Bạn bấm Lọc từ lại nhé.' } },
        });
        fireEvent.click(await screen.findByRole('button', { name: 'Lọc từ' }));
        await screen.findByRole('checkbox', { name: 'der Kaffee' });
        fireEvent.click(screen.getByRole('button', { name: 'Bỏ chọn tất cả' }));
        expect((screen.getByRole('button', { name: 'Lưu 0 thẻ' }) as HTMLButtonElement).disabled).toBe(true);

        fireEvent.click(screen.getByRole('checkbox', { name: 'der Kaffee' }));
        fireEvent.change(screen.getByLabelText('Lưu vào bộ'), { target: { value: '9' } });
        expect(screen.queryByLabelText('Tên bộ mới')).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Lưu 1 thẻ' }));
        await screen.findByText(/Đã lưu 1 thẻ vào bộ Của tôi\./);
        expect(goi.filter((g) => g.method === 'POST').at(-1)?.body).toEqual({ items: [{ i: 0, de: 'Kaffee' }], deck_id: 9 });

        fireEvent.click(screen.getByRole('button', { name: 'Chọn tất cả' }));
        fireEvent.click(screen.getByRole('button', { name: 'Lưu 3 thẻ' }));
        expect((await screen.findByRole('alert')).textContent).toBe('Danh sách gợi ý đã thay đổi. Bạn bấm Lọc từ lại nhé.');
        expect(screen.queryByRole('checkbox')).toBeNull();
    });

    it('chưa đồng ý AI: cổng AI, không có nút rút', async () => {
        mo({}, { state: 'need_consent', consent_version: 'x', min_age: 18 });
        await screen.findByRole('heading', { level: 1, name: 'Từ vựng của bài: Im Café' });
        expect(screen.queryByRole('button', { name: 'Lọc từ' })).toBeNull();
    });
});
