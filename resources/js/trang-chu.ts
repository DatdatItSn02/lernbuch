// Trang chủ (giao diện L, đợt 15: docs/viec-giao-dien-l-dot-15.md mục 3.7 và 5). Nạp riêng ở trang-chu-l.blade.php.
// Không có script thì trang vẫn đủ: chữ đứng ở câu đầu, nội dung hiện sẵn, menu đứng yên, thẻ vẫn lật, bậc thang và
// kỹ năng vẫn chọn được (CSS).
import '../css/trang-chu.css';

/** Viết số theo tiếng: 16.064 (vi), 16,064 (en). */
export function vietSo(n: number, tieng: string): string {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, tieng === 'vi' ? '.' : ',');
}

export type TrangThaiGo = { i: number; n: number; xoa: boolean };

/**
 * Một bước của dòng chạy chữ: đang xoá thì bớt một chữ, xoá hết thì sang câu kế và bắt đầu gõ; đang gõ thì thêm một chữ,
 * gõ đủ thì dừng (cho: thời gian chờ trước bước kế, ms) rồi chuyển sang xoá.
 */
export function buocGo(t: TrangThaiGo, doDai: (i: number) => number, soCau: number): TrangThaiGo & { cho: number; doiCau: boolean } {
    if (t.xoa) {
        const n = t.n - 1;
        if (n <= 0) return { i: (t.i + 1) % soCau, n: 0, xoa: false, cho: 62, doiCau: true };
        return { i: t.i, n, xoa: true, cho: 28, doiCau: false };
    }
    const n = t.n + 1;
    if (n >= doDai(t.i)) return { i: t.i, n: doDai(t.i), xoa: true, cho: 2600, doiCau: false };
    return { i: t.i, n, xoa: false, cho: 62, doiCau: false };
}

function chayChu(goc: HTMLElement, giam: boolean) {
    const tra = goc.querySelector<HTMLElement>('[data-cau]');
    const dap = goc.querySelector<HTMLElement>('[data-dap]');
    const nghia = goc.querySelector<HTMLElement>('[data-nghia]');
    if (!tra || !dap || !nghia || giam) return;
    let cau: [string, string][];
    try {
        cau = JSON.parse(tra.dataset.cau ?? '[]') as [string, string][];
    } catch {
        return;
    }
    if (cau.length < 2) return;
    const chu = cau.map(([de]) => Array.from(de));
    let t: TrangThaiGo = { i: 0, n: chu[0].length, xoa: true };
    const buoc = () => {
        const sau = buocGo(t, (i) => chu[i].length, cau.length);
        t = sau;
        if (sau.doiCau) nghia.textContent = cau[sau.i][1];
        dap.textContent = chu[sau.i].slice(0, sau.n).join('');
        setTimeout(buoc, sau.cho);
    };
    setTimeout(buoc, 2600);
}

function cuonTrang(goc: HTMLElement, giam: boolean) {
    const html = document.documentElement;
    const dau = goc.querySelector<HTMLElement>('.lb-tc-dau');
    const bang = goc.querySelector<HTMLElement>('.lb-tc-bang');
    const ket = goc.querySelector<HTMLElement>('.lb-tc-ket');
    let cho = false;
    const cuon = () => {
        cho = false;
        const y = window.scrollY;
        const cao = window.innerHeight;
        html.toggleAttribute('data-cuon', y > 24);
        if (giam) return;
        if (dau && y < dau.offsetHeight + 200) dau.style.setProperty('--cuon', String(Math.round(y)));
        if (bang) {
            const b = bang.getBoundingClientRect();
            if (b.top < cao && b.bottom > 0) bang.style.setProperty('--d', ((cao - b.top) * 0.32).toFixed(1));
        }
        if (ket) {
            const k = ket.getBoundingClientRect();
            if (k.top < cao && k.bottom > 0) ket.style.setProperty('--vao', Math.min(1, (cao - k.top) / (cao * 0.9)).toFixed(3));
        }
    };
    window.addEventListener(
        'scroll',
        () => {
            if (!cho) {
                cho = true;
                requestAnimationFrame(cuon);
            }
        },
        { passive: true },
    );
    cuon();
}

function hienDan(goc: HTMLElement, giam: boolean) {
    const tieng = document.documentElement.lang.startsWith('vi') ? 'vi' : 'en';
    const dem = (el: HTMLElement) => {
        const den = Number(el.dataset.dem);
        let t0 = -1;
        const ve = (t: number) => {
            if (t0 < 0) t0 = t;
            const p = Math.min(1, (t - t0) / 1100);
            el.textContent = vietSo(den * (1 - (1 - p) ** 3), tieng);
            if (p < 1) requestAnimationFrame(ve);
        };
        requestAnimationFrame(ve);
    };
    const cac = goc.querySelectorAll<HTMLElement>('[data-hien]');
    if (!('IntersectionObserver' in window)) {
        cac.forEach((el) => el.removeAttribute('data-hien'));
        return;
    }
    const xem = new IntersectionObserver(
        (ds) =>
            ds.forEach((d) => {
                if (!d.isIntersecting) return;
                // Thẻ từ nằm trong dải vuốt ngang: hiện cả dải một lượt, kể cả ô còn nằm ngoài màn hình theo chiều ngang
                const dai = (d.target as HTMLElement).closest('.lb-tc-day-the');
                const cung = dai ? [...dai.querySelectorAll<HTMLElement>('[data-hien]')] : [d.target as HTMLElement];
                cung.forEach((el) => {
                    xem.unobserve(el);
                    el.classList.add('lb-tc-da-hien');
                    const i = Number(el.style.getPropertyValue('--i')) || 0;
                    if (!giam) el.querySelectorAll<HTMLElement>('[data-dem]').forEach((x) => setTimeout(() => dem(x), i * 80));
                    setTimeout(() => el.removeAttribute('data-hien'), giam ? 0 : 1000 + i * 80);
                });
            }),
        { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    cac.forEach((el) => xem.observe(el));
}

function ngheThe(goc: HTMLElement, giam: boolean) {
    if (giam || !window.matchMedia('(hover: hover)').matches) return;
    goc.querySelectorAll<HTMLElement>('.lb-tc-the').forEach((t) => {
        t.addEventListener('pointermove', (e) => {
            const r = t.getBoundingClientRect();
            t.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 12).toFixed(1)}deg`);
            t.style.setProperty('--rx', `${(((e.clientY - r.top) / r.height - 0.5) * -10).toFixed(1)}deg`);
        });
        t.addEventListener('pointerleave', () => {
            t.style.removeProperty('--rx');
            t.style.removeProperty('--ry');
        });
    });
}

/** Chọn một ô rồi báo change như khi người dùng tự bấm. */
function chon(o: HTMLInputElement | null | undefined) {
    if (!o || o.checked) return;
    o.checked = true;
    o.dispatchEvent(new Event('change', { bubbles: true }));
}

/**
 * Bậc thang của lộ trình: rê chuột tới bậc nào thì chọn bậc đó; trên màn chạm thì kéo ngang ngón tay qua các bậc. Bậc được chọn chỉ
 * nở về phía còn trống nên con trỏ luôn còn nằm trong nó, không nhảy qua nhảy lại. Bấm và phím mũi tên là của ô chọn, không cần script.
 */
function leoBac(goc: HTMLElement) {
    const bac = goc.querySelector<HTMLElement>('.lb-tc-bac');
    if (!bac) return;
    const chonBac = (el: Element | null) => {
        if (el && bac.contains(el)) chon(el.closest('.lb-bac-mot')?.querySelector<HTMLInputElement>('input'));
    };
    bac.addEventListener('pointerover', (e) => {
        if (e.pointerType === 'mouse') chonBac(e.target as Element);
    });
    bac.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') chonBac(document.elementFromPoint(e.clientX, e.clientY));
    });
}

/** Từ nào đang được đọc ở mốc này (ms); -1 khi chưa tới từ đầu. */
export function tuDangDoc(luc: number[], ms: number): number {
    let i = -1;
    while (i + 1 < luc.length && luc[i + 1] <= ms) i++;
    return i;
}

/**
 * Các nút nghe: mỗi lúc một file, bấm lại thì đọc lại từ đầu. Nút có data-theo-chu thì từng từ của câu hiện theo giọng đọc (mốc
 * data-luc của từ); đọc xong hay file hỏng thì cả câu hiện ra, không bao giờ để chữ nằm mãi dưới vệt che.
 */
function nutNghe(goc: HTMLElement) {
    const nut = goc.querySelectorAll<HTMLButtonElement>('[data-nghe]');
    if (nut.length === 0 || typeof Audio === 'undefined') return;
    const tu = [...goc.querySelectorAll<HTMLElement>('.lb-tc-t[data-luc]')];
    const luc = tu.map((t) => Number(t.dataset.luc));
    const may = new Audio();
    let dang: HTMLButtonElement | null = null;
    let khung = 0;
    const thoi = () => {
        cancelAnimationFrame(khung);
        if (dang?.hasAttribute('data-theo-chu')) {
            tu.forEach((t) => {
                t.setAttribute('data-hien-chu', '');
                t.removeAttribute('data-dang-doc');
            });
        }
        dang?.removeAttribute('data-dang');
        dang = null;
    };
    const theo = () => {
        const i = tuDangDoc(luc, may.currentTime * 1000);
        tu.forEach((t, k) => {
            if (k <= i) t.setAttribute('data-hien-chu', '');
            t.toggleAttribute('data-dang-doc', k === i);
        });
        khung = requestAnimationFrame(theo);
    };
    may.addEventListener('ended', thoi);
    may.addEventListener('error', thoi);
    nut.forEach((n) =>
        n.addEventListener('click', () => {
            thoi();
            dang = n;
            n.setAttribute('data-dang', '');
            may.src = n.dataset.nghe ?? '';
            if (n.hasAttribute('data-theo-chu')) {
                tu.forEach((t) => t.removeAttribute('data-hien-chu'));
                khung = requestAnimationFrame(theo);
            }
            may.play().catch(() => {
                // Bấm nút khác giữa chừng cũng vào đây: chỉ thôi khi nút này vẫn là nút đang đọc
                if (dang === n) thoi();
            });
        }),
    );
    // Đổi sang chặng khác hay kỹ năng khác thì thôi đọc
    goc.addEventListener('change', (e) => {
        const ten = (e.target as HTMLInputElement).name;
        if ((ten === 'chang' || ten === 'ky') && dang) {
            may.pause();
            thoi();
        }
    });
}

/** Đưa "heute" lên đầu câu: các từ trượt tới chỗ mới thay vì nhảy (đo chỗ cũ, chỗ mới rồi cho trượt). Không có script thì đổi ngay. */
function daoCau(goc: HTMLElement, giam: boolean) {
    const o = goc.querySelector<HTMLInputElement>('[data-dao]');
    if (!o || giam) return;
    const tu = [...goc.querySelectorAll<HTMLElement>('.lb-tc-t')];
    o.addEventListener('change', () => {
        o.checked = !o.checked;
        const cu = tu.map((t) => t.getBoundingClientRect());
        o.checked = !o.checked;
        tu.forEach((t, i) => {
            const moi = t.getBoundingClientRect();
            if (moi.width === 0 || typeof t.animate !== 'function') return;
            const chay = { duration: 620, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' };
            if (cu[i].width === 0) t.animate([{ opacity: 0, translate: '0 -0.6em' }, { opacity: 1, translate: '0 0' }], chay);
            else t.animate([{ translate: `${cu[i].left - moi.left}px ${cu[i].top - moi.top}px` }, { translate: '0 0' }], chay);
        });
    });
}

export function chayTrangChu(goc: HTMLElement) {
    document.documentElement.classList.add('js');
    const giam = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    chayChu(goc, giam);
    cuonTrang(goc, giam);
    hienDan(goc, giam);
    ngheThe(goc, giam);
    leoBac(goc);
    nutNghe(goc);
    daoCau(goc, giam);
}

const goc = typeof document !== 'undefined' ? document.querySelector<HTMLElement>('.lb-tc') : null;
if (goc) chayTrangChu(goc);
