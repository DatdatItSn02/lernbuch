import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { giaApi, toiMau } from '../../test/fakeApi';
import { StoreProvider, initialState } from '../state/store';
import { TaiKhoanProvider } from '../state/taiKhoan';
import type { TrangThaiAi } from '../lib/ai';
import { Shell } from './Shell';

// Giao diện L, đợt 2: khung app 4 mục và ô Tài khoản (docs/viec-giao-dien-l-dot-2.md, mục 3).

function Where() {
    const { pathname } = useLocation();
    return <output data-testid="duong-dan">{pathname}</output>;
}

function ve(duong: string, coTaiKhoan = false) {
    const cay = (
        <MemoryRouter initialEntries={[duong]}>
            <Routes>
                <Route
                    path="*"
                    element={
                        <Shell>
                            <p>Nội dung</p>
                            <Where />
                        </Shell>
                    }
                />
            </Routes>
        </MemoryRouter>
    );
    return render(<StoreProvider initial={initialState()}>{coTaiKhoan ? <TaiKhoanProvider>{cay}</TaiKhoanProvider> : cay}</StoreProvider>);
}

const thanh = () => screen.getAllByRole('navigation', { name: 'Điều hướng chính' });
const nutTaiKhoan = () => screen.getByRole('button', { name: 'Tài khoản' });
const oTaiKhoan = () => screen.queryByRole('navigation', { name: 'Tài khoản' });
const dangSang = (nav: HTMLElement) =>
    within(nav)
        .queryAllByRole('link')
        .filter((a) => a.getAttribute('aria-current') === 'page')
        .map((a) => a.textContent);

beforeEach(() => {
    document.documentElement.dataset.skin = 'l';
});

afterEach(() => {
    delete document.documentElement.dataset.skin;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe('khung giao diện L', () => {
    it('mỗi thanh điều hướng có đúng 5 mục theo thứ tự (lộ trình học đợt 1: thêm Lộ trình); không còn Ngữ pháp, Bài tập, Sổ tay, Cài đặt trên thanh', () => {
        ve('/hom-nay');
        const ds = thanh();
        expect(ds).toHaveLength(2);
        for (const nav of ds) {
            const links = within(nav).getAllByRole('link');
            expect(links.map((a) => a.textContent)).toEqual(['Hôm nay', 'Lộ trình', 'Chủ đề', 'Kỹ năng', 'Tra từ']);
            expect(links.map((a) => a.getAttribute('href'))).toEqual(['/hom-nay', '/khoa-hoc', '/chu-de', '/bai-tap', '/tra-tu']);
        }
        for (const ten of ['Ngữ pháp', 'Bài tập', 'Sổ tay', 'Cài đặt']) expect(screen.queryByRole('link', { name: ten })).toBeNull();
    });

    it.each([
        ['/bai-tap', 'Kỹ năng'],
        ['/ngu-phap/akkusativ', 'Kỹ năng'],
        ['/dong-tu', 'Kỹ năng'],
        ['/nghe/3', 'Kỹ năng'],
        ['/de-luyen', 'Kỹ năng'],
        ['/tu/abc', 'Chủ đề'],
        ['/lo-trinh/2', 'Hôm nay'],
        ['/khoa-hoc/K01/S01', 'Lộ trình'],
        ['/khoa-hoc', 'Lộ trình'],
    ])('%s: mục %s sáng ở cả hai thanh', (duong, muc) => {
        ve(duong);
        for (const nav of thanh()) expect(dangSang(nav)).toEqual([muc]);
    });

    // Đợt 27k: một viên nền trượt theo mục đang mở ở thanh dưới
    it('viên nền của thanh dưới nằm ở đúng mục; màn không thuộc mục nào thì viên ẩn', () => {
        ve('/chu-de/so-dem');
        const vien = document.querySelector('[data-vien]') as HTMLElement;
        expect(vien.style.getPropertyValue('--i')).toBe('2');
        expect(vien.style.opacity).toBe('1');
        expect(vien.getAttribute('aria-hidden')).toBe('true');
        fireEvent.click(within(thanh()[1]).getByRole('link', { name: 'Tra từ' }));
        expect(vien.style.getPropertyValue('--i')).toBe('4');
        cleanup();
        ve('/cai-dat');
        expect((document.querySelector('[data-vien]') as HTMLElement).style.opacity).toBe('0');
    });

    it('bấm mục ở thanh dưới thì rung nhẹ', () => {
        const rung = vi.fn();
        Object.defineProperty(navigator, 'vibrate', { value: rung, configurable: true });
        ve('/hom-nay');
        fireEvent.click(within(thanh()[1]).getByRole('link', { name: 'Lộ trình' }));
        expect(rung).toHaveBeenCalledWith(8);
        Reflect.deleteProperty(navigator, 'vibrate');
    });

    it('ở /cai-dat không mục nào của thanh sáng; nút Tài khoản có nền mục đang chọn', () => {
        ve('/cai-dat');
        for (const nav of thanh()) expect(dangSang(nav)).toEqual([]);
        expect(nutTaiKhoan().className).toContain('bg-tim-tint');
    });

    it('nút Tài khoản: đóng sẵn; bấm thì mở 4 mục (chưa mở AI thì không có Hỏi AI)', () => {
        ve('/hom-nay');
        expect(nutTaiKhoan().getAttribute('aria-expanded')).toBe('false');
        expect(oTaiKhoan()).toBeNull();
        expect(nutTaiKhoan().className).not.toContain('bg-tim-tint');

        fireEvent.click(nutTaiKhoan());
        expect(nutTaiKhoan().getAttribute('aria-expanded')).toBe('true');
        const o = oTaiKhoan();
        expect(o).not.toBeNull();
        expect(within(o!).getAllByRole('link').map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
            ['Sổ tay', '/so-tay'],
            ['Tiến độ', '/hom-nay#tien-do'],
            ['Cài đặt', '/cai-dat'],
            ['Góp ý', '/lien-he'],
        ]);
    });

    it('tài khoản đã mở AI: ô Tài khoản có thêm Hỏi AI (5 mục)', async () => {
        giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ ai: { state: 'ready', consent_version: '2026-11', limit: 50, used: 0, reset_at: 0 } as TrangThaiAi }) } }) });
        ve('/hom-nay', true);
        await waitFor(() => {
            fireEvent.click(nutTaiKhoan());
            const o = oTaiKhoan();
            const n = o ? within(o).getAllByRole('link').length : 0;
            if (o) fireEvent.click(nutTaiKhoan());
            expect(n).toBe(5);
        });
        fireEvent.click(nutTaiKhoan());
        expect(within(oTaiKhoan()!).getByRole('link', { name: 'Hỏi AI' }).getAttribute('href')).toBe('/hoi-ai');
    });

    it('Escape đóng và đưa tiêu điểm về nút; bấm ra ngoài thì đóng; bấm một mục thì đóng và đổi đường dẫn', () => {
        ve('/hom-nay');
        fireEvent.click(nutTaiKhoan());
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(oTaiKhoan()).toBeNull();
        expect(document.activeElement).toBe(nutTaiKhoan());

        fireEvent.click(nutTaiKhoan());
        fireEvent.pointerDown(screen.getByText('Nội dung'));
        expect(oTaiKhoan()).toBeNull();

        fireEvent.click(nutTaiKhoan());
        fireEvent.pointerDown(within(oTaiKhoan()!).getByRole('link', { name: 'Cài đặt' }));
        expect(oTaiKhoan()).not.toBeNull();
        fireEvent.click(within(oTaiKhoan()!).getByRole('link', { name: 'Cài đặt' }));
        expect(screen.getByTestId('duong-dan').textContent).toBe('/cai-dat');
        expect(oTaiKhoan()).toBeNull();
        expect(nutTaiKhoan().getAttribute('aria-expanded')).toBe('false');
    });

    it.each([
        ['/goi', 'Cài đặt'],
        ['/don/5', 'Cài đặt'],
        ['/so-tay', 'Sổ tay'],
        ['/bo-the/1', 'Sổ tay'],
        ['/tro-giup', 'Góp ý'],
    ])('%s: mở ô Tài khoản thì mục %s mang aria-current', (duong, muc) => {
        ve(duong);
        fireEvent.click(nutTaiKhoan());
        expect(dangSang(oTaiKhoan()!)).toEqual([muc]);
    });

    it('mất mạng thì có dòng báo', () => {
        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
        ve('/hom-nay');
        const bao = screen.getAllByRole('status').filter((e) => e.tagName !== 'OUTPUT');
        expect(bao).toHaveLength(1);
        expect(bao[0].textContent).toContain('Không có mạng');
    });

    it('không có data-skin: dựng khung cũ (Ngữ pháp, Bài tập trên thanh; không có nút Tài khoản)', () => {
        delete document.documentElement.dataset.skin;
        ve('/hom-nay');
        expect(screen.getAllByRole('link', { name: 'Ngữ pháp' }).length).toBeGreaterThan(0);
        expect(screen.getAllByRole('link', { name: 'Bài tập' }).length).toBeGreaterThan(0);
        expect(screen.queryByRole('button', { name: 'Tài khoản' })).toBeNull();
    });

    it('đợt 27e: sang màn mới thì lên đầu trang; lùi lại thì không, để trình duyệt trả lại chỗ đang xem; vào từ màn toàn màn hình cũng lên đầu trang', () => {
        const cuon = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
        function Nut() {
            const di = useNavigate();
            return (
                <>
                    <button onClick={() => void di('/tra-tu')}>Sang</button>
                    <button onClick={() => void di('/tra-tu?q=a')}>Cùng màn</button>
                    <button onClick={() => void di(-1)}>Lùi</button>
                </>
            );
        }
        const bam = (ten: string) => fireEvent.click(screen.getByRole('button', { name: ten }));
        render(
            <StoreProvider initial={initialState()}>
                <MemoryRouter initialEntries={['/hoc']}>
                    <Routes>
                        <Route path="/hoc" element={<Nut />} />
                        <Route
                            path="*"
                            element={
                                <Shell>
                                    <Nut />
                                    <Where />
                                </Shell>
                            }
                        />
                    </Routes>
                </MemoryRouter>
            </StoreProvider>,
        );
        bam('Sang');
        expect(cuon).toHaveBeenCalledTimes(1);
        bam('Cùng màn');
        expect(cuon).toHaveBeenCalledTimes(1);
        fireEvent.click(within(thanh()[1]).getByRole('link', { name: 'Hôm nay' }));
        expect(cuon).toHaveBeenCalledTimes(2);
        bam('Lùi');
        expect(screen.getByTestId('duong-dan').textContent).toBe('/tra-tu');
        expect(cuon).toHaveBeenCalledTimes(2);
    });

    it('trong khung L, đổi màn bằng thanh dưới thì tiêu điểm vào nội dung', () => {
        ve('/hom-nay');
        act(() => {
            within(thanh()[1]).getByRole('link', { name: 'Tra từ' }).click();
        });
        expect(screen.getByTestId('duong-dan').textContent).toBe('/tra-tu');
        expect(document.activeElement?.id).toBe('noi-dung');
    });
});
