import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { chupDu, dangNhap, emailHoc, NGUOI_HOC_THU } from './phien';

// G3 tuần 8, mục tự kiểm 14 trên trình duyệt thật, hai cỡ màn hình: đồng ý điều khoản ở Hôm nay (tài khoản 24), tải dữ liệu và
// xin xoá tài khoản (tài khoản 23), đăng ký phải đánh dấu đồng ý, hai trang pháp lý. NguoiHocThuSeeder đặt lại 23 và 24 mỗi lần chạy.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 120_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function kiem(page: Page, info: TestInfo, ten: string, haiNen = true) {
    // Tới bằng link hay gửi form thì tiêu đề có trước khi CSS nạp xong: chờ nạp hết, không thì axe báo nút nhỏ hơn 24px (hỏng tuỳ lúc)
    await page.waitForLoadState('load');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    for (const theme of haiNen ? (['light', 'dark'] as const) : (['light'] as const)) {
        if (haiNen) await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`), `${ten} (${theme})`).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `tràn ngang ở ${ten} (${theme})`).toBeLessThanOrEqual(0);
    }
    if (haiNen) await page.evaluate(() => (document.documentElement.dataset.theme = 'light'));
    await chupDu(page, info, `tuan8-${ten}`);
}

test('chưa đồng ý điều khoản: Hôm nay có dải mời, đồng ý xong thì mất, tải lại không hiện lại', async ({ page }, info) => {
    await dangNhap(page, emailHoc(info.project.name, 24));
    const nut = page.getByRole('button', { name: 'Tôi đồng ý' });
    await expect(nut).toBeVisible();
    await expect(page.getByRole('link', { name: 'Điều khoản' })).toHaveAttribute('href', '/dieu-khoan');
    await kiem(page, info, 'hom-nay-dieu-khoan');

    await nut.click();
    await expect(nut).toBeHidden();
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tôi đồng ý' })).toHaveCount(0);
});

test('tải dữ liệu của tôi rồi xin xoá tài khoản; đăng nhập lại thì báo đang chờ xoá', async ({ page }, info) => {
    const email = emailHoc(info.project.name, 23);
    await dangNhap(page, email);
    await page.goto('/app/cai-dat/app');
    const vung = page.getByRole('region', { name: 'Dữ liệu của bạn' });

    const [tai] = await Promise.all([page.waitForEvent('download'), vung.getByRole('button', { name: 'Tải dữ liệu của tôi' }).click()]);
    expect(tai.suggestedFilename()).toMatch(/^lernbuch-du-lieu-\d{8}\.json$/);
    const duLieu = JSON.parse(readFileSync((await tai.path())!, 'utf8')) as { format: string; user: { email: string } };
    expect(duLieu.format).toBe('lernbuch-export-1');
    expect(duLieu.user.email).toBe(email);
    await expect(vung.getByText('Đã tải xong.')).toBeVisible();

    await vung.getByRole('button', { name: 'Xoá tài khoản' }).click();
    await vung.getByLabel('Gõ email của bạn để xác nhận').fill('khac@lernbuch.test');
    await vung.getByLabel('Mật khẩu').fill(NGUOI_HOC_THU.matKhau);
    await vung.getByRole('button', { name: 'Xoá tài khoản của tôi' }).click();
    await expect(vung.getByText('Email không khớp với tài khoản này.')).toBeVisible();
    await kiem(page, info, 'cai-dat-xoa');

    await vung.getByLabel('Gõ email của bạn để xác nhận').fill(email);
    await vung.getByRole('button', { name: 'Xoá tài khoản của tôi' }).click();
    await expect(page.getByText(/Đã nhận yêu cầu\. Tài khoản sẽ bị xoá ngày/)).toBeVisible({ timeout: 15_000 });
    await kiem(page, info, 'cai-dat-da-xoa');

    await page.getByRole('link', { name: 'Về trang chủ' }).click();
    await page.goto('/dang-nhap');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Mật khẩu').fill(NGUOI_HOC_THU.matKhau);
    await page.getByRole('button', { name: 'Đăng nhập' }).click();
    await expect(page.getByText(/Tài khoản này đang chờ xoá/)).toBeVisible();
});

test('đăng ký thiếu ô đồng ý thì bị chặn; hai trang pháp lý mở được và đạt WCAG; chưa có mã Google thì không có nút', async ({ page }, info) => {
    await page.goto('/dang-ky');
    await expect(page.getByRole('link', { name: 'Tiếp tục với Google' })).toHaveCount(0);
    await page.getByLabel('Tên của bạn').fill('Người thử');
    await page.getByLabel('Email').fill(`dong-y-${info.project.name}-${Date.now()}@lernbuch.test`);
    await page.getByLabel('Mật khẩu', { exact: true }).fill(NGUOI_HOC_THU.matKhau);
    await page.getByLabel('Nhập lại mật khẩu').fill(NGUOI_HOC_THU.matKhau);
    await page.getByRole('button', { name: 'Tạo tài khoản' }).click();
    await expect(page.getByText('Bạn cần đồng ý với Điều khoản và Quyền riêng tư để tạo tài khoản.')).toBeVisible();
    await expect(page).toHaveURL(/\/dang-ky$/);
    await kiem(page, info, 'dang-ky-dong-y', false);

    await page.goto('/dieu-khoan');
    await expect(page.getByRole('heading', { level: 1, name: 'Điều khoản sử dụng' })).toBeVisible();
    await kiem(page, info, 'dieu-khoan', false);
    await page.getByRole('link', { name: 'Quyền riêng tư' }).first().click();
    await expect(page.getByRole('heading', { level: 1, name: 'Quyền riêng tư' })).toBeVisible();
    await kiem(page, info, 'quyen-rieng-tu', false);
});
