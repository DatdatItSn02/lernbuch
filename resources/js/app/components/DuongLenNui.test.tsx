import 'fake-indexeddb/auto';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { giaApi, toiMau, type Tuyen } from '../../test/fakeApi';
import { CAC_THE, homNayMau } from '../../test/noiDungGia';
import { renderAppCoTaiKhoan } from '../../test/render';
import { datLaiChoTest } from '../lib/hangCho';

// Giao diện L, đợt 5c: đường lên đỉnh và phiếu chặng ở màn Tiến độ (docs/viec-giao-dien-l-dot-5c.md 1.4).
const tomTat = (id: number) => {
    const x = CAC_THE.find((c) => c.id === id)!;
    return { id: x.id, collection: x.collection, front: x.front, article: x.article, word: x.word, gender: x.gender, pos: x.pos, forms: x.forms, level: x.level,
        image: x.image, meanings: x.meanings, audio: x.audio, starred: x.starred };
};
const DL = { coins: { balance: 0, total: 0 }, streak: { current: 5, longest: 12, freezes: 0, freeze_max: 2, freeze_price: 300 }, badges: [], coin_log: [] };

const mo = (tuyen: Record<string, Tuyen> = {}) => {
    giaApi({
        'GET /api/v1/toi': () => ({ json: { data: toiMau() } }),
        'GET /api/v1/thanh-tich': () => ({ json: { data: DL } }),
        'GET /api/v1/hom-nay': () => ({ json: { data: homNayMau() } }),
        'GET /api/v1/tien-do': () => ({ json: { data: { moved_up_today: 3 } } }),
        'GET /api/v1/tien-do/chang/2': () => ({ json: { data: { level: 2, total: 5, due: 3, cards: [tomTat(1), tomTat(2)] } } }),
        'GET /api/v1/tien-do/chang/5': () => ({ json: { data: { level: 5, total: 0, due: 0, cards: [] } } }),
        ...tuyen,
    });
    renderAppCoTaiKhoan('/thanh-tich');
    return screen.findByRole('heading', { level: 2, name: 'Đường lên đỉnh' });
};
const chang = (ten: string) => screen.getByRole('button', { name: new RegExp(`^${ten}`) });

beforeEach(async () => {
    document.documentElement.dataset.skin = 'l';
    await datLaiChoTest();
});
afterEach(async () => {
    delete document.documentElement.dataset.skin;
    await datLaiChoTest();
});

describe('Đường lên đỉnh', () => {
    it('sáu chặng từ đỉnh xuống thung lũng, tên đọc ra là chữ nhìn thấy: độ cao, số từ, đến hạn', async () => {
        await mo();
        const ds = document.querySelector('[data-duong-len-nui] ol')!;
        const ten = [...ds.querySelectorAll('[data-ten-chang]')].map((x) => x.textContent);
        expect(ten).toEqual(['Đỉnh núi', 'Tuyết', 'Sườn đá', 'Đồng cỏ', 'Rừng thông', 'Thung lũng']);
        const chu = chang('Đồng cỏ').textContent!;
        expect(chu).toContain('1.700 m');
        expect(chu).toContain('3 đến hạn');
        await waitFor(() => expect(chang('Đồng cỏ').textContent).toContain('5từ'));
        // Câu "Hôm nay…" cần GET hom-nay, có thể về sau dữ liệu chặng
        expect(await screen.findByText('Hôm nay 3 từ đã lên chặng cao hơn.')).toBeTruthy();
        expect(screen.getByText('Còn 8 từ nữa là có 10 từ lên đến đỉnh.')).toBeTruthy();
    });

    it('bấm Đồng cỏ: phiếu có ảnh, chữ Đức, danh sách từ, link ôn; Esc đóng, tiêu điểm về nút', async () => {
        await mo();
        fireEvent.click(chang('Đồng cỏ'));
        const hop = screen.getByRole('dialog', { name: 'Đồng cỏ' });
        expect(hop.querySelector('img')!.getAttribute('srcset')).toBe('/img/chang/2-800.jpg 800w, /img/chang/2-1600.jpg 1600w');
        expect(within(hop).getByText('die Wiese')).toBeTruthy();
        const on = await within(hop).findByRole('link', { name: 'Ôn 2 từ này' });
        expect(on.getAttribute('href')).toBe('/hoc?the=1,2');
        expect(within(hop).getByText('và 3 từ khác')).toBeTruthy();
        fireEvent.keyDown(hop, { key: 'Escape' });
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        await waitFor(() => expect(document.activeElement).toBe(chang('Đồng cỏ')));
    });

    it('chặng trống: câu báo, không có link; API lỗi: báo lỗi', async () => {
        await mo({ 'GET /api/v1/tien-do/chang/3': () => ({ status: 500, json: { code: 'loi', message: '' } }) });
        fireEvent.click(chang('Đỉnh núi'));
        expect(await screen.findByText('Chưa có từ nào ở chặng này.')).toBeTruthy();
        expect(within(screen.getByRole('dialog')).queryByRole('link', { name: /từ này/ })).toBeNull();
        fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
        fireEvent.click(chang('Sườn đá'));
        expect(await within(screen.getByRole('dialog')).findByRole('alert')).toBeTruthy();
    });

    it('/tien-do lỗi: không có câu lên chặng, trang vẫn đủ', async () => {
        await mo({ 'GET /api/v1/tien-do': () => ({ status: 500, json: { code: 'loi', message: '' } }) });
        expect(screen.queryByText(/đã lên chặng cao hơn/)).toBeNull();
        expect(screen.getByRole('tablist', { name: 'Chọn ngày' })).toBeTruthy();
    });
});
