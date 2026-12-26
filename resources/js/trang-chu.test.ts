import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buocGo, chayTrangChu, tuDangDoc, vietSo, type TrangThaiGo } from './trang-chu';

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

/** Khung của trang, dựng mới cho mỗi test để không dính bộ nghe của test trước. */
let trang: HTMLElement;

function dungTrang() {
    trang = document.createElement('div');
    trang.className = 'lb-tc';
    document.body.replaceChildren(trang);
    trang.innerHTML = `
        <header class="lb-tc-dau"><div data-cau='[["Guten Morgen!","Chào buổi sáng!"],["Hallo!","Xin chào!"]]'>
            <p><span data-dap>Guten Morgen!</span></p><p data-nghia>Chào buổi sáng!</p></div></header>
        <section><div data-hien style="--i:2"><span data-dem="16064">16.064</span></div></section>
        <label class="lb-tc-the"><input type="checkbox"></label>
        <ul class="lb-tc-day-the"></ul>
        <fieldset class="lb-bac lb-tc-bac">${[1, 2, 3].map((n) => `<label class="lb-bac-mot"><input type="radio" name="chang" value="${n}"${n === 1 ? ' checked' : ''}><span class="lb-bac-anh">${n}</span></label>`).join('')}</fieldset>
        <div class="lb-tc-san">
            <input type="radio" name="ky" value="nghe" checked><input type="radio" name="ky" value="doc">
            <p class="lb-tc-loi"><span class="lb-tc-t" data-luc="100">Ich</span><span class="lb-tc-t" data-luc="400">nehme</span><span class="lb-tc-t" data-luc="900">Kaffee.</span></p>
            <button data-nghe="/am-thanh/a.mp3" data-theo-chu>Nghe</button><button data-nghe="/am-thanh/b.mp3">Nghe chặng</button>
            <input type="checkbox" data-dao>
        </div>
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
        chayTrangChu(trang);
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
        chayTrangChu(trang);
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
        chayTrangChu(trang);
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
        expect(() => chayTrangChu(trang)).not.toThrow();
        vi.advanceTimersByTime(8000);
        expect(document.querySelector('[data-dap]')!.textContent).toBe('Guten Morgen!');
        expect(document.querySelector('[data-hien]')).toBeNull();
    });

    it('một ô của dải vuốt ngang vào màn hình thì cả dải hiện (ô ngoài màn hình theo chiều ngang không bị kẹt mờ)', () => {
        const dai = document.querySelector('.lb-tc-day-the')!;
        dai.innerHTML = '<li data-hien style="--i:0"></li><li data-hien style="--i:1"></li><li data-hien style="--i:2"></li>';
        chayTrangChu(trang);
        const o = dai.querySelectorAll('li');
        goi!([{ isIntersecting: true, target: o[0] }]);
        expect([...o].every((x) => x.classList.contains('lb-tc-da-hien'))).toBe(true);
        vi.advanceTimersByTime(1300);
        expect(dai.querySelectorAll('[data-hien]')).toHaveLength(0);
        // Ô ngoài dải vẫn hiện riêng
        expect(document.querySelector('section [data-hien]')!.classList.contains('lb-tc-da-hien')).toBe(false);
    });

    /** Sự kiện con trỏ: jsdom không có PointerEvent. */
    const conTro = (ten: string, loai: 'mouse' | 'touch', them: MouseEventInit = {}) =>
        Object.assign(new MouseEvent(ten, { bubbles: true, ...them }), { pointerType: loai });
    const dangChon = () => document.querySelector<HTMLInputElement>('input[name="chang"]:checked')!.value;

    it('bậc thang: rê chuột tới bậc nào thì chọn bậc đó và báo change một lần; ra ngoài thì giữ bậc đang chọn', () => {
        chayTrangChu(trang);
        const doi = vi.fn();
        trang.addEventListener('change', doi);
        const bac = document.querySelectorAll('.lb-bac-anh');
        bac[2].dispatchEvent(conTro('pointerover', 'mouse'));
        expect(dangChon()).toBe('3');
        bac[2].dispatchEvent(conTro('pointerover', 'mouse'));
        expect(doi).toHaveBeenCalledTimes(1);
        // Vào khoảng trống của khung hay ra khỏi bậc thang: không đổi
        document.querySelector('.lb-tc-bac')!.dispatchEvent(conTro('pointerover', 'mouse'));
        document.body.dispatchEvent(conTro('pointerover', 'mouse'));
        expect(dangChon()).toBe('3');
    });

    it('bậc thang trên màn chạm: kéo ngón tay qua bậc nào thì chọn bậc đó; kéo ra ngoài thì giữ; chạm vào không tự chọn thay ô', () => {
        chayTrangChu(trang);
        const khung = document.querySelector('.lb-tc-bac')!;
        const bac = document.querySelectorAll('.lb-bac-anh');
        const duoi = vi.fn<(x: number, y: number) => Element | null>();
        document.elementFromPoint = duoi;
        bac[1].dispatchEvent(conTro('pointerover', 'touch'));
        expect(dangChon()).toBe('1');
        duoi.mockReturnValue(bac[1]);
        khung.dispatchEvent(conTro('pointermove', 'touch', { clientX: 120, clientY: 40 }));
        expect(duoi).toHaveBeenCalledWith(120, 40);
        expect(dangChon()).toBe('2');
        for (const ngoai of [null, document.body, document.querySelector('.lb-tc-ket')!]) {
            duoi.mockReturnValue(ngoai);
            khung.dispatchEvent(conTro('pointermove', 'touch'));
        }
        expect(dangChon()).toBe('2');
        // Chuột thì chỉ theo pointerover
        duoi.mockReturnValue(bac[2]);
        khung.dispatchEvent(conTro('pointermove', 'mouse'));
        expect(dangChon()).toBe('2');
    });

    describe('nút nghe', () => {
        let may: HTMLAudioElement & { giay: number };
        const nut = () => document.querySelectorAll<HTMLButtonElement>('[data-nghe]');
        const hien = () => [...document.querySelectorAll('.lb-tc-t')].map((t) => t.hasAttribute('data-hien-chu'));
        const doc = () => [...document.querySelectorAll('.lb-tc-t')].map((t) => t.hasAttribute('data-dang-doc'));
        const phat = vi.fn(() => Promise.resolve());
        const dung = vi.fn();
        beforeEach(() => {
            phat.mockReset().mockImplementation(() => Promise.resolve());
            dung.mockReset();
            vi.stubGlobal('cancelAnimationFrame', (k: number) => clearTimeout(k));
            vi.stubGlobal('Audio', function () {
                may = Object.assign(document.createElement('audio'), { giay: 0 });
                Object.defineProperty(may, 'currentTime', { get: () => may.giay });
                may.play = phat;
                may.pause = dung;
                return may;
            });
            chayTrangChu(trang);
        });

        it('từng từ hiện theo mốc của giọng đọc; đọc xong thì cả câu hiện, nút thôi báo đang đọc', () => {
            expect(hien()).toEqual([false, false, false]);
            nut()[0].click();
            expect(may.src).toContain('/am-thanh/a.mp3');
            expect(phat).toHaveBeenCalledTimes(1);
            expect(nut()[0].hasAttribute('data-dang')).toBe(true);
            may.giay = 0.45;
            vi.advanceTimersByTime(20);
            expect(hien()).toEqual([true, true, false]);
            expect(doc()).toEqual([false, true, false]);
            may.dispatchEvent(new Event('ended'));
            vi.advanceTimersByTime(50);
            expect(hien()).toEqual([true, true, true]);
            expect(doc()).toEqual([false, false, false]);
            expect(nut()[0].hasAttribute('data-dang')).toBe(false);
            // Bấm lại: che lại rồi đọc từ đầu
            may.giay = 0;
            nut()[0].click();
            vi.advanceTimersByTime(20);
            expect(hien()).toEqual([false, false, false]);
        });

        it('lỗi: file hỏng hay trình duyệt không cho phát thì cả câu hiện ra, nút dùng lại được', async () => {
            nut()[0].click();
            may.dispatchEvent(new Event('error'));
            expect(hien()).toEqual([true, true, true]);
            expect(nut()[0].hasAttribute('data-dang')).toBe(false);

            phat.mockImplementationOnce(() => Promise.reject(new Error('NotAllowedError')));
            nut()[0].click();
            await Promise.resolve();
            await Promise.resolve();
            expect(hien()).toEqual([true, true, true]);
            expect(nut()[0].hasAttribute('data-dang')).toBe(false);
        });

        it('nút không theo chữ thì không đụng tới câu; bấm nút khác hay đổi kỹ năng, đổi chặng thì thôi đọc', async () => {
            nut()[1].click();
            expect(may.src).toContain('/am-thanh/b.mp3');
            expect(hien()).toEqual([false, false, false]);

            // Bấm nút khác giữa chừng: lượt phát cũ bị từ chối không được tắt nút mới
            let tuChoi!: (e: Error) => void;
            phat.mockImplementationOnce(() => new Promise((_, r) => (tuChoi = r)));
            nut()[1].click();
            nut()[0].click();
            tuChoi(new Error('AbortError'));
            await Promise.resolve();
            await Promise.resolve();
            expect([...nut()].map((n) => n.hasAttribute('data-dang'))).toEqual([true, false]);

            document.querySelector<HTMLInputElement>('input[name="ky"][value="doc"]')!.click();
            expect(dung).toHaveBeenCalledTimes(1);
            expect(nut()[0].hasAttribute('data-dang')).toBe(false);
            // Không có gì đang đọc thì đổi chặng không gọi dừng nữa
            document.querySelector<HTMLInputElement>('input[name="chang"][value="2"]')!.click();
            expect(dung).toHaveBeenCalledTimes(1);
        });
    });

    it('đảo câu: các từ trượt từ chỗ cũ tới chỗ mới, ô giữ đúng giá trị vừa chọn; giảm chuyển động thì đổi ngay', () => {
        const tu = [...document.querySelectorAll<HTMLElement>('.lb-tc-t')];
        const o = document.querySelector<HTMLInputElement>('[data-dao]')!;
        const truot = vi.fn();
        tu.forEach((t, i) => {
            t.getBoundingClientRect = () => ({ left: o.checked ? 200 - i * 50 : i * 50, top: 0, width: i === 2 && !o.checked ? 0 : 40 }) as DOMRect;
            t.animate = truot as unknown as HTMLElement['animate'];
        });
        chayTrangChu(trang);
        o.click();
        expect(o.checked).toBe(true);
        expect(truot).toHaveBeenCalledTimes(3);
        expect(truot.mock.calls[0][0]).toEqual([{ translate: '-200px 0px' }, { translate: '0 0' }]);
        // Từ mới có mặt (trước đó không chiếm chỗ) thì hiện dần chứ không trượt
        expect(truot.mock.calls[2][0][0]).toMatchObject({ opacity: 0 });

        dungTrang();
        giam = true;
        const o2 = document.querySelector<HTMLInputElement>('[data-dao]')!;
        const dungYen = vi.fn();
        document.querySelectorAll<HTMLElement>('.lb-tc-t').forEach((t) => (t.animate = dungYen as unknown as HTMLElement['animate']));
        chayTrangChu(trang);
        o2.click();
        expect(o2.checked).toBe(true);
        expect(dungYen).not.toHaveBeenCalled();
    });
});

describe('tuDangDoc', () => {
    it('từ có mốc gần nhất đã qua; trước từ đầu là -1, sau từ cuối là từ cuối; không có mốc nào là -1', () => {
        const luc = [120, 400, 900];
        expect([0, 119, 120, 399, 400, 899, 900, 5000].map((ms) => tuDangDoc(luc, ms))).toEqual([-1, -1, 0, 0, 1, 1, 2, 2]);
        expect(tuDangDoc([], 100)).toBe(-1);
    });
});
