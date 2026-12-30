import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { createHmac } from 'node:crypto';
import { chupDu, dangNhap, emailHoc } from './phien';

// G4 tuần 3, mục tự kiểm 12 trên trình duyệt thật, hai cỡ màn hình, tài khoản 35 (NguoiHocThuSeeder xoá đơn và gói mua của nó
// mỗi lần chạy). Máy thử mở bán gói 1 tháng 99.000 đ (NoiDungThuSeeder). Test tự ký webhook SePay bằng khoá giả của CI
// (SEPAY_WEBHOOK_SECRET trong ci.yml), gửi như SePay, rồi xem màn Đơn tự đổi sang "Đã thanh toán".

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 120_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const KHOA = 'khoa-gia-cua-ci';

function ghiLoi(page: Page) {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(String(e)));
    page.on('console', (m) => {
        if (m.type() === 'error' || /Content Security Policy|Refused to/i.test(m.text())) loi.push(m.text());
    });
    return loi;
}

async function kiem(page: Page, info: TestInfo, ten: string) {
    await page.evaluate(() => window.scrollTo(0, 0));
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
    await chupDu(page, info, `g4-tuan3-${ten}`);
}

async function guiWebhook(page: Page, than: Record<string, unknown>) {
    const tho = JSON.stringify(than);
    const luc = String(Math.floor(Date.now() / 1000));
    const chuKy = 'sha256=' + createHmac('sha256', KHOA).update(`${luc}.${tho}`).digest('hex');
    return page.request.post('/api/webhook/sepay', {
        data: tho,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-SePay-Signature': chuKy, 'X-SePay-Timestamp': luc },
    });
}

test('Gói → Mua gói 1 tháng → màn Đơn có QR → webhook SePay → tự đổi sang Đã thanh toán; gửi lại không đổi gì', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 35));

    await page.goto('/app/goi');
    // Đợt 17a: nhiều kỳ đang bán thì chọn kỳ 1 tháng trước (thanh mua chỉ có nút của kỳ đang chọn)
    const ky1 = page.getByRole('radio', { name: /^1 tháng/ });
    if ((await ky1.count()) > 0) await ky1.check();
    await page.getByRole('button', { name: 'Mua Premium 1 tháng' }).click();
    await expect(page).toHaveURL(/\/app\/don\/[0-9A-Z]{26}$/);
    await expect(page.getByRole('heading', { level: 1, name: /^Thanh toán đơn LB\d{10}$/ })).toBeVisible();

    const anh = page.getByRole('img', { name: /^Mã QR chuyển khoản/ });
    await expect.poll(() => anh.evaluate((a) => (a as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const dl = page.locator('dl');
    await expect(dl).toContainText('99.000 đ');
    const ma = ((await page.getByRole('heading', { level: 1 }).textContent()) ?? '').match(/LB\d{10}/)?.[0] ?? '';
    expect(ma).toMatch(/^LB\d{10}$/);
    await expect(dl).toContainText(ma);
    // Giao diện L, đợt 17b: đếm ngược và logo ngân hàng (file thật trong public/anh/ngan-hang/)
    await expect(page.getByRole('timer')).toContainText(/\d{2}:\d{2}:\d{2}/);
    const logo = page.getByRole('img', { name: 'MBBank', exact: true });
    await expect.poll(() => logo.evaluate((a) => (a as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await expect.poll(() => page.locator('[data-logo-giua]').evaluate((a) => (a as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await kiem(page, info, 'don-cho');

    const than = {
        id: Date.now() * 10 + (info.project.name === 'dien-thoai' ? 2 : 1), gateway: 'MBBank', transactionDate: '2026-12-09 10:00:00', accountNumber: '0123456789', subAccount: '', code: null,
        content: `${ma} chuyen tien`, transferType: 'in', description: '', transferAmount: 99000, accumulated: 0, referenceCode: 'FT1',
    };
    const r = await guiWebhook(page, than);
    expect(r.status()).toBe(200);
    expect(await r.text()).toBe('{"success": true}');

    await expect(page.getByRole('heading', { level: 1, name: 'Premium 1 tháng đã được kích hoạt' })).toBeVisible({ timeout: 15_000 });
    await expect(dl).toContainText('Dùng đến');
    await kiem(page, info, 'don-xong');

    const lai = await guiWebhook(page, than);
    expect(lai.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: 'Premium 1 tháng đã được kích hoạt' })).toBeVisible();
    expect(loi).toEqual([]);
});
