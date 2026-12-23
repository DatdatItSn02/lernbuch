import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// Đức–Anh đợt 3 (docs/viec-de-en-dot-3.md mục 5): màn Khoá học trên mẫu tests/fixtures/lernweb (nhập ở .github/scripts/web-checks.sh),
// hai cỡ màn hình, tài khoản 39 (NguoiHocThuSeeder: xoá tiến độ khối mỗi lần chạy). Lọc tuyến, đánh dấu khối, làm một bộ thì
// khối thành đã xong, dòng Học tiếp ở Hôm nay. Trang phần đạt WCAG 2.2 AA hai nền, không tràn ngang, không lỗi console.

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
    await chupDu(page, info, `khoa-hoc-${ten}`);
}

test('danh sách, lọc tuyến, đánh dấu khối, làm bộ thì khối xong, Học tiếp ở Hôm nay', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 39));

    await page.goto('/app/khoa-hoc');
    await expect(page.getByRole('heading', { level: 1, name: 'Lộ trình học' })).toBeVisible();
    // Lộ trình học đợt 1: tài khoản chưa học gì được hỏi trình độ trước
    await page.getByRole('button', { name: 'Bắt đầu học' }).click();
    // Lộ trình học đợt 1c: chương Học tiếp là thẻ "Bạn đang ở đây", các chương khác là dòng trên đường đi
    await expect(page.getByText('Bạn đang ở đây · chương 1')).toBeVisible();
    await expect(page.getByRole('link', { name: /Dinge um uns/ })).toBeVisible();
    await kiem(page, info, 'danh-sach');

    await page.getByText('Lọc theo chủ đề').click();
    await page.getByRole('combobox', { name: 'Chủ đề' }).selectOption('R01');
    await expect(page.getByRole('link', { name: /Dinge um uns/ })).toHaveCount(0);
    await page.getByRole('link', { name: 'Xem chương' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Hallo!' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: /Học bài mới/ })).toBeVisible();
    await kiem(page, info, 'chuong');
    await page.getByRole('link', { name: /^Học tiếp: bước 1/ }).click();
    // Lộ trình học đợt 2: Học tiếp vào trình học từng bước; trang cả bài qua link Xem cả bài
    await expect(page).toHaveURL(/\/hoc$/);
    await page.getByRole('link', { name: 'Xem cả bài' }).click();
    const lernziele = page.getByRole('region', { name: /Lernziele/ });
    await expect(lernziele).toBeVisible();
    await kiem(page, info, 'phan');

    await lernziele.getByRole('button', { name: 'Đánh dấu xong' }).click();
    await expect(lernziele.getByRole('button', { name: 'Đã xong' })).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(page.getByRole('region', { name: /Lernziele/ }).getByRole('button', { name: 'Đã xong' })).toBeVisible();

    // Phần Aussprache: một câu trắc nghiệm; nộp lượt thì khối thành đã xong
    await page.goto('/app/khoa-hoc/K01/S03');
    const khoi = page.getByRole('region', { name: /Übungen/ });
    await expect(khoi.getByRole('button', { name: 'Đánh dấu xong' })).toBeVisible();
    await khoi.getByRole('link', { name: 'Làm bài (1 câu)' }).click();
    await page.getByRole('group', { name: 'Các đáp án' }).getByRole('button', { name: /Tag/ }).click();
    const nop = page.waitForResponse((r) => r.url().includes('/api/v1/bai-tap/ket-qua') && r.ok());
    await page.keyboard.press('Enter');
    await nop;
    await page.goto('/app/khoa-hoc/K01/S03');
    await expect(page.getByRole('region', { name: /Übungen/ }).getByRole('button', { name: 'Đã xong' })).toBeVisible();

    // Lộ trình học đợt 5, giao diện L đợt 27: bài học tiếp là khối việc thứ nhất của Hôm nay, ghi bài thứ mấy của chương
    await page.goto('/app/hom-nay');
    const baiMoi = page.getByRole('region', { name: 'Học bài mới' });
    await expect(baiMoi.getByText(/^Chương 1 · bài \d+ trên \d+$/)).toBeVisible();
    await expect(baiMoi.getByRole('img', { name: /^Đã xong \d+ trên \d+ bài của chương$/ })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Ôn thẻ từ' })).toBeVisible();
    await baiMoi.getByRole('link', { name: 'Vào bài học' }).click();
    await expect(page).toHaveURL(/\/app\/khoa-hoc\/K01\/S\d{2}\/hoc$/);

    expect(loi).toEqual([]);
});
