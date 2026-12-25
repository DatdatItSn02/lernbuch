import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, dongMuc, emailHoc } from './phien';
import { chonDap, moCauHoi } from './tungCau';

// G5 tuần 8, mục tự kiểm 13 trên trình duyệt thật, hai cỡ màn hình, tài khoản 32 (AI dùng được ngay, gói Premium; NguoiHocThuSeeder
// xoá lượt làm đề, bài viết, lượt nói, tiến độ đọc mỗi lần chạy; đề mẫu "Übungstest A1" ở NoiDungThuSeeder::deLuyenMau). Micro giả
// của Chromium, bộ chấm giả và AI giả ở máy chủ. Đọc 2/3 câu đúng (17/25), nghe 2/2 (25/25), viết 16/20 (20/25), nói 78 (20/25):
// tổng 82%, Đạt. Ba màn mới đạt WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console, không vi phạm CSP.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 180_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const BAI_VIET = 'Liebe Lena, ich habe am Samstag Geburtstag und mache eine Party. Kommst du? Viele Grüße, Anna';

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
    await chupDu(page, info, `g5-tuan8-${ten}`);
}

/** Đợt 20: trong đề không chấm từng câu; câu cuối là nút Nộp phần này. */
async function chon(page: Page, cau: string, dap: string) {
    await expect(page.getByRole('heading', { name: cau })).toBeVisible();
    await chonDap(page, dap);
    await page.getByRole('button', { name: /^(Câu tiếp|Nộp phần này)$/ }).click();
}

/** Đợt 21: đề tự ghép nằm trong khối gấp khi cấp đã có đề thi thử. */
async function moDeKhac(page: Page) {
    await page.locator('summary').filter({ hasText: 'Đề khác' }).click();
}

async function veDe(page: Page, diem: string, soPhanDaNop: number) {
    await expect(page.getByText('Đã ghi kết quả phần này vào đề.')).toBeVisible({ timeout: 15_000 });
    await page.getByRole('link', { name: 'Quay lại đề' }).click();
    await expect(page.getByRole('timer')).toBeVisible();
    await expect(page.getByText(/^Đã nộp · /)).toHaveCount(soPhanDaNop);
    await expect(page.getByText(`Đã nộp · ${diem}`).last()).toBeVisible();
}

test('Bài tập → Đề luyện → làm bốn phần ở các màn đã có → nộp đề bằng bàn phím → kết quả 82%, Đạt; danh sách và Hôm nay', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await page.addInitScript(() => {
        (window as unknown as { __csp: string[] }).__csp = [];
        document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await dangNhap(page, emailHoc(info.project.name, 32));

    await page.goto('/app/bai-tap');
    await page.getByRole('navigation', { name: 'Cách luyện' }).getByRole('link', { name: /^Prüfung/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Đề luyện' })).toBeVisible();
    await moDeKhac(page);
    const deA1 = page.getByRole('link', { name: /^Übungstest A1/ });
    await expect(deA1).toHaveAttribute('title', 'A1 · 20 phút · 4 phần');
    await expect(dongMuc(page, /^Übungstest A1/).locator('[data-ket-qua]')).toHaveCount(0);
    await kiem(page, info, 'danh-sach');

    await deA1.click();
    await page.getByRole('button', { name: 'Bắt đầu làm' }).click();
    // Đợt 21: vào thẳng phần đầu tiên, có đồng hồ ở dải đầu màn; quay lại đề rồi bấm Làm tiếp
    await expect(page.getByText('Phần 1/4')).toBeVisible();
    await expect(page.getByRole('timer')).toHaveText(/^(20:00|19:5\d)$/);
    await page.getByRole('link', { name: 'Quay lại đề' }).click();
    await expect(page.getByText('0/4 phần đã nộp')).toBeVisible();
    await kiem(page, info, 'dang-lam');

    // Đọc: hai câu đúng, một câu sai
    await page.getByRole('link', { name: /^Làm tiếp: / }).click();
    await expect(page.getByText('Phần 1/4')).toBeVisible();
    await moCauHoi(page);
    await chon(page, 'Worum geht es im Text?', 'Anna kauft im Supermarkt ein.');
    await chon(page, 'Was findet Anna nicht?', 'die Milch');
    await chon(page, 'Wie bezahlt Anna?', 'bar');
    // 25/12: cuối kết quả của phần Đọc dẫn về đề đang làm, không rẽ sang thư viện bài đọc
    await expect(page.getByRole('link', { name: 'Về đề thi' })).toHaveAttribute('href', /\/de-luyen\/\d+$/);
    await expect(page.getByRole('link', { name: 'Bài khác' })).toHaveCount(0);
    await veDe(page, '17/25', 1);

    // Nghe hiểu: hai câu đúng
    await page.getByRole('link', { name: 'Làm phần này' }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Im Café');
    // Trong đề không có hàng tab: lời thoại là đáp án
    await expect(page.getByRole('link', { name: 'Lời thoại', exact: true })).toHaveCount(0);
    await kiem(page, info, 'nghe-hieu');
    await chon(page, 'Was möchte die Person?', 'einen Kaffee');
    await chon(page, 'Welche Tageszeit ist es?', 'Morgen');
    await expect(page.getByText('Đã ghi kết quả phần này vào đề.')).toBeVisible({ timeout: 15_000 });

    // Viết, sang thẳng bằng nút Phần tiếp: bài không có "deshalb" (AI giả 16/20)
    await page.getByRole('link', { name: /^Phần tiếp: / }).click();
    const o = page.getByLabel('Bài viết của bạn');
    await o.click();
    await page.keyboard.type(BAI_VIET);
    await page.keyboard.press('Control+Enter');
    await expect(page.getByText('Tổng điểm: 16/20')).toBeVisible({ timeout: 15_000 });
    await veDe(page, '20/25', 3);

    // Nói: khoảng 2 giây (bộ chấm giả 78)
    await page.getByRole('link', { name: 'Làm phần này' }).first().click();
    await page.getByRole('button', { name: 'Bắt đầu nói' }).click();
    await expect(page.getByText(/Đang ghi 2\/30 giây/)).toBeVisible({ timeout: 5000 });
    await page.getByRole('button', { name: 'Dừng và nộp' }).click();
    await expect(page.getByText('Điểm tổng: 78/100')).toBeVisible({ timeout: 15_000 });
    await veDe(page, '20/25', 4);

    // Nộp đề bằng bàn phím
    await page.getByRole('button', { name: 'Nộp đề' }).press('Enter');
    await page.getByRole('group').getByRole('button', { name: 'Nộp đề' }).press('Enter');
    await expect(page.getByRole('heading', { name: 'Kết quả lượt 1' })).toBeFocused();
    await expect(page.getByText('Tổng: 82% (82/100)')).toBeVisible();
    await expect(page.getByText('Đạt', { exact: true })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Điểm từng kỹ năng' })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Điểm từng phần' })).toBeVisible();
    await kiem(page, info, 'ket-qua');

    await page.getByRole('link', { name: 'Về danh sách đề luyện' }).click();
    await moDeKhac(page);
    await expect(dongMuc(page, /^Übungstest A1/).locator('[data-ket-qua="dat"]')).toHaveText('82%');

    // Dòng gợi ý kỹ năng (giao diện L: ở màn Tiến độ)
    await page.goto('/app/thanh-tich');
    await expect(page.getByRole('link', { name: /^Nên luyện / })).toBeVisible();

    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
    expect(loi).toEqual([]);
});
