import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { chupDu, PHIEN_QUAN_TRI } from './phien';

// Mục tự kiểm 16 (nhập nội dung trong trang quản trị): nhân viên thử tải file mẫu, thấy số liệu chạy thử, Duyệt, Nhập
// (nháp), thấy dòng audio, rồi Hoàn tác. Không bấm Xuất bản: nội dung mới hiện ra sẽ làm lệch các test khác chạy song
// song (phần xuất bản đã có ở NhapGhiTest). Chỉ chạy ở cỡ máy tính: hai cỡ màn hình dùng chung database và chung khoá
// của file mẫu.

test.use({ storageState: PHIEN_QUAN_TRI });
test.describe.configure({ timeout: 120_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function datAxe(page: Page, ten: string) {
    await page.waitForLoadState('networkidle');
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    expect.soft(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`), ten).toEqual([]);
}

/** Bấm nút trên đầu trang rồi nút xác nhận trong hộp hỏi (nhãn nút xác nhận đặt riêng nên chỉ có một). */
async function bam(page: Page, nut: string, xacNhan: string) {
    await page.getByRole('button', { name: nut, exact: true }).click();
    const nutXacNhan = page.getByRole('button', { name: xacNhan, exact: true });
    await nutXacNhan.click();
    await expect(nutXacNhan).toBeHidden();
    await page.waitForLoadState('networkidle');
}

test('nhập file mẫu: chạy thử, duyệt, nhập nháp, audio, hoàn tác; trang xem đạt WCAG ở sáng và tối', async ({ page }, info) => {
    test.skip(info.project.name !== 'may-tinh', 'chỉ chạy ở cỡ máy tính');
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(String(e)));

    await page.goto('/admin/nhap-noi-dung/create');
    // Ô tải là FilePond: chờ nó dựng xong rồi đưa file vào ô chọn file của nó (ô gốc bị thay khi FilePond khởi tạo)
    await expect(page.locator('.filepond--root')).toBeVisible();
    await page.locator('input.filepond--browser').setInputFiles('import/vi-du-a1-essen.lernbuch.json');
    // Ô tải gửi file lên tạm (Livewire) xong thì mới bấm được: thấy tên file, mạng yên
    await expect(page.locator('.filepond--file-info-main').first()).toHaveText('vi-du-a1-essen.lernbuch.json', { timeout: 15_000 });
    await page.waitForLoadState('networkidle');
    await page.getByRole('button', { name: 'Kiểm tra và chạy thử' }).click();

    await expect(page).toHaveURL(/\/admin\/nhap-noi-dung\/\d+$/);
    await expect(page.getByText('Chờ duyệt').first()).toBeVisible();
    await expect(page.getByText('Số mục theo loại')).toBeVisible();
    await expect(page.getByText('der Apfel').first()).toBeVisible();

    // Cổng duyệt (G3 tuần 8): đánh dấu ba mục kiểm trong hộp thoại rồi mới duyệt
    await page.getByRole('button', { name: 'Duyệt', exact: true }).click();
    for (const muc of [/^Ngôn ngữ:/, /^Sư phạm:/, /^Giấy phép:/]) await page.getByRole('checkbox', { name: muc }).check();
    const nutDuyet = page.getByRole('button', { name: 'Duyệt ngay', exact: true });
    await nutDuyet.click();
    await expect(nutDuyet).toBeHidden();
    await page.waitForLoadState('networkidle');
    await expect(page.getByText('Đã duyệt').first()).toBeVisible();
    await bam(page, 'Nhập', 'Nhập nháp');
    await expect(page.getByText('Đã nhập (nháp)').first()).toBeVisible();
    await expect(page.getByText(/Đã có file: \d+\/\d+ từ mới/)).toBeVisible();

    for (const theme of ['light', 'dark'] as const) {
        await page.evaluate((t) => window.localStorage.setItem('filament:theme:mode', t), theme);
        await page.reload();
        if (theme === 'dark') await expect(page.locator('html')).toHaveClass(/\bdark\b/);
        else await expect(page.locator('html')).not.toHaveClass(/\bdark\b/);
        await datAxe(page, `nhap: trang xem (${theme})`);
        await chupDu(page, info, `quan-tri-nhap-xem-${theme}`);
    }

    await bam(page, 'Hoàn tác', 'Hoàn tác ngay');
    await expect(page.getByText('Đã hoàn tác').first()).toBeVisible();
    expect(loi).toEqual([]);
});
