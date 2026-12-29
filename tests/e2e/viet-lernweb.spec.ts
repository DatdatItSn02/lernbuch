import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// Đức–Anh đợt 5 (docs/viec-de-en-dot-5.md mục 8): đề viết nhập từ mẫu tests/fixtures/lernweb/schreiben (nhập ở .github/scripts/web-checks.sh),
// hai cỡ màn hình, tài khoản 41 (NguoiHocThuSeeder: xoá bài viết đã nộp mỗi lần chạy). Danh sách có kiểu đề và khoảng số từ, đề biểu mẫu
// chấm ngay không dùng AI, đề viết lại câu xem mẫu, tự kiểm. Đạt WCAG 2.2 AA hai nền, không tràn ngang, không lỗi console.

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
    await chupDu(page, info, `viet-lernweb-${ten}`);
}

test('đề viết nhập: danh sách, biểu mẫu chấm ngay, viết lại câu tự kiểm', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 41));

    await page.goto('/app/viet?cap=B1');
    await expect(page.getByRole('link', { name: /^Forum: Sport/ })).toContainText('B1 · 60–80 từ');
    await page.goto('/app/viet');
    const form = page.getByRole('link', { name: /^Anmeldung Sprachkurs/ });
    await expect(form).toContainText('A1 · Điền biểu mẫu');
    await kiem(page, info, 'danh-sach');

    // Biểu mẫu: một ô sai, máy chủ chấm ngay
    await form.click();
    await expect(page.getByRole('heading', { level: 1, name: 'Anmeldung Sprachkurs' })).toBeVisible();
    await expect(page.getByText('Điền biểu mẫu', { exact: true })).toBeVisible();
    await page.getByRole('textbox', { name: 'Vorname' }).fill('Peter');
    await page.getByRole('textbox', { name: 'Familienname' }).fill('Lang');
    await page.getByRole('textbox', { name: 'Geburtsdatum' }).fill('05.03.1990');
    await page.getByRole('textbox', { name: 'Telefonnummer' }).fill('030 12345');
    await kiem(page, info, 'bieu-mau');
    await page.getByRole('textbox', { name: 'Wohnort' }).fill('Köln');
    await page.getByRole('button', { name: 'Nộp biểu mẫu' }).click();
    await expect(page.getByRole('heading', { name: 'Tổng điểm: 4/5' })).toBeVisible();
    await expect(page.getByText('Đáp án: Bonn')).toBeVisible();
    await kiem(page, info, 'bieu-mau-kq');

    // Viết lại câu
    await page.goto('/app/viet');
    await page.getByRole('link', { name: /^Umformung: Alltag/ }).click();
    await page.getByRole('textbox', { name: 'Câu viết lại 1' }).fill('Er kam mit Verspätung.');
    await page.getByRole('textbox', { name: 'Câu viết lại 2' }).fill('Sie hat mir geholfen.');
    await page.getByRole('button', { name: 'Xem mẫu và tự chấm' }).click();
    await expect(page.getByText('Sie hat mir Hilfe geleistet.')).toBeVisible();
    await page.getByRole('checkbox', { name: 'Same meaning' }).first().check();
    await page.getByRole('checkbox', { name: 'Correct form' }).first().check();
    await kiem(page, info, 'viet-lai');
    await page.getByRole('button', { name: 'Lưu kết quả' }).click();
    await expect(page.getByRole('heading', { name: 'Tổng điểm: 2/4' })).toBeVisible();
    await expect(page.getByText(/chưa có từ bắt buộc/)).toBeVisible();
    await kiem(page, info, 'viet-lai-kq');

    expect(loi).toEqual([]);
});
