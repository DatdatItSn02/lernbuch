import AxeBuilder from '@axe-core/playwright';
import { expect, test, type BrowserContext, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// G5 tuần 1, mục tự kiểm 13 trên trình duyệt thật, hai cỡ màn hình, tài khoản 26 (NguoiHocThuSeeder xoá bộ thẻ, thẻ tự viết
// và dữ liệu học mỗi lần chạy): tạo bộ; mở "das Brot", thêm vào bộ; viết một thẻ; tải bộ rồi mất mạng vẫn lập được phiên của bộ;
// có mạng học bộ, chấm hai thẻ, nút về tới trang bộ; hai trang mới đạt WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console.

test.use({ storageState: { cookies: [], origins: [] }, serviceWorkers: 'allow' });
test.describe.configure({ timeout: 150_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const DANG_OFFLINE = 'Bạn đang học khi không có mạng. Kết quả được giữ trên máy và sẽ tự gửi khi có mạng.';

/** Mất mạng thật: mọi yêu cầu ra mạng (cả của service worker) đều hỏng, trang thấy offline. */
async function matMang(context: BrowserContext, mat: boolean) {
    if (mat) await context.route('**/*', (r) => r.abort('internetdisconnected'));
    else await context.unroute('**/*');
    await context.setOffline(mat);
}

function ghiLoi(page: Page) {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(String(e)));
    page.on('console', (m) => {
        // Lúc mất mạng thật, trình duyệt ghi lỗi tải vào console: không phải lỗi của app
        if (m.type() === 'error' && !/net::ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(m.text())) loi.push(m.text());
    });
    return loi;
}

async function kiem(page: Page, info: TestInfo, ten: string) {
    // Lên đầu trang: phần tử dưới thanh trên (sticky) thì axe báo target-size giả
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
    await chupDu(page, info, `g5-tuan1-${ten}`);
}

/** Lật rồi chấm Tốt; chờ thẻ kế hiện (bộ đếm tăng). */
async function chamTot(page: Page, thuTu: number, tong: number) {
    await page.keyboard.press('Space');
    await expect(page.getByRole('group', { name: 'Tự chấm' })).toBeVisible();
    await page.keyboard.press('3');
    if (thuTu < tong) await expect(page.getByText(`${thuTu + 1}/${tong}`, { exact: true })).toBeVisible();
}

test('tạo bộ, thêm "das Brot", viết thẻ; tải bộ rồi mất mạng vẫn học được; có mạng học bộ, về trang bộ', async ({ page, context }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 26));
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 30_000 }).toBe(true);

    // Sổ tay có đường tới Bộ thẻ; danh sách trống
    await page.goto('/app/so-tay');
    await page.getByRole('link', { name: 'Bộ thẻ của tôi' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Bộ thẻ của tôi' })).toBeVisible();
    await expect(page.getByText(/^Chưa có bộ nào/)).toBeVisible();
    await kiem(page, info, 'danh-sach-trong');

    // Tạo bộ: sang trang bộ
    await page.getByLabel('Tên bộ').fill('Bánh mì của tôi');
    await page.getByRole('button', { name: 'Tạo bộ' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Bánh mì của tôi' })).toBeVisible();
    await expect(page).toHaveURL(/\/app\/bo-the\/\d+$/);
    const trangBo = new URL(page.url()).pathname;
    const id = trangBo.split('/').pop();

    // Mở "das Brot", thêm vào bộ
    await page.goto('/app/chu-de/banh-mi-tu-vung');
    await page.getByRole('link', { name: 'das Brot', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('das Brot');
    // Đợt 27f: Thêm vào bộ nằm trong phiếu của nút ba chấm
    await page.getByRole('button', { name: 'Thêm lựa chọn' }).click();
    await page.getByRole('button', { name: 'Thêm vào bộ' }).click();
    // Ô tích đổi sau khi máy chủ nhận (không đổi ngay lúc bấm): bấm rồi chờ
    const o = page.getByRole('checkbox', { name: 'Bánh mì của tôi' });
    await o.click();
    await expect(page.getByText('Đã thêm vào “Bánh mì của tôi”.')).toBeVisible();
    await expect(o).toBeChecked();

    // Viết một thẻ trong bộ
    await page.goto(trangBo);
    await page.getByRole('button', { name: 'Viết thẻ mới' }).click();
    const form = page.getByRole('form', { name: 'Viết thẻ mới' });
    await form.getByLabel('Từ hoặc câu tiếng Đức').fill('Brezel');
    await form.getByLabel('Mạo từ').selectOption('die');
    await form.getByLabel('Nghĩa', { exact: true }).fill('bánh xoắn');
    await form.getByRole('button', { name: 'Lưu' }).click();
    // Đợt 27i: form nằm trong phiếu, lưu xong vẫn mở để viết tiếp thẻ nữa
    const phieu = page.getByRole('dialog', { name: 'Viết thẻ mới' });
    await expect(phieu.getByText('Đã thêm “Brezel”. Bạn có thể viết tiếp thẻ khác.')).toBeVisible();
    await expect(form.getByLabel('Từ hoặc câu tiếng Đức')).toHaveValue('');
    await kiem(page, info, 'viet-the');
    await phieu.getByRole('button', { name: 'Đóng' }).click();
    await expect(phieu).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 2, name: '2 thẻ' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Brezel/ })).toBeVisible();
    await kiem(page, info, 'trang-bo');

    // Tải bộ rồi mất mạng: phiên của bộ lập trên máy, đủ hai thẻ
    await page.getByRole('button', { name: /^Tải về máy:/ }).click();
    await expect(page.getByRole('button', { name: /^Đã tải 2 .*về máy/ })).toBeVisible({ timeout: 30_000 });
    await expect.poll(() => page.evaluate(async () => !!(await caches.match('/app'))), { timeout: 30_000 }).toBe(true);
    await matMang(context, true);
    await page.goto(`/app/hoc?chu-de=bo-${id}`);
    await expect(page.getByText(DANG_OFFLINE)).toBeVisible();
    await expect(page.getByText('1/2', { exact: true })).toBeVisible();
    await matMang(context, false);

    // Có mạng: học bộ, chấm hai thẻ, về trang bộ
    await page.goto(`/app/hoc?chu-de=bo-${id}`);
    await expect(page.getByText('1/2', { exact: true })).toBeVisible();
    await expect(page.getByText(DANG_OFFLINE)).toHaveCount(0);
    await chamTot(page, 1, 2);
    await chamTot(page, 2, 2);
    await page.getByRole('link', { name: 'Về bộ thẻ' }).click();
    await expect(page).toHaveURL(new RegExp(`${trangBo}$`));
    await expect(page.getByRole('heading', { level: 1, name: 'Bánh mì của tôi' })).toBeVisible();

    expect(loi).toEqual([]);
});
