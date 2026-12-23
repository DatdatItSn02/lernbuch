import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Browser, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc, PHIEN_QUAN_TRI } from './phien';

// Mục tự kiểm 15 trên trình duyệt thật, hai cỡ màn hình: báo lỗi một thẻ rồi xử lý ở trang quản trị; gửi một yêu cầu Liên
// hệ, nhân viên trả lời, người học thấy câu trả lời; Trợ giúp; đánh dấu bài ngữ pháp đã đọc. Tài khoản 17 của mỗi cỡ màn
// hình (NguoiHocThuSeeder xoá báo lỗi, yêu cầu, dấu đã đọc của nó mỗi lần chạy).

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 120_000 });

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

/** Trang quản trị bằng phiên của nhân viên thử, ở cửa sổ riêng. */
async function quanTri(browser: Browser): Promise<Page> {
    const ctx = await browser.newContext({ storageState: PHIEN_QUAN_TRI });
    return ctx.newPage();
}

/** Link mở bản ghi trên dòng có chữ cho trước của bảng Filament. */
async function moDong(page: Page, duong: string, chu: string) {
    await page.goto(duong);
    const dong = page.getByRole('row').filter({ hasText: chu }).first();
    await expect(dong).toBeVisible();
    const href = await dong.locator(`a[href*="${duong}/"]`).first().getAttribute('href');
    expect(href).toBeTruthy();
    await page.goto(href as string);
}

test('báo lỗi một thẻ, nhân viên Nhận rồi Đã sửa', async ({ page, browser }, info) => {
    const email = emailHoc(info.project.name, 17);
    await dangNhap(page, email);
    await page.goto('/app/chu-de/banh-mi-tu-vung');
    await page.getByRole('link', { name: 'das Brötchen', exact: true }).click();
    await expect(page.locator('h1')).toHaveText('das Brötchen');

    // Đợt 27f: Báo lỗi nằm trong phiếu của nút ba chấm
    await page.getByRole('button', { name: 'Thêm lựa chọn' }).click();
    await page.getByRole('button', { name: 'Báo lỗi', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Báo lỗi' })).toBeVisible();
    await page.getByRole('radio', { name: 'Lỗi chính tả' }).check();
    await page.getByLabel('Mô tả thêm').fill(`Thử báo lỗi (${info.project.name})`);
    await kiem(page, info, 'bao-loi-form');
    await page.getByRole('button', { name: 'Gửi báo lỗi' }).click();
    await expect(page.getByText('Đã gửi. Cảm ơn bạn.')).toBeVisible();

    const qt = await quanTri(browser);
    await moDong(qt, '/admin/bao-loi', email);
    await expect(qt.getByText(`Thử báo lỗi (${info.project.name})`)).toBeVisible();
    await qt.getByRole('button', { name: 'Nhận' }).click();
    await expect(qt.getByText('Đã nhận báo lỗi')).toBeVisible();
    await qt.getByRole('button', { name: 'Đã sửa' }).click();
    await qt.getByRole('dialog').getByRole('button', { name: 'Lưu đã sửa' }).click();
    await expect(qt.getByText('Đã đánh dấu đã sửa')).toBeVisible();
    await qt.context().close();
});

test('gửi yêu cầu Liên hệ, nhân viên trả lời, người học thấy câu trả lời', async ({ page, browser }, info) => {
    const chuDe = `Hỏi thử ${info.project.name} ${Date.now()}`;
    await dangNhap(page, emailHoc(info.project.name, 17));

    // Lối vào từ Cài đặt, nhóm Trợ giúp
    await page.goto('/app/cai-dat');
    await page.getByRole('navigation', { name: 'Các nhóm cài đặt' }).getByRole('link', { name: /^Trợ giúp/ }).click();
    await page.getByRole('region', { name: 'Trợ giúp' }).getByRole('link', { name: 'Liên hệ', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Liên hệ' })).toBeVisible();
    await page.getByLabel('Chủ đề').fill(chuDe);
    await page.getByLabel('Loại').selectOption('content');
    await page.getByLabel('Nội dung').fill('Câu ví dụ của thẻ das Brötchen có đúng không?');
    await page.getByRole('button', { name: 'Gửi yêu cầu' }).click();
    await expect(page.getByText(/Đã gửi yêu cầu/)).toBeVisible();
    await expect(page.getByRole('link', { name: chuDe })).toBeVisible();
    await kiem(page, info, 'lien-he');

    const qt = await quanTri(browser);
    await moDong(qt, '/admin/ho-tro', chuDe);
    await qt.getByRole('button', { name: 'Trả lời' }).click();
    await qt.getByRole('dialog').getByLabel('Câu trả lời').fill('Đúng rồi bạn nhé.');
    await qt.getByRole('dialog').getByRole('button', { name: 'Gửi trả lời' }).click();
    await expect(qt.getByText('Đã gửi câu trả lời')).toBeVisible();
    await qt.context().close();

    await page.reload();
    await page.getByRole('link', { name: chuDe }).click();
    await expect(page.getByText('Đúng rồi bạn nhé.')).toBeVisible();
    await expect(page.locator('#noi-dung').getByText('Lernbuch', { exact: true })).toBeVisible();
    await expect(page.getByText('Đã trả lời')).toBeVisible();
    await kiem(page, info, 'yeu-cau');
});

test('Trợ giúp mở từng câu; đánh dấu bài ngữ pháp đã đọc rồi thấy dấu tích ở danh sách', async ({ page }, info) => {
    await dangNhap(page, emailHoc(info.project.name, 17));
    await page.goto('/app/tro-giup');
    await expect(page.getByRole('heading', { level: 1, name: 'Câu hỏi thường gặp' })).toBeVisible();
    const dau = page.locator('summary').first();
    await dau.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('details').first()).toHaveAttribute('open', '');
    await kiem(page, info, 'tro-giup');

    await page.goto('/app/ngu-phap/g-A1-23');
    await page.getByRole('button', { name: 'Đánh dấu đã đọc' }).click();
    await expect(page.getByRole('button', { name: 'Bỏ đánh dấu đã đọc' })).toHaveAttribute('aria-pressed', 'true');
    await kiem(page, info, 'ngu-phap-da-doc');

    // Đợt 27i: mỗi lúc một chương; bài đã đọc có dấu tích và lời đọc, chương có "1/2 bài"
    await page.goto('/app/ngu-phap?chuong=A1-1');
    await expect(page.getByRole('link', { name: /^Plural ?, đã đọc$/ })).toBeVisible();
    await expect(page.getByText('Đã đọc 1/2', { exact: true })).toBeAttached();
});
