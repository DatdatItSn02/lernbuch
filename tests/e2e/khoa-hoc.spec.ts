import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';
import { toiPhan } from './tungCau';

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

test('danh sách, đánh dấu khối, làm bộ thì khối xong, Học tiếp ở Hôm nay', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 39));

    await page.goto('/app/khoa-hoc');
    // Lộ trình học đợt 1: tài khoản chưa học gì được hỏi trình độ trước
    await page.getByRole('button', { name: 'Bắt đầu học' }).click();
    // Giao diện L đợt 27: mỗi chương một dòng, chỉ tên tiếng Đức; bỏ lọc theo chủ đề
    await expect(page.getByRole('link', { name: 'Học tiếp', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: /Dinge um uns/ })).toBeVisible();
    await expect(page.getByText('Lọc theo chủ đề')).toHaveCount(0);
    await kiem(page, info, 'danh-sach');
    await page.getByRole('link', { name: /^Chương 1: Hallo!/ }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Hallo!' })).toBeVisible();
    // 30/12: ngữ pháp là một phần gập, bấm tên thì mở
    const np = page.locator('details').filter({ has: page.getByRole('heading', { name: 'Ngữ pháp' }) });
    await expect(np.getByRole('listitem').first()).toBeHidden();
    await np.locator('summary').click();
    await expect(np.getByRole('listitem').first()).toBeVisible();
    await kiem(page, info, 'chuong');
    await page.locator('[data-chuong]').getByRole('link', { name: 'Bắt đầu bài 1' }).first().click();
    // Lộ trình học đợt 2: Học tiếp vào trình học từng bước. 29/12: trong bài không còn link sang trang cả bài; trang đó vẫn mở được bằng địa chỉ
    await expect(page).toHaveURL(/\/hoc$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Xem cả bài trên một trang' })).toHaveCount(0);
    await page.goto('/app/khoa-hoc/K01/S01');
    const mucTieu = page.getByRole('region', { name: 'Mục tiêu' });
    await expect(mucTieu).toBeVisible();
    await kiem(page, info, 'phan');

    await mucTieu.getByRole('button', { name: 'Đánh dấu xong' }).click();
    await expect(mucTieu.getByRole('button', { name: 'Đã xong' })).toHaveAttribute('aria-pressed', 'true');
    await page.reload();
    await expect(page.getByRole('region', { name: 'Mục tiêu' }).getByRole('button', { name: 'Đã xong' })).toBeVisible();

    // Phần Aussprache: một câu trắc nghiệm; nộp lượt thì khối thành đã xong
    await page.goto('/app/khoa-hoc/K01/S03');
    const khoi = page.getByRole('region', { name: 'Bài tập' });
    await expect(khoi.getByRole('button', { name: 'Đánh dấu xong' })).toBeVisible();
    await khoi.getByRole('link', { name: 'Làm bài (1 câu)' }).click();
    await page.getByRole('group', { name: 'Các đáp án' }).getByRole('button', { name: /Tag/ }).click();
    const nop = page.waitForResponse((r) => r.url().includes('/api/v1/bai-tap/ket-qua') && r.ok());
    await page.keyboard.press('Enter');
    await nop;
    await page.goto('/app/khoa-hoc/K01/S03');
    await expect(page.getByRole('region', { name: 'Bài tập' }).getByRole('button', { name: 'Đã xong' })).toBeVisible();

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

// Giao diện L đợt 27d: bài ngữ pháp của khoá học (tên bài học làm tiêu đề, bảng và ô ghi chú có màu, việc luyện ở cuối bài), hai nền
test('bài ngữ pháp của khoá học: tên bài, mục lục có số, bảng cột động từ, ô Mẹo; hai nền đạt WCAG, không tràn', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 39));
    await page.goto('/app/ngu-phap/lw-k01a-grammatik');
    await expect(page.getByRole('heading', { level: 1, name: 'Guten Tag!' })).toBeVisible();
    await expect(page.getByText('Bài A', { exact: true })).toBeVisible();
    const mucLuc = page.getByRole('navigation', { name: 'Mục lục' });
    await expect(mucLuc.getByRole('link')).toHaveText([/Sie oder du\?/, /Das Verb/, /sein/]);
    await toiPhan(page, page.locator('[data-ghi-chu="meo"]').filter({ hasText: 'Laut lesen.' }));
    await expect(page.getByRole('region', { name: 'Luyện tập bài này' }).getByRole('link', { name: 'Làm bài tập' })).toBeVisible();
    await kiem(page, info, 'bai-ngu-phap');

    // Đợt 27e: mở bài này từ trang 2 của bước Ngữ pháp, nút quay lại về đúng trang đó
    const h1 = page.getByRole('heading', { level: 1 });
    await page.goto(`/app/ngu-phap/lw-k01a-grammatik?ve=${encodeURIComponent('/khoa-hoc/K01/S01/hoc?b=4&t=2')}`);
    await expect(h1).toHaveText('Guten Tag!');
    await page.getByRole('link', { name: 'Về bài đang học' }).click();
    await expect(page).toHaveURL(/\/app\/khoa-hoc\/K01\/S01\/hoc\?b=4&t=2$/);
    // Máy tính xếp hai điểm cạnh nhau nên tên điểm là tiêu đề của thẻ
    await expect(page.getByRole('heading', { name: /Das Verb/ })).toBeVisible();
    expect(loi).toEqual([]);
});
