import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, dongMuc, emailHoc } from './phien';

// G5 tuần 7, mục tự kiểm 11 trên trình duyệt thật, hai cỡ màn hình, tài khoản 31 (AI dùng được ngay, gói Premium; NguoiHocThuSeeder
// xoá lượt nói mỗi lần chạy; đề mẫu ở NoiDungThuSeeder::deNoiMau). Micro giả của Chromium (tiếng bíp), bộ chấm giả ở máy chủ
// (PRON_DRIVER=fake: ghi dưới 4 giây ra một câu, từ 4 giây ra thêm câu có "weil"), AI giả. Hai màn đạt WCAG 2.2 AA ở hai nền,
// không tràn ngang, không lỗi console, không vi phạm CSP.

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
    await chupDu(page, info, `g5-tuan7-${ten}`);
}

test('vào Bài nói từ Bài tập; nói 2 giây rồi nộp bằng bàn phím; nói lại 5 giây; xem lại lượt 1; danh sách có 2 lượt', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await page.addInitScript(() => {
        (window as unknown as { __csp: string[] }).__csp = [];
        document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await dangNhap(page, emailHoc(info.project.name, 31));

    // Bài tập → Bài nói
    await page.goto('/app/bai-tap');
    await page.getByRole('navigation', { name: 'Cách luyện' }).getByRole('link', { name: /^Sprechen Nói/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Bài nói' })).toBeVisible();
    const deA1 = page.getByRole('link', { name: /^Sich vorstellen/ });
    await expect(deA1).toHaveAttribute('title', 'A1 · Tối đa 30 giây');
    await expect(dongMuc(page, /^Sich vorstellen/).locator('[data-ket-qua]')).toHaveCount(0);
    await kiem(page, info, 'danh-sach');

    // Lượt 1: khoảng 2 giây
    await deA1.click();
    await page.getByRole('button', { name: 'Bắt đầu nói' }).press('Enter');
    const dung = page.getByRole('button', { name: 'Dừng và nộp' });
    await expect(dung).toBeFocused();
    await expect(page.getByText(/Đang ghi 2\/30 giây/)).toBeVisible({ timeout: 5000 });
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Kết quả lượt 1' })).toBeFocused({ timeout: 15_000 });
    await expect(page.getByText('Điểm tổng: 78/100')).toBeVisible();
    await expect(page.getByText('Ich heiße Anna und ich komme aus Vietnam.', { exact: true }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ba cách trả lời' })).toBeVisible();
    await expect(page.getByText('Mein Name ist Anna und ich stamme aus Vietnam.')).toBeVisible();

    // Lượt 2: khoảng 5 giây, có "weil"
    await page.getByRole('button', { name: 'Nói lại' }).click();
    await expect(page.getByText(/Đang ghi 5\/30 giây/)).toBeVisible({ timeout: 8000 });
    // 25/12: khối ghi âm có dải sóng 44 cột, cột cao lên theo tiếng của micro (micro giả của Chrome kêu bíp từng nhịp).
    // Kiểm ở lượt này vì bộ chấm giả đổi lời chép khi bản ghi từ 4 giây: lượt 1 phải dừng ngay.
    const cot = page.locator('[data-khoi-ghi] [data-song] i');
    await expect(cot).toHaveCount(44);
    await expect.poll(async () => Math.max(...(await cot.evaluateAll((ds) => ds.map((e) => parseFloat((e as HTMLElement).style.height))))), { timeout: 5000 }).toBeGreaterThan(6);
    await chupDu(page, info, 'noi-dang-ghi', false);
    await page.getByRole('button', { name: 'Dừng và nộp' }).click();
    await expect(page.getByRole('heading', { name: 'Kết quả lượt 2' })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText('Điểm tổng: 90/100')).toBeVisible();
    await kiem(page, info, 'bai');

    // Xem lại lượt 1
    await page.getByRole('button', { name: /^Lượt 1 · 78\/100/ }).click();
    await expect(page.getByText('Điểm tổng: 78/100')).toBeVisible();

    await page.getByRole('link', { name: 'Về danh sách đề nói' }).first().click();
    await expect(dongMuc(page, /^Sich vorstellen/).locator('[data-ket-qua]')).toHaveText('90/100');

    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
    expect(loi).toEqual([]);
});
