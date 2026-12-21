import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { chupDu } from './phien';

// Cổng beta, việc 1.9a: trang chủ thật ở cả hai cỡ màn hình (hai project), người chưa đăng nhập, hai tiếng.
// Mỗi tiếng: câu chính, thẻ từ của ảnh, nút đúng trạng thái (máy thử bật đăng nhập), dòng "Bản …", axe WCAG 2.2 AA, không tràn ngang.
// Đợt 15: chạy với giảm chuyển động (nội dung hiện sẵn, ảnh chụp và axe ổn định).

test.use({ storageState: { cookies: [], origins: [] } });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const [tieng, cau, nut] of [
    ['vi', 'Sáng mai ở Đức, bạn sẽ nói gì?', 'Tạo tài khoản'],
    ['en', 'Tomorrow morning in Germany, what will you say?', 'Create an account'],
] as const) {
    test(`trang chủ (${tieng})`, async ({ page, context, baseURL }, info) => {
        const loi: string[] = [];
        page.on('pageerror', (e) => loi.push(String(e)));
        page.on('console', (m) => {
            if (m.type() === 'error') loi.push(m.text());
        });
        await context.addCookies([{ name: 'ngon_ngu', value: tieng, url: baseURL ?? 'http://127.0.0.1:8000' }]);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto('/');

        await expect(page.locator('h1')).toContainText(cau);
        expect(await page.locator('[data-tu-anh] .lb-tc-the').count()).toBeGreaterThan(0);
        await expect(page.locator('[data-dem]').first()).toHaveText(/\d/);
        await expect(page.getByRole('banner').getByRole('link', { name: nut })).toBeVisible();
        await expect(page.getByRole('main').getByRole('link', { name: nut })).toBeVisible();
        await expect(page.locator('footer')).toContainText('Bản ');

        const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
        expect(loi).toEqual([]);
        await chupDu(page, info, `trang-chu-${tieng}`);
    });
}
