import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// Cổng mở bán (docs/viec-cong-mo-ban.md 1.8), mục tự kiểm 10 trên trình duyệt thật, hai cỡ màn hình, tài khoản 37
// (NguoiHocThuSeeder dọn đơn, gói mua của nó mỗi lần chạy). Máy thử mở bán gói 1 tháng 99.000 đ (NoiDungThuSeeder).
// Dải báo trước và câu beta có ngày: thay câu trả lời GET toi, GET goi (page.route) để có open_access_until.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 120_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const TAT = 1799946000; // 00:00 giờ Việt Nam ngày 15/01/2027

function ghiLoi(page: Page) {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(String(e)));
    page.on('console', (m) => {
        if (m.type() === 'error' || /Content Security Policy|Refused to/i.test(m.text())) loi.push(m.text());
    });
    return loi;
}

async function kiem(page: Page, info: TestInfo, ten: string, coTheme = true) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    for (const theme of coTheme ? (['light', 'dark'] as const) : (['light'] as const)) {
        await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(
            violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`),
            `${ten} (${theme})`,
        ).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `tràn ngang ở ${ten} (${theme})`).toBeLessThanOrEqual(0);
    }
    await page.evaluate(() => (document.documentElement.dataset.theme = 'light'));
    await chupDu(page, info, `cong-mo-ban-${ten}`);
}

/** GET toi, GET goi: lấy câu trả lời thật rồi thêm ngày tắt vào gói (công tắc bật). */
async function giaNgayTat(page: Page) {
    for (const duong of ['**/api/v1/toi', '**/api/v1/goi']) {
        await page.route(duong, async (r) => {
            if (r.request().method() !== 'GET') return r.fallback();
            const res = await r.fetch();
            const body = (await res.json()) as { data: { plan: Record<string, unknown> } };
            body.data.plan = { ...body.data.plan, open_access: true, open_access_until: TAT };
            await r.fulfill({ response: res, json: body });
        });
    }
}

// Làm lại 27/12/2026 (docs/viec-trang-cong-khai.md): hai gói cạnh nhau, một nút chính, bảng đủ gập lại, không ghi người bán
test('bảng giá công khai hai tiếng: hai gói, giá 99.000 đ, một nút chính, bảng 12 mục gập lại; đạt axe, không tràn ngang', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await page.goto('/vi/preise');
    await expect(page.getByRole('heading', { level: 1, name: 'Bắt đầu miễn phí, nâng cấp khi bạn muốn' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(['Miễn phí', 'Premium']);
    const prem = page.getByRole('region', { name: 'Premium' });
    await expect(prem.getByText('99.000 đ', { exact: true })).toBeVisible();
    await expect(prem.getByText('/ tháng')).toBeVisible();
    await expect(prem.getByRole('link', { name: 'Mua Premium' })).toHaveAttribute('href', /\/app\/goi$/);
    await expect(page.getByRole('region', { name: 'Miễn phí' }).getByRole('link', { name: /^(Học miễn phí|Tạo tài khoản|Đăng nhập)$/ })).toBeVisible();
    // Đúng một nút cam trên cả trang
    const cam = await page.evaluate(() => {
        const mau = getComputedStyle(document.querySelector('.lb-ck-nut-chinh')!).backgroundColor;
        return [...document.querySelectorAll('a, button')].filter((a) => a.checkVisibility() && getComputedStyle(a).backgroundColor === mau).length;
    });
    expect(cam).toBe(1);
    await expect(page.getByText(/Người bán|Seller/)).toHaveCount(0);

    const bang = page.getByRole('table');
    await expect(bang).toBeHidden();
    await page.getByText('Xem bảng so sánh đầy đủ').click();
    // 12 mục và hai tên nhóm (Học, Số lượt mỗi ngày)
    await expect(bang.getByRole('rowheader')).toHaveCount(14);
    await expect(page.getByRole('link', { name: 'Xem Điều khoản' })).toBeVisible();
    await kiem(page, info, 'gia-vi', false);

    await page.goto('/en/preise');
    await expect(page.getByRole('heading', { level: 1, name: 'Start for free. Upgrade when you\'re ready.' })).toBeVisible();
    await page.getByText('See the full comparison').click();
    await expect(page.getByRole('table').getByRole('rowheader')).toHaveCount(14);
    await expect(page.getByRole('region', { name: 'Premium' }).getByText('99.000 VND', { exact: true })).toBeVisible();
    await kiem(page, info, 'gia-en', false);
    await page.setViewportSize({ width: 320, height: 720 });
    await kiem(page, info, 'gia-en-320', false);
    expect(loi).toEqual([]);
});

test('dải báo trước ở Hôm nay: có ngày, link Xem gói; Đóng rồi tải lại vẫn đóng; màn Gói có câu beta có ngày và câu đồng ý mua', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 37));
    await giaNgayTat(page);

    await page.goto('/app/hom-nay');
    const cau = page.getByText(/Từ ngày 15 tháng 1, 2027, một số bài và chức năng sẽ thuộc gói Premium/);
    await expect(cau).toBeVisible();
    await kiem(page, info, 'dai-bao-truoc');
    await page.getByRole('button', { name: 'Đóng' }).click();
    await expect(cau).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText(/một số bài và chức năng sẽ thuộc gói Premium/)).toHaveCount(0);

    await page.goto('/app/goi');
    await expect(page.getByText(/Miễn phí đến hết ngày 14 tháng 1, 2027\./)).toBeVisible();
    const dongY = page.getByText(/Khi bấm Mua, bạn đồng ý với/);
    await expect(dongY).toBeVisible();
    await expect(dongY.getByRole('link', { name: 'Điều khoản' })).toHaveAttribute('target', '_blank');
    await kiem(page, info, 'goi');
    expect(loi).toEqual([]);
});
