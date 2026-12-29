import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, dongMuc, emailHoc } from './phien';

// G5 tuần 6, mục tự kiểm 11 trên trình duyệt thật, hai cỡ màn hình, tài khoản 30 (AI dùng được ngay, gói Premium; NguoiHocThuSeeder
// xoá bài viết mỗi lần chạy; đề mẫu ở NoiDungThuSeeder::deVietMau; AI giả): từ Bài tập vào Bài viết; lọc A2; mở đề A1, gõ bài,
// Ctrl+Enter nộp (16/20, một lỗi); sửa có "deshalb", nộp lại (20/20, bảng so sánh, chữ đã đổi); xem lại lần 1; tải lại trang còn
// bài lần hai; danh sách có "2 lần nộp". Hai màn đạt WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console, không vi phạm CSP.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 150_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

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
    await chupDu(page, info, `g5-tuan6-${ten}`);
}

const BAI_1 = 'Liebe Lena, ich habe am Samstag Geburtstag und mache eine Party. Kommst du? Viele Grüße, Anna';
const THEM = ' Deshalb lade ich dich ein.';

test('vào Bài viết từ Bài tập; lọc A2; nộp bằng Ctrl+Enter, sửa rồi nộp lại, so sánh hai lần; nháp và lịch sử', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await page.addInitScript(() => {
        (window as unknown as { __csp: string[] }).__csp = [];
        document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await dangNhap(page, emailHoc(info.project.name, 30));

    // Bài tập → Bài viết
    await page.goto('/app/bai-tap');
    await page.getByRole('navigation', { name: 'Cách luyện' }).getByRole('link', { name: /^Schreiben Viết/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Bài viết' })).toBeVisible();
    const deA1 = page.getByRole('link', { name: /^E-Mail: Einladung zum Geburtstag/ });
    await expect(deA1).toHaveAttribute('title', 'A1 · Khoảng 30 từ');
    await expect(dongMuc(page, /^E-Mail: Einladung zum Geburtstag/).locator('[data-ket-qua]')).toHaveCount(0);
    await kiem(page, info, 'danh-sach');
    // Đợt 27i: đổi trình độ trong phiếu, về lại A1 thì địa chỉ không còn tham số
    const doiCap = async (cu: string, moi: RegExp) => {
        await page.getByRole('button', { name: `${cu}, đổi trình độ` }).click();
        await page.getByRole('dialog', { name: 'Trình độ' }).getByRole('button', { name: moi }).click();
        await expect(page.getByRole('dialog')).toHaveCount(0);
    };
    await doiCap('A1', /^A2/);
    await expect(page.getByRole('link', { name: /^E-Mail: Einladung zum Geburtstag/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /^Meine Wohnung/ })).toBeVisible();
    await doiCap('A2', /^A1/);
    await expect(page).toHaveURL(/\/app\/viet$/);

    // Lần 1: gõ bằng bàn phím, Ctrl+Enter
    await page.getByRole('link', { name: /^E-Mail: Einladung zum Geburtstag/ }).click();
    const o = page.getByLabel('Bài viết của bạn');
    await o.click();
    await page.keyboard.type(BAI_1);
    await page.keyboard.press('Control+Enter');
    await expect(page.getByRole('heading', { name: 'Kết quả lần 1' })).toBeFocused();
    await expect(page.getByLabel('Tổng điểm: 16/20')).toBeVisible();
    await expect(page.getByText('ich bin gegangen')).toBeVisible();

    // Lần 2: thêm "deshalb" (29/12: bài viết và kết quả là hai mặt)
    await page.getByRole('button', { name: 'Bài viết của bạn', exact: true }).click();
    await o.press('End');
    await o.press('Control+End');
    await page.keyboard.type(THEM);
    await page.getByRole('button', { name: 'Nộp lại' }).click();
    await expect(page.getByRole('heading', { name: 'Kết quả lần 2' })).toBeVisible();
    await expect(page.getByLabel('Tổng điểm: 20/20')).toBeVisible();
    await page.getByText('So với lần 1', { exact: true }).click();
    await expect(page.getByText('tăng 1').first()).toBeVisible();
    await expect(page.locator('ins').filter({ hasText: 'Deshalb' })).toBeVisible();
    await kiem(page, info, 'bai');

    // Xem lại lần 1
    await page.getByRole('button', { name: /^Lần 1 · 16\/20/ }).click();
    await expect(page.getByRole('heading', { name: 'Kết quả lần 1' })).toBeVisible();
    await expect(page.getByLabel('Tổng điểm: 16/20')).toBeVisible();

    // Tải lại: ô viết còn bài lần hai
    await page.reload();
    await expect(page.getByLabel('Bài viết của bạn')).toHaveValue(BAI_1 + THEM);

    await page.getByRole('link', { name: 'Về danh sách đề viết' }).first().click();
    await expect(dongMuc(page, /^E-Mail: Einladung zum Geburtstag/).locator('[data-ket-qua]')).toHaveText('20/20');

    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
    expect(loi).toEqual([]);
});
