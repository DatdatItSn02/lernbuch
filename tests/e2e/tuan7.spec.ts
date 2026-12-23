import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// G3 tuần 7, mục tự kiểm 16 trên trình duyệt thật, hai cỡ màn hình: mục tiêu ngày, nhắc học ở Cài đặt, trang Thành tích
// (mua đóng băng), học một phiên thì có chuỗi và huy hiệu "Bước đầu tiên". Tài khoản 22 của mỗi cỡ màn hình: NguoiHocThuSeeder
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
    await expect(page.getByText('0/10 mục tiêu ngày')).toBeVisible();

    // (c) Thành tích: đợt 11 ẩn xu (lib/xu.ts): không có mục Xu, không có nút mua đóng băng; đợt 27: chuỗi lên thanh trên, lượt đóng băng
    // chỉ nhắc tới (trong phiếu chuỗi) khi có lượt
    await page.goto('/app/thanh-tich');
    await expect(page.getByRole('heading', { level: 2, name: 'Tiến độ' })).toBeVisible();
    await expect(page.getByText(/Đang có \d\/\d lượt/)).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Xu' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Mua 1 lượt/ })).toHaveCount(0);
    await kiem(page, info, 'thanh-tich');

    // (d) Học một phiên Flashcard, chấm 2 thẻ rồi thoát: chuỗi 1 ngày, huy hiệu Bước đầu tiên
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
    await expect(page.getByText('2/10 mục tiêu ngày')).toBeVisible();
    await kiem(page, info, 'hom-nay');

    // Giao diện L đợt 27: chuỗi là lửa ở thanh trên, bấm mở phiếu tuần này
    const lua = page.getByRole('button', { name: 'Chuỗi 1 ngày, hôm nay đã học' });
    await expect(lua).toBeVisible();
    await lua.click();
    const phieu = page.getByRole('dialog', { name: '1 ngày liên tiếp' });
    await expect(phieu.getByRole('list', { name: 'Tuần này' }).getByRole('listitem')).toHaveCount(7);
    await expect(phieu.locator('[data-ngay="hoc"]')).toHaveCount(1);
    await kiem(page, info, 'phieu-chuoi');
    await page.keyboard.press('Escape');
    await expect(phieu).toHaveCount(0);
    await expect(lua).toBeFocused();
    await page.goto('/app/thanh-tich');
    await expect(page.getByRole('heading', { level: 2, name: 'Tiến độ' })).toBeVisible();
    // Đợt 27: huy hiệu tạm ẩn khỏi giao diện
    await expect(page.getByRole('region', { name: 'Huy hiệu' })).toHaveCount(0);

    expect(loi).toEqual([]);
});
