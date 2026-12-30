import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MucXem } from '../../lib/cayChuDe';
import { MAN_RONG } from '../../lib/khopMan';
import { KeChuong } from './KeChuong';
import { XemChuong } from './XemChuong';

// Xem theo chương trên máy tính (làm lại 26/12, người dùng: "trang chủ đề ở giao diện pc xấu quá"): khung xem rộng và kệ ảnh ở dưới.
// Điện thoại giữ như đợt 27g. Trang Chủ đề, Nghe, Ngữ pháp có test riêng của chúng; ở đây chỉ kiểm phần dùng chung.
const muc = (i: number, doi: Partial<MucXem> = {}): MucXem => ({ ma: `k0${i}`, nhan: String(i), ten: `Kapitel ${i}`, duc: true, phu: null, bia: null, daHoc: 0, tong: 10, khoa: false, ...doi });
const BIA = { ten: 'k03', focus: [50, 50] as [number, number], mau: '#aca4a4' };
const DS = [muc(1, { daHoc: 10 }), muc(2, { daHoc: 4 }), muc(3, { bia: BIA }), muc(4, { khoa: true })];

/** rong: màn từ 56rem (máy tính). jsdom không có matchMedia, tức là điện thoại. */
function ve(rong: boolean, ds: MucXem[] = DS, viTri = 1) {
    if (rong) vi.stubGlobal('matchMedia', (cau: string) => ({ matches: cau === MAN_RONG, addEventListener: () => {}, removeEventListener: () => {} }));
    return render(
        <MemoryRouter>
            <XemChuong
                ds={ds}
                viTri={viTri}
                laChuong
                thamSo={(ma) => ({ muc: ma })}
                dem={(m) => ({ chu: `${m.daHoc}/${m.tong} từ`, doc: `đã học ${m.daHoc}/${m.tong} từ` })}
                cuoi={(k) => <button type="button">{`Tải chương ${k + 1}`}</button>}
            >
                {(k) => <p>{`Các phần của chương ${k + 1}`}</p>}
            </XemChuong>
        </MemoryRouter>,
    );
}
const ke = () => screen.getByRole('complementary', { name: 'Tất cả chương' });
const tenChuong = () => screen.getByRole('heading', { level: 2 });
const thanhDoan = () => screen.getByRole('img', { name: /^Chương \d+\/\d+$/ });

afterEach(() => {
    vi.unstubAllGlobals();
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
});

describe('Xem theo chương: máy tính', () => {
    it('hai nút sang chương nằm hai đầu thanh đoạn dưới ảnh, nút tải nằm cạnh tên chương; không còn hàng nút dưới cùng của điện thoại', () => {
        ve(true);
        const hang = thanhDoan().parentElement!;
        expect([...hang.children].map((x) => x.getAttribute('aria-label'))).toEqual(['Chương trước', 'Chương 2/4', 'Chương sau']);
        const dau = tenChuong().parentElement!;
        expect(within(dau).getByRole('button', { name: 'Tải chương 2' })).toBeTruthy();
        expect(dau.textContent).toBe('Kapitel 24/10 từđã học 4/10 từTải chương 2');
        // Nút mở phiếu "Tất cả chương" chỉ của điện thoại: máy tính đã có kệ
        expect(screen.queryByRole('button', { name: 'Tất cả chương' })).toBeNull();
        expect(screen.getAllByRole('button', { name: 'Chương sau' })).toHaveLength(1);
    });

    it('nút sang chương: đổi chương tại chỗ, đầu và cuối thì khoá; không cuộn trang, không dời tiêu điểm', () => {
        const cuon = vi.fn();
        Element.prototype.scrollIntoView = cuon;
        ve(true, DS, 0);
        expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Chương trước' }).disabled).toBe(true);
        fireEvent.click(screen.getByRole('button', { name: 'Chương sau' }));
        expect(tenChuong().textContent).toBe('Kapitel 2');
        expect(screen.getByText('Các phần của chương 2')).toBeTruthy();
        expect(cuon).not.toHaveBeenCalled();
        expect(document.activeElement).not.toBe(tenChuong());
        fireEvent.click(screen.getByRole('button', { name: 'Chương sau' }));
        fireEvent.click(screen.getByRole('button', { name: 'Chương sau' }));
        expect(tenChuong().textContent).toBe('Kapitel 4');
        expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Chương sau' }).disabled).toBe(true);
    });

    it('kệ: bấm một ô thì chương đó lên khung xem, khung xem cuộn về tầm nhìn, tiêu điểm vào tên chương, trình đọc nghe tên chương', () => {
        const cuon = vi.fn();
        Element.prototype.scrollIntoView = cuon;
        ve(true);
        const o = () => within(ke()).getAllByRole('button');
        expect(o().map((x) => x.getAttribute('aria-current'))).toEqual([null, 'true', null, null]);
        act(() => fireEvent.click(o()[2]));
        expect(tenChuong().textContent).toBe('Kapitel 3');
        expect(o().map((x) => x.getAttribute('aria-current'))).toEqual([null, null, 'true', null]);
        expect(cuon).toHaveBeenCalledTimes(1);
        expect((cuon.mock.contexts[0] as Element).tagName).toBe('SECTION');
        expect(document.activeElement).toBe(tenChuong());
        expect(document.querySelector('[aria-live="polite"]')?.textContent).toBe('Kapitel 3');
        // Bấm ô của chương đang xem (người học đang ở dưới kệ): vẫn đưa khung xem về tầm nhìn, tiêu điểm về tên chương
        o()[2].focus();
        act(() => fireEvent.click(o()[2]));
        expect(cuon).toHaveBeenCalledTimes(2);
        expect(tenChuong().textContent).toBe('Kapitel 3');
        expect(document.activeElement).toBe(tenChuong());
    });

    it('một chương duy nhất: không có kệ, không có nút sang chương, không có thanh đoạn', () => {
        ve(true, [muc(1)], 0);
        expect(screen.queryByRole('complementary')).toBeNull();
        expect(screen.queryByRole('button', { name: /Chương (trước|sau)/ })).toBeNull();
        expect(screen.queryByRole('img')).toBeNull();
        expect(screen.getByRole('button', { name: 'Tải chương 1' })).toBeTruthy();
    });
});

describe('Xem theo chương: điện thoại (như đợt 27g)', () => {
    it('hàng dưới cùng có nút Tất cả chương, hai nút sang chương và nút tải; thanh đoạn đứng một mình', () => {
        ve(false);
        expect([...thanhDoan().parentElement!.children]).toHaveLength(1);
        const hang = screen.getByRole('button', { name: 'Tất cả chương' }).parentElement!;
        expect([...hang.querySelectorAll('button')].map((x) => x.getAttribute('aria-label') ?? x.textContent)).toEqual(['Tất cả chương', 'Chương trước', 'Chương sau', 'Tải chương 2']);
        expect(within(tenChuong().parentElement!).queryByRole('button')).toBeNull();
    });
});

describe('Kệ chương', () => {
    const veKe = (k = 1) => render(<KeChuong ds={DS} k={k} onChon={() => {}} doc={(m) => `đã học ${m.daHoc}/${m.tong} từ`} />);

    it('mỗi chương một ô: số, tên, câu cho trình đọc; chữ Đức có lang', () => {
        veKe();
        const o = screen.getAllByRole('button');
        expect(o.map((x) => x.textContent)).toEqual(['1Kapitel 1, đã học 10/10 từ', '2Kapitel 2, đã học 4/10 từ', '3Kapitel 3, đã học 0/10 từ', '4Kapitel 4, đã học 0/10 từ']);
        expect(o[0].querySelector('[lang="de"]')?.textContent).toBe('Kapitel 1');
        // Chương có ảnh: số nằm trong ô nhỏ trên ảnh; chưa có ảnh: nền sọc mang số
        expect(o[2].querySelector('[data-bia="anh"] img')?.getAttribute('src')).toBe('/anh/bia/k03-600.jpg');
        expect(o[0].querySelector('[data-bia="soc"]')?.textContent).toBe('1');
    });

    it('tiến độ: học hết có dấu tích, học dở có thanh đúng tỉ lệ, chưa học không có thanh rỗng, bị khoá có ổ khoá', () => {
        veKe();
        const [xong, do_, chua, khoa] = screen.getAllByRole('button');
        const thanh = (x: HTMLElement) => x.querySelector<HTMLElement>('.bg-nhan-strong');
        expect(xong.querySelector('.lucide-check')).toBeTruthy();
        expect(thanh(xong)).toBeNull();
        expect(thanh(do_)?.style.width).toBe('40%');
        expect(do_.querySelector('.lucide-check')).toBeNull();
        expect(thanh(chua)).toBeNull();
        expect(chua.querySelector('svg')).toBeNull();
        expect(khoa.querySelector('.lucide-lock')).toBeTruthy();
        expect(thanh(khoa)).toBeNull();
    });

    it('chương đang xem: aria-current, số và tên màu nhấn; bấm ô nào gọi onChon với thứ tự ô đó', () => {
        const chon = vi.fn();
        render(<KeChuong ds={DS} k={2} onChon={chon} doc={() => ''} />);
        const o = screen.getAllByRole('button');
        expect(o.map((x) => x.getAttribute('aria-current'))).toEqual([null, null, 'true', null]);
        expect(o.map((x) => x.querySelector('.text-pen')?.textContent ?? null).map((x) => x?.startsWith('3') ?? false)).toEqual([false, false, true, false]);
        fireEvent.click(o[3]);
        expect(chon).toHaveBeenCalledWith(3);
    });
});
