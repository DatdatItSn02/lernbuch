import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// G3 tuần 7, mục tự kiểm 16 trên trình duyệt thật, hai cỡ màn hình: mục tiêu ngày, nhắc học ở Cài đặt, trang Thành tích
// (mua đóng băng), học một phiên thì có chuỗi và huy hiệu "Gieo hạt". Tài khoản 22 của mỗi cỡ màn hình: NguoiHocThuSeeder
// xoá dữ liệu học, xu, huy hiệu của nó và đặt 400 xu mỗi lần chạy.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ mode: 'serial', timeout: 180_000 });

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
    await chupDu(page, info, `tuan7-${ten}`);
}

test('mục tiêu ngày, nhắc học, thành tích, chuỗi và huy hiệu', async ({ page }, info) => {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(e.message));
    await dangNhap(page, emailHoc(info.project.name, 22));

    // (a) Mục tiêu ngày 10: tải lại vẫn giữ; Hôm nay ghi 0/10
    await page.goto('/app/cai-dat');
    const mucTieu = page.getByRole('group', { name: 'Mục tiêu mỗi ngày' });
    await mucTieu.getByText('10', { exact: true }).click();
    await expect(page.getByText('Đã lưu.')).toBeVisible();
    await page.waitForTimeout(800);
    await page.reload();
    await expect(page.getByRole('group', { name: 'Mục tiêu mỗi ngày' }).getByRole('radio', { name: '10', exact: true })).toBeChecked();

    // (b) Nhắc học: email, 19:30; tải lại vẫn giữ; bấm thông báo trên máy thì có câu trạng thái (test không có service worker)
    const nhac = page.getByRole('region', { name: 'Nhắc học' });
    await nhac.getByRole('checkbox', { name: /^Email tới / }).check();
    await nhac.getByLabel('Giờ nhắc').selectOption('19:30');
    await page.waitForTimeout(800);
    await page.reload();
    await expect(page.getByRole('region', { name: 'Nhắc học' }).getByRole('checkbox', { name: /^Email tới / })).toBeChecked();
    await expect(page.getByRole('region', { name: 'Nhắc học' }).getByLabel('Giờ nhắc')).toHaveValue('19:30');
    await page.getByRole('button', { name: 'Thông báo trên máy này' }).click();
    await expect(page.getByRole('region', { name: 'Nhắc học' }).getByRole('status')).toHaveText(/thông báo/);
    await kiem(page, info, 'cai-dat');

    await page.goto('/app/hom-nay');
    await expect(page.getByText('0/10 thẻ')).toBeVisible();

    // (c) Thành tích: 400 xu, mua một lượt đóng băng
    await page.goto('/app/thanh-tich');
    await expect(page.getByText('Đang có 400 xu, đã nhận tổng cộng 400 xu.')).toBeVisible();
    await expect(page.getByText('Đang có 0/2 lượt')).toBeVisible();
    await page.getByRole('button', { name: 'Mua 1 lượt (300 xu)' }).click();
    await expect(page.getByText('Đã mua một lượt đóng băng.')).toBeVisible();
    await expect(page.getByText('Đang có 1/2 lượt')).toBeVisible();
    await expect(page.getByText('Đang có 100 xu, đã nhận tổng cộng 400 xu.')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Xu' }).getByRole('listitem').first()).toContainText('Đóng băng chuỗi');
    await expect(page.getByRole('region', { name: 'Xu' }).getByRole('listitem').first()).toContainText('−300');
    await expect(page.getByRole('button', { name: 'Mua 1 lượt (300 xu)' })).toBeDisabled();
    await expect(page.getByText('Chưa đủ xu.')).toBeVisible();
    await kiem(page, info, 'thanh-tich');

    // (d) Học một phiên Flashcard, chấm 2 thẻ rồi thoát: chuỗi 1 ngày, huy hiệu Gieo hạt
    await page.goto('/app/hoc');
    await expect(page.getByText(/^1\/\d+$/)).toBeVisible();
    for (let i = 0; i < 2; i++) {
        const truoc = await page.locator('h1').textContent();
        await page.keyboard.press('Space');
        await expect(page.getByRole('group', { name: 'Tự chấm' })).toBeVisible();
        await page.waitForTimeout(800);
        await page.keyboard.press('3');
        await expect(page.locator('h1')).not.toHaveText(truoc ?? '');
    }
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/app\/hom-nay$/);
    await expect(page.getByText('2/10 thẻ')).toBeVisible();
    await expect(page.getByRole('link', { name: /Chuỗi 1 ngày/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Huy hiệu mới: Gieo hạt' })).toBeVisible();
    await kiem(page, info, 'hom-nay');

    await page.getByRole('link', { name: 'Huy hiệu mới: Gieo hạt' }).click();
    await expect(page).toHaveURL(/\/app\/thanh-tich$/);
    const gieo = page.getByRole('region', { name: 'Huy hiệu' }).getByRole('listitem').filter({ hasText: 'Gieo hạt' });
    await expect(gieo).toContainText('Đã nhận');
    await expect(page.getByText('Hiện tại: 1 ngày')).toBeVisible();

    expect(loi).toEqual([]);
});
