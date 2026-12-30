import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { createHmac } from 'node:crypto';
import { chupDu, dangNhap, emailHoc } from './phien';

// G4 tuần 4, mục tự kiểm 12 trên trình duyệt thật, hai cỡ màn hình, tài khoản 36 (NguoiHocThuSeeder xoá đơn, gói mua, lượt dùng
// mã của nó mỗi lần chạy). Máy thử mở bán gói 1 tháng 99.000 đ và có mã THU10 giảm 10% (NoiDungThuSeeder). Test tự ký webhook
// SePay bằng khoá giả của CI, rồi xem màn Đơn đổi sang "Đã thanh toán" và màn Gói có bảng "Đơn của tôi".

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
    await chupDu(page, info, `g4-tuan4-${ten}`);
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

test('Gói → mã sai báo lỗi → nhập thu10 → Mua → Đơn có giảm 89.100 đ → webhook → Đã thanh toán → Đơn của tôi', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 36));

    await page.goto('/app/goi');
    // Đợt 17a: nhiều kỳ đang bán thì chọn kỳ 1 tháng trước (thanh mua chỉ có nút của kỳ đang chọn)
    const ky1 = page.getByRole('radio', { name: /^1 tháng/ });
    if ((await ky1.count()) > 0) await ky1.check();
    await page.getByRole('button', { name: 'Có mã giảm giá?' }).click();
    const o = page.getByLabel('Mã giảm giá (nếu có)');
    await o.fill('KHONGCO');
    await page.getByRole('button', { name: 'Mua Premium 1 tháng' }).click();
    await expect(page.getByRole('alert')).toHaveText('Mã giảm giá không đúng.');

    await o.fill('thu10');
    await page.getByRole('button', { name: 'Mua Premium 1 tháng' }).click();
    await expect(page).toHaveURL(/\/app\/don\/[0-9A-Z]{26}$/);
    const dl = page.locator('dl');
    await expect(page.getByText('Đã trừ 9.900 đ (mã THU10)')).toBeVisible();
    await expect(dl).toContainText('89.100 đ');
    const ma = ((await page.getByRole('heading', { level: 1 }).textContent()) ?? '').match(/LB\d{10}/)?.[0] ?? '';
    expect(ma).toMatch(/^LB\d{10}$/);

    const than = {
        id: Date.now() * 10 + (info.project.name === 'dien-thoai' ? 4 : 3), gateway: 'MBBank', transactionDate: '2026-12-09 10:00:00', accountNumber: '0123456789',
        subAccount: '', code: null, content: `${ma} chuyen tien`, transferType: 'in', description: '', transferAmount: 89100, accumulated: 0, referenceCode: 'FT2',
    };
    const r = await guiWebhook(page, than);
    expect(r.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1, name: 'Premium 1 tháng đã được kích hoạt' })).toBeVisible({ timeout: 15_000 });

    await page.goto('/app/goi');
    const bang = page.getByRole('list', { name: 'Đơn của tôi' });
    await expect(bang.getByRole('listitem').filter({ hasText: ma })).toContainText('Đã thanh toán');
    await kiem(page, info, 'goi-don-cua-toi');
    // Lỗi 422 của mã sai là câu trả lời có chủ ý: trình duyệt ghi lỗi tải tài nguyên, không phải lỗi của app
    expect(loi.filter((x) => !/status of 422/.test(x))).toEqual([]);
});
