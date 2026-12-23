import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// G3 tuần 6, mục tự kiểm 12 trên trình duyệt thật, hai cỡ màn hình: gợi ý khi gõ sai, ba dạng động từ, sắc thái, lọc theo tiến độ
// ở Tra từ và trang chủ đề. Tài khoản 21 của mỗi cỡ màn hình, chỉ đọc: tiến độ mẫu (das Brot mức 2 đến hạn, das Mehl mức 5)
// do NoiDungThuSeeder::tienDoMau ghi.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 180_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function kiem(page: Page, info: TestInfo, ten: string) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    for (const theme of ['light', 'dark'] as const) {
        await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`), `${ten} (${theme})`).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `tràn ngang ở ${ten} (${theme})`).toBeLessThanOrEqual(0);
    }
    await page.evaluate(() => (document.documentElement.dataset.theme = 'light'));
    await chupDu(page, info, `tuan6-${ten}`);
}

test('tra từ và thẻ từ mở rộng: gợi ý, dạng động từ, sắc thái, lọc theo tiến độ', async ({ page }, info) => {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(e.message));
    await dangNhap(page, emailHoc(info.project.name, 21));
    const ketQua = page.getByRole('region', { name: 'Tra từ' });

    // (a) Gõ sai thì có gợi ý; bấm thì tra từ đó
    await page.goto('/app/tra-tu?q=brotchn');
    await expect(page.getByText('Có phải bạn muốn tìm:')).toBeVisible();
    await kiem(page, info, 'goi-y');
    await ketQua.getByRole('button', { name: 'Brötchen' }).click();
    await expect(ketQua.getByRole('link', { name: 'das Brötchen' })).toBeVisible();

    // (b) Động từ: ba dạng chính ở dòng kết quả và đầu trang thẻ
    await page.goto('/app/tra-tu?q=backen');
    const backen = ketQua.getByRole('listitem').filter({ has: page.getByRole('link', { name: 'backen', exact: true }) });
    await expect(backen).toContainText('er backt · backte · hat gebacken');
    await backen.getByRole('link', { name: 'backen', exact: true }).click();
    await expect(page.locator('h1')).toHaveText('backen');
    const dau = page.locator('header').filter({ has: page.locator('h1') });
    for (const dang of ['er backt', 'backte', 'hat gebacken']) await expect(dau).toContainText(dang);

    // (c) Sắc thái
    await page.goto('/app/tra-tu?q=h%C3%A4tte%20gern');
    const cau = ketQua.getByRole('listitem').first();
    await expect(cau).toContainText('Trang trọng');
    await cau.getByRole('link').click();
    // Đợt 27f: sắc thái là một nhãn ở đầu thẻ, cạnh cấp và loại từ
    await expect(dau.getByText('Trang trọng', { exact: true })).toBeVisible();

    // (d) Lọc theo tiến độ ở Tra từ
    await page.goto('/app/tra-tu?q=bro');
    await expect(ketQua.getByRole('listitem')).toHaveCount(3);
    const locTra = page.getByRole('group', { name: 'Lọc theo tiến độ' });
    await locTra.getByText('Đang học').click();
    await expect(page).toHaveURL(/tien_do=dang-hoc/);
    await expect(ketQua.getByRole('listitem')).toHaveCount(1);
    await expect(ketQua.getByRole('link', { name: 'das Brot', exact: true })).toBeVisible();
    // Đợt 27i: mức thuộc là năm vạch như ở trang chủ đề (das Brot ở mức Quen, vạch thứ hai)
    await expect(ketQua.getByRole('img', { name: 'Mức thuộc 2 trên 5' })).toBeVisible();
    await kiem(page, info, 'tra-loc');
    await locTra.getByText('Chưa học').click();
    await expect(page).toHaveURL(/tien_do=chua-hoc/);
    await expect(ketQua.getByRole('link', { name: 'das Brötchen' })).toBeVisible();
    await expect(ketQua.getByRole('link', { name: 'das Brot', exact: true })).toHaveCount(0);

    // (e) Trang chủ đề: ô lọc có số, lọc Đến hạn, Đã thuộc, bỏ lọc
    await page.goto('/app/chu-de/banh-mi-tu-vung');
    await page.getByRole('button', { name: 'Tìm và lọc' }).click();
    const locCd = page.getByRole('group', { name: 'Lọc theo tiến độ' });
    for (const nhan of ['Tất cả 5', 'Chưa học 3', 'Đang học 1', 'Đã thuộc 1', 'Đến hạn 1']) {
        await expect(locCd.getByText(nhan, { exact: true })).toBeVisible();
    }
    const bang = page.getByRole('list', { name: 'Các từ của chủ đề' });
    await locCd.getByText('Đến hạn 1', { exact: true }).click();
    await expect(page).toHaveURL(/tien_do=den-han/);
    await expect(page.getByRole('heading', { level: 2, name: '1/5 từ khớp bộ lọc' })).toBeAttached();
    await expect(bang.getByRole('link')).toHaveText(['das Brot']);
    await kiem(page, info, 'chu-de-loc');
    await locCd.getByText('Đã thuộc 1', { exact: true }).click();
    await expect(bang.getByRole('link')).toHaveText(['das Mehl']);
    await page.getByRole('button', { name: 'Đóng và bỏ lọc' }).click();
    await expect(bang.getByRole('link')).toHaveCount(5);

    expect(loi).toEqual([]);
});
