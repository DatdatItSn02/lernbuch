import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc, giaGiongDoc } from './phien';

// Mục tự kiểm 13 trên trình duyệt thật, hai cỡ màn hình: micro giả của Chromium (tiếng bíp, playwright.config.ts), bộ chấm
// giả ở máy chủ (PRON_DRIVER=fake). Tài khoản 16 của mỗi cỡ màn hình dùng được AI ngay (NguoiHocThuSeeder).

test.use({ storageState: { cookies: [], origins: [] } });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function kiem(page: Page, info: TestInfo, ten: string) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    for (const theme of ['light', 'dark'] as const) {
        await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`), `${ten} (${theme})`).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `tràn ngang ở ${ten} (${theme})`).toBeLessThanOrEqual(0);
    }
    await page.evaluate(() => (document.documentElement.dataset.theme = 'light'));
    await chupDu(page, info, ten);
}

test('thẻ từ: ghi 2 giây rồi Dừng thì thấy điểm và từng từ; đọc câu ví dụ; Đọc lại', async ({ page }, info) => {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(String(e)));
    // Đợt 27f: nút micro chỉ có khi máy có bài mẫu để nghe (máy CI không có giọng tiếng Đức)
    await giaGiongDoc(page);
    await dangNhap(page, emailHoc(info.project.name, 16));

    await page.goto('/app/chu-de/banh-mi-tu-vung');
    await page.getByRole('link', { name: 'das Brötchen', exact: true }).click();
    await expect(page.locator('h1')).toHaveText('das Brötchen');

    // Từ của thẻ: bấm micro là ghi luôn
    await page.getByRole('button', { name: 'Đọc và chấm phát âm' }).click();
    await expect(page.getByRole('button', { name: 'Dừng' })).toBeVisible();
    await expect(page.getByText(/Đang ghi 2\/\d+ giây/)).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: 'Dừng' }).click();
    await expect(page.getByText('Điểm phát âm')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Chính xác', { exact: true })).toBeVisible();
    await expect(page.getByText('Brötchen', { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/Còn \d+ lượt chấm phát âm hôm nay\./)).toBeVisible();
    await kiem(page, info, 'phat-am-the');

    // Đọc lại: lượt mới, dừng sau 1 giây
    await page.getByRole('button', { name: 'Đọc lại' }).first().click();
    await expect(page.getByRole('button', { name: 'Dừng' })).toBeVisible();
    await page.waitForTimeout(2500);
    await page.getByRole('button', { name: 'Dừng' }).click();
    await expect(page.getByText('Điểm phát âm')).toBeVisible({ timeout: 15_000 });

    // Câu ví dụ (tab Nghĩa)
    const cau = page.getByRole('button', { name: 'Đọc câu này và chấm phát âm' }).first();
    await cau.scrollIntoViewIfNeeded();
    await cau.click();
    await page.waitForTimeout(2500);
    await page.getByRole('button', { name: 'Dừng' }).click();
    await expect(page.getByText('Điểm phát âm')).toHaveCount(2, { timeout: 15_000 });
    await kiem(page, info, 'phat-am-cau');

    expect(loi).toEqual([]);
});
