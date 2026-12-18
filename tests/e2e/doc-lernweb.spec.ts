import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// Đức–Anh đợt 4 (docs/viec-de-en-dot-4.md mục 6): bài đọc nhập từ mẫu tests/fixtures/lernweb/lesen (nhập ở .github/scripts/web-checks.sh),
// hai cỡ màn hình, tài khoản 40 (NguoiHocThuSeeder: xoá tiến độ đọc mỗi lần chạy). Mục tiêu, tiêu đề phụ, bảng từ, trả lời đủ sáu
// dạng, nộp, "Xem trong bài" tô sáng, câu mở xem bài mẫu. Đạt WCAG 2.2 AA hai nền, không tràn ngang, không lỗi console.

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
    await chupDu(page, info, `doc-lernweb-${ten}`);
}

test('bài đọc nhập: mục tiêu, bảng từ, sáu dạng câu, nộp, xem trong bài, câu mở', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 40));

    await page.goto('/app/doc');
    await page.getByRole('link', { name: /Ein Tag am See/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Ein Tag am See' })).toBeVisible();
    await expect(page.getByText(/Understand a short story/)).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Am See' })).toBeVisible();
    await page.getByText('Từ của bài (6)').click();
    await expect(page.getByRole('cell', { name: 'bicycle' })).toBeVisible();
    await kiem(page, info, 'bai');

    const cau = (ten: RegExp) => page.getByRole('group', { name: ten });
    await cau(/Mia fährt mit dem Fahrrad/).getByRole('radio', { name: 'Đúng' }).check();
    await cau(/einen blauen Ball/).getByRole('radio', { name: 'Sai' }).check();
    await cau(/eine Schwester/).getByRole('radio', { name: 'Không có trong bài' }).check();
    await cau(/Wen trifft Mia/).getByRole('radio', { name: 'Tom' }).check();
    await page.getByRole('combobox', { name: /^Mia/ }).selectOption('wohnt in einer Stadt');
    await page.getByRole('combobox', { name: /^Tom/ }).selectOption('hat einen Ball');
    await page.getByRole('combobox', { name: /^Am Abend/ }).selectOption('ist Mia müde');
    await page.getByRole('textbox', { name: 'Từ cần điền' }).nth(0).fill('2');
    await page.getByRole('textbox', { name: 'Từ cần điền' }).nth(1).fill('Wasser.');
    await page.getByRole('radio', { name: 'lake' }).check();
    await page.getByRole('radio', { name: 'jemanden sehen und sprechen' }).check();
    await expect(page.getByText(/chưa trả lời/)).toHaveCount(0);

    await page.getByRole('button', { name: 'Nộp bài' }).click();
    await expect(page.getByText(/^Bạn đúng \d+\/10 câu\.$/)).toBeVisible();
    await expect(page.getByText('The story does not mention a sister.')).toBeVisible();

    await page.getByRole('button', { name: 'Xem trong bài' }).first().click();
    await expect(page.locator('[data-sang]').first()).toBeVisible();

    const mo = page.getByRole('region', { name: 'Câu hỏi mở' });
    await mo.getByRole('textbox', { name: 'Câu trả lời của bạn' }).fill('Am Samstag lese ich.');
    await mo.getByRole('button', { name: 'Xem bài mẫu' }).click();
    await expect(mo.getByText('Am Samstag fahre ich gern Rad.')).toBeVisible();
    await kiem(page, info, 'ket-qua');

    expect(loi).toEqual([]);
});
