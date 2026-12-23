import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc, NGHE_LE } from './phien';

// G5 tuần 4, mục tự kiểm 9 và 18 trên trình duyệt thật, hai cỡ màn hình, tài khoản 28 (NguoiHocThuSeeder xoá đường dẫn riêng và
// dòng phụ đề của nó mỗi lần chạy). Nguồn phụ đề giả ở máy chủ (SUB_DRIVER=fake, NguonPhuDeGia): dán link, bấm "Tải subtitle",
// ô lời thoại có sáu câu đã ghép; mở hướng dẫn thấy bốn bước; lưu, màn chép có 6 câu; xoá đường dẫn.
// Màn đạt WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console, không vi phạm CSP.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 120_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const SAU_CAU = [
    '0:00 Hallo und herzlich willkommen zu unserem Podcast.',
    '0:03.1 Heute sprechen wir über das Frühstück.',
    '0:06 Was isst du am Morgen?',
    '0:08.2 Ich esse meistens Brot mit Käse und trinke einen Kaffee.',
    '0:12.6 Das klingt wirklich gut.',
    '0:13.8 Ich trinke lieber Tee mit Zitrone.',
].join('\n');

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
    await chupDu(page, info, `g5-tuan4-${ten}`);
}

test('Tải subtitle điền ô lời thoại bằng câu đã ghép; hướng dẫn tự lấy; lưu rồi chép được 6 câu; xoá đường dẫn', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await page.addInitScript(() => {
        (window as unknown as { __csp: string[] }).__csp = [];
        document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await dangNhap(page, emailHoc(info.project.name, 28));

    await page.goto('/app/nghe');
    await page.getByRole('button', { name: 'Thêm đường dẫn' }).click();
    const nut = page.getByRole('button', { name: 'Tải subtitle' });
    await expect(nut).toBeDisabled();
    await page.getByLabel('Link YouTube').fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    await page.getByLabel('Tên (không bắt buộc)').fill('Podcast');
    await nut.click();
    await expect(page.getByLabel('Lời thoại', { exact: true })).toHaveValue(SAU_CAU);
    await expect(page.getByText('Đã tải 6 câu. Xem lại rồi bấm Lưu.')).toBeVisible();
    await expect(page.getByLabel('Lời thoại', { exact: true })).toBeFocused();

    await page.getByText('Cách tự lấy subtitle từ YouTube').click();
    const huongDan = page.locator('details').filter({ hasText: 'Cách tự lấy subtitle từ YouTube' });
    await expect(huongDan.getByRole('listitem')).toHaveCount(4);
    await expect(huongDan.getByText(/bấm "Hiện bản chép lời"/)).toBeVisible();
    await kiem(page, info, 'tai-subtitle');

    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Podcast' })).toBeVisible();
    await expect(page.getByText('Câu 1/6')).toBeVisible();

    await page.goto('/app/nghe');
    const cuaToi = page.getByRole('region', { name: 'Đường dẫn của tôi' });
    await cuaToi.getByRole('button', { name: 'Xoá "Podcast"' }).click();
    await cuaToi.getByRole('group', { name: 'Xoá "Podcast"' }).getByRole('button', { name: 'Xoá' }).click();
    await expect(cuaToi.getByText('Bạn chưa thêm đường dẫn nào.')).toBeVisible();

    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
    expect(loi).toEqual([]);
});

// Phần C, D (mục tự kiểm 18): AI giả, CHEP_NGAY=true (AI chép ngay trong yêu cầu). Video "nosub…" là video không có phụ đề.
test('video không có subtitle: nhờ AI chép điền ô lời thoại; rút từ vựng bằng AI từ "Im Café" rồi lưu vào bộ mới', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 28));
    const ma = info.project.name === 'may-tinh' ? 'nosub000001' : 'nosub000002';

    await page.goto('/app/nghe');
    await page.getByRole('button', { name: 'Thêm đường dẫn' }).click();
    await page.getByLabel('Link YouTube').fill(`https://www.youtube.com/watch?v=${ma}`);
    await page.getByRole('button', { name: 'Tải subtitle' }).click();
    await expect(page.getByText('Video này không có subtitle.')).toBeVisible();
    await expect(page.getByText('AI chỉ chép 10 phút đầu của video.')).toBeVisible();
    await page.getByRole('button', { name: 'Nhờ AI chép lời thoại' }).click();
    await expect(page.getByLabel('Lời thoại', { exact: true })).toHaveValue('0:00 Guten Morgen.\n0:03 Ich hätte gern einen Kaffee.\n0:07 Danke schön.');
    await expect(page.getByText('AI đã chép 3 câu và có thể chép sai. Nghe lại, sửa rồi bấm Lưu.')).toBeVisible();

    await page.goto(NGHE_LE);
    await page.getByRole('link', { name: /^Im Café/ }).click();
    await page.getByRole('button', { name: 'Thêm lựa chọn' }).click();
    await page.getByRole('link', { name: 'Rút từ vựng bằng AI' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Từ vựng của bài: Im Café' })).toBeVisible();
    await page.getByRole('button', { name: 'Rút từ' }).click();
    await expect(page.getByRole('checkbox', { name: 'der Kaffee' })).toBeChecked();
    await page.getByRole('checkbox', { name: 'Guten Morgen' }).uncheck();
    await kiem(page, info, 'rut-tu');
    await page.getByRole('button', { name: 'Lưu 2 thẻ' }).click();
    await expect(page.getByText(/Đã lưu 2 thẻ vào bộ Bài nghe: Im Café\./)).toBeVisible();

    await page.getByRole('link', { name: 'Mở bộ' }).click();
    await expect(page.getByRole('heading', { name: 'Bài nghe: Im Café' })).toBeVisible();
    await expect(page.locator('#noi-dung').getByText('AI, chưa duyệt')).toHaveCount(2);
    // Lỗi 422 của "Tải subtitle" (video không có phụ đề) là câu trả lời mong đợi, trình duyệt vẫn ghi vào console
    expect(loi.filter((l) => !/status of 422/.test(l))).toEqual([]);
});
