import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page, type TestInfo } from '@playwright/test';
import { chupDu } from './phien';

// Đề thi thử đợt 26 (docs/viec-de-thi-dot-26.md): các bước dùng chung của test chế độ thi. Phần Nghe đọc bằng giọng của máy nên
// test nào vào đề có phần Nghe cũng gọi giaGiongDoc(page) (tests/e2e/phien.ts) trước khi mở trang: Chromium của CI không có giọng
// tiếng Đức, không có thì trang bìa chỉ cho làm đề bỏ phần Nghe.

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Lỗi trang, lỗi console và vi phạm CSP trong lúc test chạy; cuối test so với mảng rỗng. */
export function ghiLoi(page: Page): string[] {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(String(e)));
    page.on('console', (m) => {
        if (m.type() === 'error' || /Content Security Policy|Refused to/i.test(m.text())) loi.push(m.text());
    });
    return loi;
}

/**
 * Chờ trang đứng yên. "Xem lại bài làm" cuộn mượt tới phần xem lại: soát giữa lúc cuộn thì nút "Làm lại" đang trôi dưới thanh trên,
 * chỉ còn hở vài điểm ảnh, và axe báo target-size (26/12: hỏng hai lần liền trên CI, chạy lại thì đạt).
 */
export async function choThoiCuon(page: Page) {
    await expect
        .poll(async () => {
            const y = await page.evaluate(() => window.scrollY);
            await page.waitForTimeout(200);
            return (await page.evaluate(() => window.scrollY)) - y;
        })
        .toBe(0);
}

/**
 * Một màn của chế độ thi: WCAG 2.2 AA ở hai nền; không tràn ngang và không nút nào của phòng thi bị cắt ở mép, ở cỡ đang dùng và ở
 * 320px. Gọi lúc màn đứng yên (bài nghe không đang phát, không đang ghi âm).
 */
export async function kiemMan(page: Page, info: TestInfo, ten: string) {
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    await choThoiCuon(page);
    const co = page.viewportSize();
    for (const theme of ['light', 'dark'] as const) {
        await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(
            violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`),
            `${ten} (${theme})`,
        ).toEqual([]);
    }
    await page.evaluate(() => (document.documentElement.dataset.theme = 'light'));
    await chupDu(page, info, `thi-${ten}`);
    for (const rong of [co?.width ?? 1280, 320]) {
        await page.setViewportSize({ width: rong, height: co?.height ?? 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `tràn ngang ở ${ten}, ${rong}px`).toBeLessThanOrEqual(0);
        const cat = await page.evaluate(() =>
            [...document.querySelectorAll('[data-phong-thi] button, [data-phong-thi] [role=timer]')]
                .filter((e) => {
                    const r = e.getBoundingClientRect();
                    return r.width > 0 && (r.right > window.innerWidth + 0.5 || r.left < -0.5);
                })
                .map((e) => (e.textContent ?? '').trim().slice(0, 30)),
        );
        expect(cat, `nút bị cắt ở ${ten}, ${rong}px`).toEqual([]);
    }
    if (co) await page.setViewportSize(co);
}

/** Trang bìa: chờ nút chính bấm được (nội dung mọi phần đã tải xong), bấm, vào phòng thi. */
export async function vaoPhongThi(page: Page, nut: RegExp = /^Bắt đầu thi/) {
    const b = page.getByRole('button', { name: nut });
    await expect(b).toBeEnabled({ timeout: 20_000 });
    await b.click();
    await expect(page).toHaveURL(/\/de-luyen\/\d+\/thi$/);
}

/** Tấm đầu một phần thi: tên in tiếng Đức, chưa có đồng hồ; bấm bắt đầu thì đồng hồ chạy. tenDuc: Hören …; ten: Nghe … */
export async function batDauPhanThi(page: Page, tenDuc: string, ten: string) {
    await expect(page.getByRole('heading', { level: 1, name: tenDuc, exact: true })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('timer')).toHaveCount(0);
    await page.getByRole('button', { name: new RegExp(`^Bắt đầu phần ${ten}`) }).click();
    await expect(page.getByRole('timer')).toBeVisible();
}

const thoat = (chu: string) => chu.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Một lựa chọn của câu số so trên tờ đề: nhóm tên "Aufgabe <số>", tên lựa chọn là chữ trong ô (a, b, R …) rồi chữ của lựa chọn. */
export function luaChon(page: Page, so: number, dap: string): Locator {
    return page.getByRole('radiogroup', { name: `Aufgabe ${so}`, exact: true }).getByRole('radio', { name: new RegExp(`${thoat(dap)}$`) });
}

export async function chonCau(page: Page, so: number, dap: string) {
    await luaChon(page, so, dap).click();
    await expect(luaChon(page, so, dap)).toHaveAttribute('aria-checked', 'true');
}

/**
 * Nộp phần thi đang làm: bằng nút "Nộp phần …" của thanh dưới (đang ở Teil cuối), hoặc qua phiếu trả lời (quaPhieu, từ Teil nào
 * cũng được). nhac: lời nhắc phải có trong phiếu hỏi trước khi bấm Nộp.
 */
export async function nopPhanThi(page: Page, ten: string, { quaPhieu = false, nhac }: { quaPhieu?: boolean; nhac?: string | RegExp } = {}) {
    if (quaPhieu) {
        await page.getByRole('button', { name: /^Phiếu trả lời/ }).click();
        await page.getByRole('dialog', { name: 'Phiếu trả lời' }).getByRole('button', { name: `Nộp phần ${ten}` }).click();
    } else {
        await page.getByRole('navigation', { name: 'Chuyển phần' }).getByRole('button', { name: `Nộp phần ${ten}` }).click();
    }
    const hoi = page.getByRole('dialog', { name: `Nộp phần ${ten}?` });
    if (nhac) await expect(hoi.getByText(nhac)).toBeVisible();
    await hoi.getByRole('button', { name: 'Nộp', exact: true }).click();
}

/**
 * Gõ xong. Máy chạm (cỡ điện thoại): trong lúc gõ, thanh nhập (ä ö ü ß và nút Ô tiếp hay Xong) thay chỗ thanh dưới của phòng thi;
 * rời ô thì thanh dưới hiện lại. Máy có chuột không có thanh nhập, gọi cũng không sao.
 */
export async function goXong(page: Page) {
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await expect(page.locator('[data-thanh-nhap]')).toHaveCount(0);
}

/** Sang Teil sau bằng nút Tiếp của thanh dưới, chờ tên Teil mới. */
export async function sangTeil(page: Page, ten: string) {
    await page.getByRole('navigation', { name: 'Chuyển phần' }).getByRole('button', { name: 'Tiếp', exact: true }).click();
    await expect(page.getByRole('heading', { level: 2, name: ten, exact: true })).toBeVisible();
}

/**
 * Trang kết quả: điểm lớn, dấu đạt hay chưa đạt (null: đề không kết luận), điểm từng phần thi. tuPhongThi: vừa nộp bài xong, tiêu
 * điểm phải nằm ở tên trang (mở lại từ trang bìa thì khung app đặt tiêu điểm vào vùng nội dung như mọi màn).
 */
export async function xemKetQua(page: Page, { diem, dau, phan, tuPhongThi = true }: { diem: string; dau: 'dat' | 'rot' | null; phan: Record<string, string>; tuPhongThi?: boolean }) {
    const ten = page.getByRole('heading', { level: 1, name: 'Kết quả', exact: true });
    await expect(ten).toBeVisible({ timeout: 90_000 });
    if (tuPhongThi) await expect(ten).toBeFocused();
    await expect(page).toHaveURL(/\/de-luyen\/\d+\/ket-qua\/\d+$/);
    // Chữ số và đơn vị nằm ở hai phần tử liền nhau: bỏ khoảng trắng rồi mới so
    expect((await page.locator('[data-diem-lon]').innerText()).replace(/\s+/g, '')).toBe(diem.replace(/\s+/g, ''));
    if (dau === null) await expect(page.locator('[data-dau-kq]')).toHaveCount(0);
    else await expect(page.locator(`[data-dau-kq="${dau}"]`)).toContainText(dau === 'dat' ? 'Bestanden' : 'Nicht bestanden');
    const dong = page.locator('[data-kq-phan]').getByRole('listitem');
    await expect(dong).toHaveCount(Object.keys(phan).length);
    for (const [ten, so] of Object.entries(phan)) await expect(dong.filter({ hasText: ten })).toContainText(so);
}
