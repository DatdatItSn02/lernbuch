import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { giaApi, toiMau } from '../../test/fakeApi';
import { renderWith } from '../../test/render';
import type { MucTo } from '../lib/doc';
import { quenDaTai } from '../lib/useApi';
import { TaiKhoanProvider } from '../state/taiKhoan';
import { CauToTu } from './CauToTu';

// 02/01/2027, docs/viec-giao-dien-tu-kho.md: bài đọc chỉ tô từ khó, chạm mới hiện nghĩa.

const CAU = 'Tom bleibt am Tor stecken. Er ist müde, aber froh.';
const o = (chu: string): [number, number] => [CAU.indexOf(chu), CAU.indexOf(chu) + chu.length];
const KET: MucTo = { de: 'bleibt ... stecken', en: 'bị kẹt lại', head: 'bleibt … stecken', base: 'stecken bleiben', def: 'nicht weiterkommen', mark: { p: 0, at: [o('bleibt'), o('stecken')], text: 'bleibt … stecken' }, card: { id: 9, starred: false } };
const MUDE: MucTo = { de: 'müde', en: 'mệt', head: 'müde', mark: { p: 0, at: [o('müde')], text: 'müde' } };

afterEach(() => {
    vi.unstubAllGlobals();
    quenDaTai();
});
const nut = (ten: string) => screen.getByRole('button', { name: ten });
const the = () => screen.queryByRole('region');
const manh = (k: number) => [...document.querySelectorAll(`[data-to="${k}"]`)];

describe('CauToTu', () => {
    it('chỉ chỗ tô là nút, chữ ngoài là chữ thường; cụm tách hai mảnh là một nút, không gọi mạng', () => {
        const goi = giaApi({});
        renderWith(<CauToTu cau={CAU} to={[MUDE, KET]} />);
        expect(screen.getByRole('group').textContent).toBe(CAU);
        expect(screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['bleibt … stecken', 'müde']);
        expect(manh(0).map((m) => m.textContent)).toEqual(['bleibt', 'stecken']);
        fireEvent.click(screen.getByText(/Er ist/));
        expect(the()).toBeNull();
        fireEvent.click(nut('müde'));
        expect(the()!.textContent).toContain('mệt');
        expect(goi).toEqual([]);
    });

    it('chạm mảnh thứ hai cũng mở đúng thẻ, hai mảnh cùng đổi màu; có nguyên mẫu, định nghĩa, link; chạm lại thì đóng', () => {
        giaApi({});
        renderWith(<CauToTu cau={CAU} to={[KET, MUDE]} />);
        fireEvent.click(manh(0)[1]);
        const t = within(screen.getByRole('region', { name: 'Nghĩa của “bleibt … stecken”' }));
        expect(manh(0).every((m) => m.className.includes('bg-nhan text-on-nhan'))).toBe(true);
        expect(manh(1)[0].className).toContain('bg-tim-tint');
        expect(nut('bleibt … stecken').getAttribute('aria-expanded')).toBe('true');
        expect(t.getByText('Nguyên mẫu: stecken bleiben')).toBeTruthy();
        expect(t.getByText('nicht weiterkommen').getAttribute('lang')).toBe('de');
        expect(t.getByRole('link').getAttribute('href')).toBe('/tu/9');
        fireEvent.click(manh(0)[0]);
        expect(the()).toBeNull();
    });

    it('mục không có base, card, def: thẻ chỉ có chữ, nghĩa, nút nghe; mạo từ tách màu', () => {
        giaApi({});
        renderWith(<CauToTu cau="Der See ist kalt." to={[{ ...MUDE, head: 'der See', en: 'hồ', mark: { p: 0, at: [[4, 7]], text: 'See' } }]} />);
        fireEvent.click(nut('See'));
        const t = within(the()!);
        expect(t.queryByText(/Nguyên mẫu/)).toBeNull();
        expect(t.queryByRole('link')).toBeNull();
        expect(t.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual(['Đóng', 'Nghe']);
        expect(t.getByText('der').className).toContain('text-nhan');
    });

    it('bàn phím: mũi tên, Home, End nhảy giữa chỗ tô và không lọt ra màn; Enter, Space mở; Esc đóng và về lại chỗ tô', () => {
        giaApi({});
        const man = vi.fn();
        renderWith(<CauToTu cau={CAU} to={[KET, MUDE]} />);
        window.addEventListener('keydown', man);
        const [a, b] = [nut('bleibt … stecken'), nut('müde')];
        expect([a.tabIndex, b.tabIndex]).toEqual([0, -1]);
        a.focus();
        fireEvent.keyDown(a, { key: 'ArrowRight' });
        expect(document.activeElement).toBe(b);
        fireEvent.keyDown(b, { key: 'ArrowRight' });
        expect(document.activeElement).toBe(b);
        fireEvent.keyDown(b, { key: 'Home' });
        expect(document.activeElement).toBe(a);
        fireEvent.keyDown(a, { key: 'End' });
        man.mockClear();
        fireEvent.keyDown(b, { key: ' ' });
        expect(the()!.textContent).toContain('mệt');
        expect(man).not.toHaveBeenCalled();
        window.removeEventListener('keydown', man);
        fireEvent.keyDown(b, { key: 'Escape' });
        expect(the()).toBeNull();
        expect(document.activeElement).toBe(b);
        fireEvent.keyDown(b, { key: 'Enter' });
        expect(the()).not.toBeNull();
    });

    it('câu đang nghe: chữ thường và chỗ tô cùng nền bút dạ, chỗ tô giữ gạch dưới; ngoài câu đó thì không', () => {
        giaApi({});
        renderWith(<CauToTu cau={CAU} to={[KET, MUDE]} sang={[0, 26]} />);
        expect([...document.querySelectorAll('[data-sang]')].map((x) => x.textContent).join('')).toBe('Tom bleibt am Tor stecken.');
        expect(manh(0)[0].className).toMatch(/border-nhan.*lb-da-quang/);
        expect(manh(1)[0].className).not.toContain('lb-da-quang');
    });

    it('lưu vào sổ tay: báo ra ngoài; lỗi thì trả lại như cũ', async () => {
        let hong = true;
        const goi = giaApi({ 'PUT /api/v1/the/9/so-tay': () => (hong ? { status: 500, json: { message: 'x' } } : { json: { data: { starred: true } } }) });
        const khiSao = vi.fn();
        renderWith(<CauToTu cau={CAU} to={[KET]} khiSao={khiSao} />);
        fireEvent.click(nut('bleibt … stecken'));
        const luu = () => within(the()!).getByRole('button', { name: /sổ tay/ });
        fireEvent.click(luu());
        expect(luu().getAttribute('aria-pressed')).toBe('true');
        await waitFor(() => expect(luu().getAttribute('aria-pressed')).toBe('false'));
        expect(khiSao).not.toHaveBeenCalled();
        hong = false;
        fireEvent.click(luu());
        await waitFor(() => expect(khiSao).toHaveBeenCalledWith(9, true));
        expect(goi.at(-1)?.body).toEqual({ starred: true });
    });

    it('khách không thấy nút lưu, vẫn có link; đoạn không có chỗ tô thì không có nút hay nhóm nào', async () => {
        const goi = giaApi({ 'GET /api/v1/toi': () => ({ json: { data: toiMau({ guest: true }) } }) });
        renderWith(<TaiKhoanProvider><CauToTu cau={CAU} to={[KET]} /><CauToTu cau="Nur Text." to={[]} /></TaiKhoanProvider>);
        await waitFor(() => expect(goi).toHaveLength(1));
        expect(screen.getAllByRole('group')).toHaveLength(1);
        fireEvent.click(nut('bleibt … stecken'));
        await waitFor(() => expect(within(the()!).queryByRole('button', { name: /sổ tay/ })).toBeNull());
        expect(within(the()!).getByRole('link')).toBeTruthy();
    });
});
