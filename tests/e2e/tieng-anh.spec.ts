import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';
import { toiPhan } from './tungCau';

// G3 tuần 2, mục tự kiểm 6 (tuần 3 thêm bản dịch máy của bài ngữ pháp): tài khoản giao diện tiếng Anh (NguoiHocThuSeeder, tài khoản 19), hai cỡ màn hình.
// Năm màn không còn chữ Việt ở phần khung (điều hướng, tiêu đề, nút), không tràn ngang, đạt WCAG 2.2 AA sáng và tối.
// Trang đăng nhập: có cookie ngon_ngu=en là tiếng Anh, bấm "Tiếng Việt" thì đổi (máy chủ test để mặc định tiếng Việt).

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 120_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
// Chữ chỉ tiếng Việt mới có (không có trong tiếng Anh, tiếng Đức)
const CHU_VIET = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;

function ghiLoi(page: Page) {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
    });
    return errors;
}

/**
 * Chữ của phần khung: điều hướng, tiêu đề h1–h2, tên nút; bỏ phần nội dung có lang="vi" hoặc lang="de" và nhãn từ trên ảnh hôm nay
 * (ảnh của ngày bốc ngẫu nhiên trong hai ảnh mẫu, ảnh thứ hai cố ý chỉ có nghĩa tiếng Việt).
 */
const chuKhung = (page: Page) =>
    page.evaluate(() => {
        const ngoaiNoiDung = (e: Element) => !e.closest('[lang="vi"], [lang="de"], [data-anh-ngay]');
        const ds = [...document.querySelectorAll('nav a, nav button, h1, h2, button')].filter(ngoaiNoiDung);
        return ds.map((e) => (e.getAttribute('aria-label') ?? e.textContent ?? '').trim()).filter(Boolean);
    });

async function kiem(page: Page, info: TestInfo, ten: string) {
    await expect(page.locator('h1').first()).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    const viet = (await chuKhung(page)).filter((c) => CHU_VIET.test(c));
    expect(viet, `chữ Việt ở phần khung của ${ten}`).toEqual([]);
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    for (const theme of ['light', 'dark'] as const) {
        await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`), `${ten} (${theme})`).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `tràn ngang ở ${ten} (${theme})`).toBeLessThanOrEqual(0);
    }
    await page.evaluate(() => (document.documentElement.dataset.theme = 'light'));
    await chupDu(page, info, `tieng-anh-${ten}`);
}

test('tài khoản tiếng Anh: Hôm nay, Chủ đề, bài ngữ pháp, Bài tập, Cài đặt bằng tiếng Anh', async ({ page }, info) => {
    const errors = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 19));

    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeVisible();
    await kiem(page, info, 'hom-nay');

    await page.goto('/app/chu-de');
    await expect(page.getByRole('heading', { level: 1, name: 'Topics' })).toBeVisible();
    await kiem(page, info, 'chu-de');

    // Bài ngữ pháp (G3 tuần 3, NoiDungThuSeeder::taoBanDich): khối recap có bản máy chưa duyệt, tiêu đề "Ví dụ" đã duyệt
    // ("Examples"), "Bảng mạo từ" và ba ô bảng chưa dịch (lang="vi"). Bấm xem bản gốc thì cả bài tiếng Việt, rồi bấm về.
    await page.goto('/app/ngu-phap/g-A1-22');
    await expect(page.getByText('Machine translation, not yet reviewed.')).toBeVisible();
    await expect(page.getByText('Only available in Vietnamese for now.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Examples' })).toBeVisible();
    // Máy tính mỗi lúc một hai phần: bấm sang phần kế (tungCau.ts)
    await toiPhan(page, page.getByRole('heading', { name: 'Bảng mạo từ' }));
    await expect(page.getByRole('heading', { name: 'Bảng mạo từ' })).toHaveAttribute('lang', 'vi');
    await toiPhan(page, page.getByText('Always learn a noun together with its article', { exact: false }));
    await expect(page.locator('article')).not.toHaveAttribute('lang', 'vi');
    await kiem(page, info, 'ngu-phap');

    await page.getByRole('button', { name: 'Show original (Vietnamese)' }).click();
    await expect(page.getByText('Showing the original in Vietnamese.')).toBeVisible();
    await expect(page.locator('article')).toHaveAttribute('lang', 'vi');
    await expect(page.getByText('Học danh từ luôn kèm mạo từ', { exact: false })).toBeVisible();
    await expect(page.getByText('Only available in Vietnamese for now.')).toBeHidden();
    await page.getByRole('button', { name: 'Show translation' }).click();
    await expect(page.getByText('Machine translation, not yet reviewed.')).toBeVisible();
    await expect(page.locator('article')).not.toHaveAttribute('lang', 'vi');

    await page.goto('/app/bai-tap');
    await expect(page.getByRole('heading', { level: 1, name: 'Skills' })).toBeVisible();
    await kiem(page, info, 'bai-tap');

    await page.goto('/app/cai-dat');
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    await kiem(page, info, 'cai-dat-nhom');
    await page.goto('/app/cai-dat/hien-thi');
    await expect(page.getByRole('group', { name: 'Interface language' })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'English' })).toBeChecked();
    await kiem(page, info, 'cai-dat');

    expect(errors).toEqual([]);
});

test('trang đăng nhập: cookie ngon_ngu=en thì tiếng Anh; bấm "Tiếng Việt" thì đổi sang tiếng Việt và ghi cookie', async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: 'ngon_ngu', value: 'en', url: baseURL ?? 'http://127.0.0.1:8002' }]);
    await page.goto('/dang-nhap');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    const doi = page.getByRole('navigation', { name: 'Language' });
    await expect(doi.getByRole('button', { name: 'English' })).toHaveAttribute('aria-current', 'true');

    await doi.getByRole('button', { name: 'Tiếng Việt' }).click();
    await expect(page).toHaveURL(/\/dang-nhap$/);
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
    await expect(page.getByRole('button', { name: 'Đăng nhập' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Ngôn ngữ' }).getByRole('button', { name: 'Tiếng Việt' })).toHaveAttribute('aria-current', 'true');
    expect((await context.cookies()).find((c) => c.name === 'ngon_ngu')?.value).toBe('vi');
});
