import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu } from './phien';

// G5 tuần 2, mục tự kiểm 12 trên trình duyệt thật, hai cỡ màn hình, không đăng nhập: sitemap dẫn tới trang từ "das Brot";
// mục lục ngữ pháp; bài g-A1-22 hiện đủ (NoiDungThuSeeder bật), g-A1-23 chỉ phần mở đầu; đổi tiếng bằng link; nút vào app
// dẫn tới /vi. Ba trang đạt WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console, không vi phạm CSP, không đặt cookie.
// 27/12/2026 (docs/viec-trang-cong-khai.md): mục lục có ô tìm và tám chủ đề, trang bài có các phần của bài và nút vào đúng bài trong app.

test.use({ storageState: { cookies: [], origins: [] } });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function ghiLoi(page: Page) {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(String(e)));
    page.on('console', (m) => {
        if (m.type() === 'error' || /Content Security Policy|Refused to/i.test(m.text())) loi.push(m.text());
    });
    await page.addInitScript(() => {
        document.addEventListener('securitypolicyviolation', (e) => console.error(`CSP ${e.violatedDirective} ${e.blockedURI}`));
    });
    return loi;
}

async function kiem(page: Page, info: TestInfo, ten: string) {
    // Vừa bấm link sang trang: chờ nạp xong CSS, không thì axe đo trang chưa có kiểu
    await page.waitForLoadState('load');
    await page.evaluate(() => window.scrollTo(0, 0));
    // Tắt chuyển màu: axe đo giữa lúc nút đang đổi màu thì báo tương phản sai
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
    await chupDu(page, info, `g5-tuan2-${ten}`);
}

/** Các <loc> của một file sitemap. */
async function cacLoc(page: Page, duong: string): Promise<string[]> {
    const r = await page.request.get(duong);
    expect(r.status(), duong).toBe(200);
    return [...(await r.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(/&amp;/g, '&'));
}

test('sitemap → trang từ, mục lục, tìm, bài hiện đủ và bài chỉ phần mở đầu, đổi tiếng, nút vào app', async ({ page, context }, info) => {
    test.setTimeout(90_000);
    const loi = await ghiLoi(page);

    // Sitemap: tìm trang của "das Brot" trong các file từ tiếng Việt
    const tep = (await cacLoc(page, '/sitemap.xml')).filter((u) => u.includes('sitemap-wort-vi-'));
    expect(tep.length).toBeGreaterThan(0);
    let brot: string | undefined;
    for (const u of tep) brot ??= (await cacLoc(page, new URL(u).pathname)).find((x) => /\/vi\/wort\/\d+-das-brot$/.test(x));
    expect(brot).toBeTruthy();

    await page.goto(new URL(brot!).pathname);
    await expect(page.locator('h1')).toHaveText('das Brot');
    await expect(page.getByRole('heading', { level: 2, name: 'Nghĩa' })).toBeVisible();
    await expect(page.getByText('bánh mì', { exact: true })).toBeVisible();
    await expect(page.getByText('Das Brot ist noch frisch.')).toBeVisible();
    await kiem(page, info, 'tu');

    // Đổi tiếng bằng link ở cuối trang
    await page.getByRole('link', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveURL(/\/en\/wort\/\d+-das-brot$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Meaning' })).toBeVisible();

    // Mục lục, bài hiện đủ
    await page.goto('/vi/grammatik');
    await expect(page.getByRole('heading', { level: 1, name: 'Ngữ pháp tiếng Đức' })).toBeVisible();
    await kiem(page, info, 'muc-luc');
    await page.getByRole('link', { name: /Genus: der, die, das/ }).click();
    await expect(page).toHaveURL(/\/vi\/grammatik\/g-A1-22$/);
    await expect(page.getByRole('table')).toBeVisible();
    await expect(page.locator('[data-mo-dau]')).toHaveCount(0);
    await kiem(page, info, 'bai');

    // Các phần của bài: bấm thì tới đúng tiêu đề; nút mở đúng bài đó trong app
    const phan = page.getByRole('complementary', { name: 'Trong bài này' });
    await phan.getByRole('link', { name: 'Bảng mạo từ' }).click();
    await expect(page).toHaveURL(/#phan-\d$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Bảng mạo từ' })).toBeInViewport();
    await expect(phan.getByRole('link', { name: 'Làm bài tập trong app' })).toHaveAttribute('href', /\/app\/ngu-phap\/g-A1-22$/);

    // Bài chỉ phần mở đầu
    await page.getByRole('link', { name: /Bài sau/ }).click();
    await expect(page).toHaveURL(/\/vi\/grammatik\/g-A1-23$/);
    await expect(page.locator('[data-mo-dau]')).toBeVisible();
    await expect(page.getByText('das Brötchen → die Brötchen')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Đọc tiếp trong app' })).toHaveAttribute('href', /\/app\/ngu-phap\/g-A1-23$/);

    // Tìm bằng bàn phím: gõ rồi Enter; không có bài thì báo và bày lại chủ đề; xoá tìm thì về mục lục
    await page.getByRole('link', { name: 'Mọi bài ngữ pháp' }).click();
    await expect(page).toHaveURL(/\/vi\/grammatik$/);
    const o = page.getByRole('searchbox');
    await o.fill('mạo từ');
    await o.press('Enter');
    await expect(page).toHaveURL(/\?q=/);
    await expect(page.getByRole('heading', { level: 2, name: /mạo từ/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Genus: der, die, das/ })).toBeVisible();
    await expect(page.getByRole('searchbox')).toHaveValue('mạo từ');
    await kiem(page, info, 'tim');
    await page.getByRole('searchbox').fill('xyzxyz');
    await page.getByRole('searchbox').press('Enter');
    await expect(page.getByText(/Chưa có bài nào/)).toBeVisible();
    await kiem(page, info, 'tim-khong-co');
    await page.getByRole('link', { name: /Mạo từ và giống/ }).click();
    await expect(page).toHaveURL(/\?thema=artikel$/);
    await expect(page.getByRole('link', { name: /Genus: der, die, das/ })).toBeVisible();

    // Trang công khai không đặt cookie nào
    expect(await context.cookies()).toEqual([]);

    // Trang từ: nút vào app dẫn tới trang chủ tiếng Việt
    await page.goto(new URL(brot!).pathname);
    await page.getByRole('link', { name: 'Học miễn phí với Lernbuch' }).click();
    await expect(page).toHaveURL(/\/vi$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');

    expect(loi).toEqual([]);
});
