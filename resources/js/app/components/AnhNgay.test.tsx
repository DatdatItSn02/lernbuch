import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { anhMau } from '../../test/anhNgayGia';
import { giaApi, toiMau, type Tuyen } from '../../test/fakeApi';
import { initialState, StoreProvider } from '../state/store';
import { TaiKhoanProvider, useTaiKhoan } from '../state/taiKhoan';
import { AnhCuaNgay } from './AnhNgay';

// Giao diện L, đợt 4: nhãn từ trên ảnh và phiếu từ (docs/viec-giao-dien-l-dot-4.md 1.5).
/** Chờ GET /toi về rồi mới vẽ ảnh (nút sao cần biết có phải khách không). */
let kieuVe: 'lon' | 'ngang' = 'lon';
function SauKhiCoToi() {
    return useTaiKhoan().toi ? <AnhCuaNgay anh={anhMau()} kieu={kieuVe} /> : null;
}
const mo = async (o: { khach?: boolean; tuyen?: Record<string, Tuyen> } = {}) => {
    const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau(o.khach ? { guest: true } : {}) } }), ...o.tuyen });
    render(
        <StoreProvider initial={initialState()}>
            <TaiKhoanProvider>
                <MemoryRouter>
                    <SauKhiCoToi />
                </MemoryRouter>
            </TaiKhoanProvider>
        </StoreProvider>,
    );
    await waitFor(() => expect(document.querySelectorAll('[data-nhan-tu]').length).toBeGreaterThan(0));
    return goi;
};
const nhan = (tu: string) => screen.getAllByRole('button', { name: new RegExp(`^${tu}`) })[0];

beforeEach(() => {
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => {
        f(0);
        return 0;
    });
});

afterEach(() => {
    vi.unstubAllGlobals();
    kieuVe = 'lon';
});

// Đợt 10 (docs/viec-giao-dien-l-dot-10.md 1.1): mỗi từ chỉ hiện một nhãn. Lớp hiển thị do nơi gọi đưa vào, không để
// inline-flex ở lớp gốc cạnh hidden (CSS dựng ra .hidden đứng trước .inline-flex nên inline-flex thắng, điện thoại hiện hai nhãn).
describe('Ảnh của ngày: lớp hiển thị của nhãn', () => {
    const lop = () => screen.getAllByRole('button', { name: /^(das|die|der) / }).map((b) => b.className.split(/\s+/));

    it('phủ ngang (Hôm nay): điện thoại chỉ hiện nhãn của từ chính, nhãn khác từ md; không nhãn nào vừa hidden vừa inline-flex', async () => {
        kieuVe = 'ngang';
        await mo();
        const ds = lop();
        for (const l of ds) if (l.includes('hidden')) expect(l).not.toContain('inline-flex');
        expect(ds.filter((l) => l.includes('md:inline-flex'))).toHaveLength(ds.length - 1);
        expect(nhan('das Brot').className.split(/\s+/)).toContain('inline-flex');
    });

    it('kiểu lớn (màn Ảnh hôm nay): mọi nhãn hiện, không có nhãn góc', async () => {
        await mo();
        const ds = lop();
        expect(ds.length).toBeGreaterThan(0);
        for (const l of ds) {
            expect(l).toContain('inline-flex');
            expect(l).not.toContain('hidden');
            expect(l).not.toContain('md:hidden');
        }
    });
});

describe('Ảnh của ngày: nhãn và phiếu từ', () => {
    it('ảnh lớn có đủ nhãn theo toạ độ, chữ Đức có lang="de"', async () => {
        await mo();
        expect(screen.getAllByRole('button', { name: /^das Brötchen|^das Brot|^der Ofen/ })).toHaveLength(3);
        expect(nhan('der Ofen').style.left).toBe('80%');
        expect(nhan('der Ofen').querySelector('[lang="de"]')?.textContent).toBe('der Ofen');
    });

    it('bấm nhãn mở hộp thoại; nút sao gọi PUT so-tay và đổi aria-pressed; Esc đóng, tiêu điểm về nhãn', async () => {
        const goi = await mo({ tuyen: { 'PUT /api/v1/the/1/so-tay': (b) => ({ json: { data: { starred: (b as { starred: boolean }).starred, note: null } } }) } });
        fireEvent.click(nhan('das Brötchen'));
        const hop = screen.getByRole('dialog', { name: 'das Brötchen' });
        expect(document.activeElement).toBe(within(hop).getByRole('button', { name: 'Đóng' }));
        expect(within(hop).getByRole('link', { name: 'Mở thẻ' }).getAttribute('href')).toBe('/tu/1');
        const sao = within(hop).getByRole('button', { name: 'Lưu das Brötchen vào Sổ tay' });
        expect(sao.getAttribute('aria-pressed')).toBe('false');
        await act(async () => fireEvent.click(sao));
        await waitFor(() => expect(sao.getAttribute('aria-pressed')).toBe('true'));
        expect(goi.find((g) => g.method === 'PUT')?.body).toEqual({ starred: true });

        fireEvent.keyDown(hop, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(document.activeElement).toBe(nhan('das Brötchen'));

        // Mở lại: sao vẫn đúng
        fireEvent.click(nhan('das Brötchen'));
        expect(screen.getByRole('button', { name: 'Lưu das Brötchen vào Sổ tay' }).getAttribute('aria-pressed')).toBe('true');
    });

    it('lưu Sổ tay lỗi: trả lại và báo', async () => {
        await mo({ tuyen: { 'PUT /api/v1/the/2/so-tay': () => ({ status: 500, json: { code: 'loi', message: '' } }) } });
        fireEvent.click(nhan('das Brot'));
        const sao = screen.getByRole('button', { name: 'Lưu das Brot vào Sổ tay' });
        await act(async () => fireEvent.click(sao));
        await screen.findByRole('alert');
        expect(sao.getAttribute('aria-pressed')).toBe('false');
    });

    it('từ không có thẻ: không có nút sao, không có Mở thẻ, vẫn nghe được', async () => {
        await mo();
        fireEvent.click(nhan('der Ofen'));
        const hop = screen.getByRole('dialog', { name: 'der Ofen' });
        expect(within(hop).queryByRole('button', { name: /Sổ tay/ })).toBeNull();
        expect(within(hop).queryByRole('link', { name: 'Mở thẻ' })).toBeNull();
        expect(within(hop).getByRole('button', { name: 'Nghe từ der Ofen' })).toBeTruthy();
        fireEvent.click(within(hop).getByRole('button', { name: 'Đóng' }));
    });

    it('khách xem thử: không có nút sao', async () => {
        await mo({ khach: true });
        fireEvent.click(nhan('das Brötchen'));
        expect(screen.queryByRole('button', { name: /Sổ tay/ })).toBeNull();
    });
});

describe('Ảnh phủ ngang: đặt nhãn theo khung đã đo', () => {
    it('đo khung và nhãn rồi cắt ảnh cho các vật nằm trọn trong khung, nhãn đặt đúng vật; khung thấp quá thì vật bị cắt mất ẩn nhãn (bàn phím và trình đọc cũng bỏ qua)', async () => {
        kieuVe = 'ngang';
        let goi: () => void = () => {};
        const thoi = vi.fn();
        vi.stubGlobal(
            'ResizeObserver',
            class {
                constructor(f: () => void) {
                    goi = f;
                }
                observe() {}
                disconnect = thoi;
            },
        );
        const kt = (ten: 'clientWidth' | 'clientHeight' | 'offsetWidth' | 'offsetHeight', v: number) => vi.spyOn(HTMLElement.prototype, ten, 'get').mockReturnValue(v);
        kt('clientWidth', 1200);
        const cao = kt('clientHeight', 400);
        kt('offsetWidth', 160);
        kt('offsetHeight', 44);
        await mo();
        const anh = () => document.querySelector<HTMLImageElement>('[data-khung-ngang] img')!;
        // Chưa đo: nhãn và ảnh chưa hiện để không nhảy chỗ
        expect(document.querySelectorAll<HTMLElement>('[data-nhan-tu]')[0].style.visibility).toBe('hidden');
        expect(anh().style.visibility).toBe('hidden');
        act(() => goi());
        const o = () => [...document.querySelectorAll<HTMLElement>('[data-nhan-tu]')].map((x) => [x.style.left, x.style.top, x.style.visibility]);
        // Ảnh 1920 × 1280 phủ khung 1200 × 400: cao 800, khung thấy 400. das Brötchen 30/40, das Brot 60/50 (từ chính), der Ofen 80/20.
        // Điểm giữ 50/50 muốn cắt 200 ở trên (der Ofen mất); cả ba vật vừa khung kèm lề (48px, từ chính 72px) khi chỉ cắt 112 ở trên
        expect(o()).toEqual([
            ['360px', '208px', ''],
            ['720px', '288px', ''],
            ['960px', '48px', ''],
        ]);
        expect(anh().style.objectPosition).toBe('50% 28%');
        expect(anh().style.visibility).toBe('');
        expect(screen.getByRole('button', { name: /^der Ofen/ })).toBeTruthy();

        // Khung thấp 240: không chứa nổi cả ba. Giữ từ chính das Brot (cách mép dưới hơn 72px) và das Brötchen (cách mép trên đúng lề
        // 48px), der Ofen nằm hẳn ngoài khung nên ẩn nhãn
        cao.mockReturnValue(240);
        act(() => goi());
        expect(o().slice(0, 2)).toEqual([
            ['360px', '48px', ''],
            ['720px', '128px', ''],
        ]);
        expect(o()[2][2]).toBe('hidden');
        expect(anh().style.objectPosition).toBe('50% 48.57%');
        expect(screen.queryByRole('button', { name: /^der Ofen/ })).toBeNull();
        cleanup();
        expect(thoi).toHaveBeenCalled();
        vi.restoreAllMocks();
    });
});
