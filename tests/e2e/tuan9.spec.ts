import AxeBuilder from '@axe-core/playwright';
import { expect, test, type BrowserContext, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc, PHIEN_QUAN_TRI } from './phien';

// G3 tuần 9, mục tự kiểm 15 trên trình duyệt thật, hai cỡ màn hình, tài khoản 25 (NguoiHocThuSeeder đặt lại mỗi lần chạy;
// hai thẻ "Bánh mì · bánh ngọt" đã học, đến hạn): tải một chương rồi mất mạng vẫn đọc bài và làm bộ bài; học một phiên lúc có
// mạng thì chủ đề tự tải, mất mạng vẫn lập được phiên; đánh sao lúc mất mạng, có mạng lại thì máy chủ có sao; phần Học khi mất
// mạng ở Cài đặt đạt WCAG hai nền; lỗi trong trang hiện ở Sổ lỗi của nhân viên thử.

test.use({ storageState: { cookies: [], origins: [] }, serviceWorkers: 'allow' });
test.describe.configure({ timeout: 150_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const DANG_OFFLINE = 'Đang học khi không có mạng: lượt chấm nằm trên máy, có mạng sẽ tự gửi.';
const BAN_TAI = 'Không có mạng: đang làm bản đã tải. Kết quả sẽ tự gửi khi có mạng.';

/** Mất mạng thật: mọi yêu cầu ra mạng (cả của service worker) đều hỏng, trang thấy offline. */
async function matMang(context: BrowserContext, mat: boolean) {
    if (mat) await context.route('**/*', (r) => r.abort('internetdisconnected'));
    else await context.unroute('**/*');
    await context.setOffline(mat);
}

/** Đăng nhập tài khoản 25 và chờ service worker điều khiển trang, đã lưu khung app (để mở lại khi mất mạng). */
async function vao(page: Page, info: TestInfo) {
    await dangNhap(page, emailHoc(info.project.name, 25));
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 30_000 }).toBe(true);
    await expect.poll(() => page.evaluate(async () => !!(await caches.match('/app'))), { timeout: 30_000 }).toBe(true);
}

/** Số chủ đề đã tải về máy (IndexedDB của app). */
const soChuDeTai = (page: Page) =>
    page.evaluate(
        () =>
            new Promise<number>((xong) => {
                const r = indexedDB.open('lernbuch');
                r.onsuccess = () => {
                    const db = r.result;
                    if (!db.objectStoreNames.contains('chu-de-tai')) return xong(0);
                    const dem = db.transaction('chu-de-tai').objectStore('chu-de-tai').count();
                    dem.onsuccess = () => xong(dem.result);
                    dem.onerror = () => xong(0);
                };
                r.onerror = () => xong(0);
            }),
    );

async function kiem(page: Page, info: TestInfo, ten: string) {
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    for (const theme of ['light', 'dark'] as const) {
        await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(
            violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`),
            `${ten} (${theme})`,
        ).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `tràn ngang ở ${ten} (${theme})`).toBeLessThanOrEqual(0);
    }
    await page.evaluate(() => (document.documentElement.dataset.theme = 'light'));
    await chupDu(page, info, `tuan9-${ten}`);
}

test('tải chương "Danh từ & mạo từ" rồi mất mạng: đọc được bài, làm được bộ bài từ bản đã tải', async ({ page, context }, info) => {
    await vao(page, info);
    await page.goto('/app/ngu-phap');
    const chuong = page
        .locator('details')
        .filter({ has: page.locator('summary', { hasText: 'Danh từ & mạo từ' }) })
        .first();
    if (!(await chuong.evaluate((e) => (e as HTMLDetailsElement).open))) await chuong.locator('summary').click();
    await chuong.getByRole('button', { name: 'Tải chương về máy' }).click();
    await expect(chuong.getByText(/^Đã tải về máy lúc/)).toBeVisible({ timeout: 30_000 });

    await matMang(context, true);
    await page.goto('/app/ngu-phap/g-A1-22');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Genus');
    await page.goto('/app/bai-tap/lam?bo=bt-LB3&n=20&thu-tu=1');
    await expect(page.getByText(BAN_TAI)).toBeVisible();
    await expect(page.getByRole('group', { name: 'Các đáp án' })).toBeVisible();
    await page.keyboard.press('2');
    await expect(page.getByText('Tisch là giống đực: der Tisch.')).toBeVisible();
    await matMang(context, false);
});

test('học một phiên lúc có mạng: chủ đề tự tải; mất mạng vẫn lập được phiên (chưa bấm Tải); Cài đặt đạt WCAG', async ({ page, context }, info) => {
    await vao(page, info);
    expect(await soChuDeTai(page)).toBe(0);
    await page.goto('/app/hoc?chu-de=banh-mi-tu-vung');
    await expect(page.getByText(/^1\/\d+$/)).toBeVisible();
    await expect.poll(() => soChuDeTai(page), { timeout: 60_000 }).toBe(1);

    await matMang(context, true);
    await page.goto('/app/hoc');
    await expect(page.getByText(DANG_OFFLINE)).toBeVisible();
    await expect(page.getByText(/^1\/\d+$/)).toBeVisible();
    await matMang(context, false);

    await page.goto('/app/cai-dat/app');
    const phan = page.getByRole('region', { name: 'Học khi mất mạng' });
    await expect(phan.getByText(/^Trên máy này: 1 chủ đề/)).toBeVisible();
    await phan.getByText('Xem danh sách').click();
    await expect(phan.getByText('Bánh mì · bánh ngọt')).toBeVisible();
    await phan.scrollIntoViewIfNeeded();
    await kiem(page, info, 'cai-dat-ngoai-tuyen');
});

test('đánh sao lúc mất mạng: giữ sao, không báo lỗi; có mạng lại thì máy chủ có sao', async ({ page, context }, info) => {
    await vao(page, info);
    await page.goto('/app/chu-de/banh-mi-tu-vung');
    await page
        .getByRole('link', { name: /das Mehl/ })
        .first()
        .click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('das Mehl');

    await matMang(context, true);
    const sao = page.getByRole('button', { name: 'Đánh dấu sao' });
    await sao.click();
    await expect(sao).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('alert')).toHaveCount(0);

    await matMang(context, false);
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await expect
        .poll(
            () =>
                page.evaluate(async () => {
                    const r = await fetch('/api/v1/so-tay?loc=sao', { headers: { Accept: 'application/json' }, cache: 'no-store' });
                    return ((await r.json()) as { data: { front: string }[] }).data.map((x) => x.front);
                }),
            { timeout: 30_000 },
        )
        .toContain('das Mehl');
});

test('lỗi trong trang hiện ở Sổ lỗi của nhân viên thử', async ({ page, browser }, info) => {
    await dangNhap(page, emailHoc(info.project.name, 25));
    // URL đổi trước khi script của app chạy xong: chờ trang vẽ (lúc đó đã nghe lỗi) rồi mới ném
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const thongDiep = `Lỗi thử tuần 9 ${info.project.name} ${Date.now()}`;
    const [gui] = await Promise.all([
        page.waitForResponse((r) => r.url().endsWith('/api/v1/loi-may') && r.request().method() === 'POST'),
        page.evaluate(
            (m) =>
                setTimeout(() => {
                    throw new Error(m);
                }),
            thongDiep,
        ),
    ]);
    expect(gui.status()).toBe(204);

    const ctx = await browser.newContext({ storageState: PHIEN_QUAN_TRI });
    const quanTri = await ctx.newPage();
    await quanTri.goto('/admin/so-loi');
    await expect(quanTri.getByText(thongDiep).first()).toBeVisible();
    await ctx.close();
});
