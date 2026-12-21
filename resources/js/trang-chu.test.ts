import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buocGo, chayTrangChu, vietSo, type TrangThaiGo } from './trang-chu';

// Giao diện L, đợt 15: script của trang chủ (resources/js/trang-chu.ts).

describe('vietSo', () => {
    it('tách nghìn theo tiếng, làm tròn', () => {
        expect(vietSo(16064, 'vi')).toBe('16.064');
        expect(vietSo(16064, 'en')).toBe('16,064');
        expect(vietSo(1234567.6, 'vi')).toBe('1.234.568');
        expect(vietSo(0, 'vi')).toBe('0');
        expect(vietSo(999, 'en')).toBe('999');
    });
});

describe('buocGo', () => {
    const dai = [3, 2];
    const chay = (t: TrangThaiGo, n: number) => {
        const ds = [];
        for (let k = 0; k < n; k++) {
            const s = buocGo(t, (i) => dai[i], dai.length);
            ds.push(s);
            t = s;
        }
        return ds;
    };

    it('xoá hết câu đầu, sang câu kế (đổi nghĩa), gõ đủ rồi dừng lâu, rồi xoá; quay vòng về câu đầu', () => {
        const ds = chay({ i: 0, n: 3, xoa: true }, 8);
        expect(ds.map((s) => [s.i, s.n, s.xoa])).toEqual([
            [0, 2, true],
            [0, 1, true],
            [1, 0, false],
            [1, 1, false],
            [1, 2, true],
            [1, 1, true],
            [0, 0, false],
            [0, 1, false],
        ]);
        expect(ds[2].doiCau).toBe(true);
        expect(ds[6].doiCau).toBe(true);
        expect(ds[4].cho).toBe(2600);
        expect(ds[0].cho).toBe(28);
        expect(ds[3].cho).toBe(62);
        expect(ds.filter((s) => s.doiCau)).toHaveLength(2);
    });

    it('câu một chữ: gõ một bước là đủ', () => {
        const s = buocGo({ i: 0, n: 0, xoa: false }, () => 1, 1);
        expect(s).toMatchObject({ i: 0, n: 1, xoa: true, cho: 2600 });
    });
});

function dungTrang() {
    document.body.className = 'lb-tc';
    document.body.innerHTML = `
        <header class="lb-tc-dau"><div data-cau='[["Guten Morgen!","Chào buổi sáng!"],["Hallo!","Xin chào!"]]'>
            <p><span data-dap>Guten Morgen!</span></p><p data-nghia>Chào buổi sáng!</p></div></header>
        <section><div data-hien style="--i:2"><span data-dem="16064">16.064</span></div></section>
        <label class="lb-tc-the"><input type="checkbox"></label>
        <ul class="lb-tc-dai"></ul><button data-cuon-dai="1"></button>
        <div class="lb-tc-bang"></div><section class="lb-tc-ket"></section>`;
}

type Goi = (ds: { isIntersecting: boolean; target: Element }[]) => void;

describe('chayTrangChu', () => {
    let goi: Goi | null = null;
    let giam = false;
    beforeEach(() => {
        vi.useFakeTimers();
        goi = null;
        giam = false;
        vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') ? giam : false, media: q }));
        vi.stubGlobal(
            'IntersectionObserver',
            class {
                constructor(cb: Goi) {
                    goi = cb;
                }
                observe() {}
                unobserve() {}
            },
        );
        vi.stubGlobal('requestAnimationFrame', (cb: (t: number) => void) => setTimeout(() => cb(Date.now()), 16));
        document.documentElement.lang = 'vi';
        dungTrang();
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
        document.documentElement.className = '';
        document.documentElement.removeAttribute('data-cuon');
    });

    it('thêm lớp js; chạy chữ đổi câu và nghĩa; cuộn quá 24px thì có data-cuon, về 0 thì mất', () => {
        chayTrangChu(document.body);
        expect(document.documentElement.classList.contains('js')).toBe(true);
        const dap = document.querySelector('[data-dap]')!;
        vi.advanceTimersByTime(2600 + 13 * 28 + 70);
        expect(document.querySelector('[data-nghia]')!.textContent).toBe('Xin chào!');
        vi.advanceTimersByTime(6 * 62);
        expect(dap.textContent).toBe('Hallo!');

        Object.defineProperty(window, 'scrollY', { value: 200, configurable: true });
        window.dispatchEvent(new Event('scroll'));
        vi.advanceTimersByTime(20);
        expect(document.documentElement.hasAttribute('data-cuon')).toBe(true);
        Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
        window.dispatchEvent(new Event('scroll'));
        vi.advanceTimersByTime(20);
        expect(document.documentElement.hasAttribute('data-cuon')).toBe(false);
    });

    it('phần tử vào màn hình: hiện ra, số đếm lên tới đúng số thật theo tiếng, gỡ data-hien sau khi hiện', () => {
        chayTrangChu(document.body);
        const el = document.querySelector<HTMLElement>('[data-hien]')!;
        const so = el.querySelector('[data-dem]')!;
        goi!([{ isIntersecting: false, target: el }]);
        expect(el.classList.contains('lb-tc-da-hien')).toBe(false);
        goi!([{ isIntersecting: true, target: el }]);
        expect(el.classList.contains('lb-tc-da-hien')).toBe(true);
        vi.advanceTimersByTime(300);
        expect(Number(so.textContent!.replace('.', ''))).toBeLessThan(16064);
        vi.advanceTimersByTime(1500);
        expect(so.textContent).toBe('16.064');
        expect(el.hasAttribute('data-hien')).toBe(false);
    });

    it('giảm chuyển động: không chạy chữ, không đếm (số giữ nguyên), không đặt biến trôi; data-cuon vẫn chạy', () => {
        giam = true;
        chayTrangChu(document.body);
        vi.advanceTimersByTime(8000);
        expect(document.querySelector('[data-dap]')!.textContent).toBe('Guten Morgen!');
        const el = document.querySelector<HTMLElement>('[data-hien]')!;
        goi!([{ isIntersecting: true, target: el }]);
        vi.advanceTimersByTime(50);
        expect(el.querySelector('[data-dem]')!.textContent).toBe('16.064');
        expect(el.hasAttribute('data-hien')).toBe(false);
        Object.defineProperty(window, 'scrollY', { value: 100, configurable: true });
        window.dispatchEvent(new Event('scroll'));
        vi.advanceTimersByTime(20);
        expect(document.documentElement.hasAttribute('data-cuon')).toBe(true);
        expect(document.querySelector<HTMLElement>('.lb-tc-dau')!.style.getPropertyValue('--cuon')).toBe('');
        Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    });

    it('data-cau hỏng hay chỉ một câu: không chạy chữ, không lỗi; không có IntersectionObserver thì hiện sẵn', () => {
        document.querySelector<HTMLElement>('[data-cau]')!.dataset.cau = '{hỏng';
        vi.stubGlobal('IntersectionObserver', undefined);
        // @ts-expect-error xoá hẳn để nhánh 'in window' thấy không có
        delete window.IntersectionObserver;
        expect(() => chayTrangChu(document.body)).not.toThrow();
        vi.advanceTimersByTime(8000);
        expect(document.querySelector('[data-dap]')!.textContent).toBe('Guten Morgen!');
        expect(document.querySelector('[data-hien]')).toBeNull();
    });

    it('một ô của dải vuốt ngang vào màn hình thì cả dải hiện (ô ngoài màn hình theo chiều ngang không bị kẹt mờ)', () => {
        const dai = document.querySelector('.lb-tc-dai')!;
        dai.innerHTML = '<li data-hien style="--i:0"></li><li data-hien style="--i:1"></li><li data-hien style="--i:2"></li>';
        chayTrangChu(document.body);
        const o = dai.querySelectorAll('li');
        goi!([{ isIntersecting: true, target: o[0] }]);
        expect([...o].every((x) => x.classList.contains('lb-tc-da-hien'))).toBe(true);
        vi.advanceTimersByTime(1300);
        expect(dai.querySelectorAll('[data-hien]')).toHaveLength(0);
        // Ô ngoài dải vẫn hiện riêng
        expect(document.querySelector('section [data-hien]')!.classList.contains('lb-tc-da-hien')).toBe(false);
    });

    it('nút Chương sau cuộn dải 80% bề ngang', () => {
        chayTrangChu(document.body);
        const dai = document.querySelector<HTMLElement>('.lb-tc-dai')!;
        Object.defineProperty(dai, 'clientWidth', { value: 500 });
        const cuon = vi.fn();
        dai.scrollBy = cuon as unknown as HTMLElement['scrollBy'];
        document.querySelector<HTMLButtonElement>('[data-cuon-dai]')!.click();
        expect(cuon).toHaveBeenCalledWith({ left: 400, behavior: 'smooth' });
    });
});
