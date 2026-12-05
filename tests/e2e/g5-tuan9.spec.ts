import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// G5 tuần 9, mục tự kiểm 12 trên trình duyệt thật, hai cỡ màn hình, tài khoản 33 (AI dùng được ngay; NguoiHocThuSeeder xoá bài
// ngữ pháp đã đọc, tiến độ đọc và đặt lại nhánh mỗi lần chạy). Lộ trình mẫu ở NoiDungThuSeeder::loTrinhMau: A1-M01 có bảy
// mục, A1-M04 hai mục; A1-M02 nháp và A2-M01 không có mục thì người học không thấy. Hai màn mới đạt WCAG 2.2 AA ở hai nền,
// không tràn ngang, không lỗi console, không vi phạm CSP.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 120_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const M01 = 'Thông tin cá nhân và giới thiệu';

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
    await chupDu(page, info, `g5-tuan9-${ten}`);
}

async function veModule(page: Page, dong: string) {
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: M01 })).toBeVisible();
    await expect(page.getByText(`A1 · ${dong}`)).toBeVisible();
}

test('Hôm nay → module → đánh dấu đã đọc hai mục → phần trăm tăng → bản đồ, bảng kỹ năng, đổi nhánh', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await page.addInitScript(() => {
        (window as unknown as { __csp: string[] }).__csp = [];
        document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await dangNhap(page, emailHoc(info.project.name, 33));

    await page.goto('/app/hom-nay');
    await page.getByRole('link', { name: `Lộ trình học (0%): tiếp theo là ${M01}.` }).click();
    await expect(page.getByRole('heading', { level: 1, name: M01 })).toBeVisible();
    await expect(page.getByText('A1 · 0/7 mục · 0%')).toBeVisible();
    const muc = page.getByRole('region', { name: 'Nội dung của module' }).getByRole('listitem');
    await expect(muc).toHaveCount(7);
    await kiem(page, info, 'module');

    // Ngữ pháp
    await muc.nth(0).getByRole('link').click();
    await page.getByRole('button', { name: 'Đánh dấu đã đọc' }).click();
    await expect(page.getByRole('button', { name: 'Bỏ đánh dấu đã đọc' })).toBeVisible();
    await veModule(page, '1/7 mục · 14%');
    await expect(muc.nth(0).getByText('Xong')).toBeVisible();

    // Đọc
    await muc.nth(2).getByRole('link').click();
    await page.getByRole('button', { name: 'Đánh dấu đã đọc' }).click();
    await expect(page.getByRole('button', { name: 'Đã đọc (bấm để bỏ)' })).toBeVisible();
    await veModule(page, '2/7 mục · 29%');

    await page.getByRole('link', { name: 'Về lộ trình' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Lộ trình học' })).toBeVisible();
    const capA1 = page.getByRole('region', { name: /^A1 · / });
    await expect(capA1.getByRole('listitem')).toHaveCount(2);
    await expect(page.getByText('Gia đình, các mối quan hệ và ngoại hình')).toHaveCount(0);
    await expect(page.getByText('Du lịch và phương tiện đi lại')).toHaveCount(0);
    const kn = page.getByRole('table', { name: 'Theo kỹ năng' });
    await expect(kn.getByRole('row', { name: /Ngữ pháp/ })).toContainText('Nội dung A1');
    await expect(kn.getByRole('row', { name: /Ngữ pháp/ })).toContainText('1/2');
    await kiem(page, info, 'lo-trinh');

    const chon = page.getByLabel('Nhánh');
    await chon.selectOption({ label: 'Luyện thi (1 module)' });
    await expect(capA1.getByRole('listitem')).toHaveCount(1);
    await expect(capA1.getByText('2/7 mục · 29%')).toBeVisible();
    await chon.selectOption({ label: 'Tiếng Đức tổng quát (2 module)' });
    await expect(capA1.getByRole('listitem')).toHaveCount(2);
    await expect(capA1.getByText('2/7 mục · 29%')).toBeVisible();

    const banDo = await page.request.get('/api/v1/lo-trinh');
    expect(banDo.ok()).toBe(true);
    const ma = ((await banDo.json()) as { data: { levels: { modules: { code: string }[] }[] } }).data.levels.flatMap((c) => c.modules.map((m) => m.code));
    expect(ma).toEqual(['A1-M01', 'A1-M04']);

    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
    expect(loi).toEqual([]);
});
