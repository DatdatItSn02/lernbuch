import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// Lộ trình học đợt 2 (docs/viec-lo-trinh-hoc-dot-2.md mục 8): trình học từng bước trên mẫu tests/fixtures/lernweb, tài khoản 46
// (NguoiHocThuSeeder: xoá tiến độ khối, lượt làm bài, trình độ mỗi lần chạy). Lộ trình học đợt 5: bài tập làm ngay trong trình học. Từ Lộ trình bấm Học tiếp vào …/hoc, đi qua mục tiêu,
// từ vựng, hội thoại, ngữ pháp, bỏ qua bài tập, tới Xong bài và bài kế; bước bài tập ở K01/S03 làm xong một bộ 1 câu rồi quay về.
// Bước từ vựng, hội thoại, màn Xong bài đạt WCAG 2.2 AA hai nền, không tràn ngang (cả 360 px), không lỗi console.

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

const tran = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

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
        expect(await tran(page), `tràn ngang ở ${ten} (${theme})`).toBeLessThanOrEqual(0);
    }
    await page.evaluate(() => (document.documentElement.dataset.theme = 'light'));
    const coCu = page.viewportSize();
    await page.setViewportSize({ width: 360, height: 800 });
    expect(await tran(page), `tràn ngang ở ${ten} (360 px)`).toBeLessThanOrEqual(0);
    if (coCu) await page.setViewportSize(coCu);
    await chupDu(page, info, `hoc-bai-${ten}`);
}

const h1 = (page: Page) => page.getByRole('heading', { level: 1 });
const tiep = (page: Page) => page.getByRole('button', { name: /^Tiếp:|^Xong bài$/ });

/** Sang một bước bằng danh sách các bước: máy tính nằm sẵn ở cột trái, điện thoại ở trong phiếu. */
async function sangBuoc(page: Page, ten: string | RegExp) {
    const nut = page.getByRole('button', { name: 'Các bước của bài' });
    if (await nut.isVisible()) await nut.click();
    await page.getByRole('list', { name: 'Các bước của bài' }).getByRole('link', { name: ten }).last().click();
}

test('Học tiếp vào trình học, đi từng bước tới Xong bài; bước bài tập làm xong thì quay về đúng bước', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 46));

    await page.goto('/app/khoa-hoc');
    await page.getByRole('group', { name: 'Bạn đang ở trình độ nào?' }).getByRole('radio', { name: /A1/ }).check();
    await page.getByRole('button', { name: 'Bắt đầu học' }).click();
    await page.getByRole('link', { name: 'Học tiếp', exact: true }).click();
    await expect(page).toHaveURL(/\/app\/khoa-hoc\/K01\/S\d{2}\/hoc$/);
    const baiNay = new URL(page.url()).pathname;

    // Mục tiêu
    await expect(h1(page)).toHaveText('Mục tiêu');
    await expect(page.getByRole('navigation', { name: 'Điều hướng chính' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Tiếp: Từ vựng' }).click();

    // Từ vựng: lật một thẻ, Nhớ rồi
    await expect(h1(page)).toHaveText('Từ vựng trong bài');
    await expect(page).toHaveURL(/\?b=2$/);
    const the = page.locator('[data-hang-the] button[aria-pressed]');
    await the.click();
    await page.getByRole('button', { name: 'Nhớ rồi' }).click();
    await expect(page.getByText('Đã nhớ 1')).toBeVisible();
    await page.getByRole('button', { name: 'Xem lại từ đầu' }).click();
    // 30/12: Space lật ra sau rồi lật lại phía trước; Enter chỉ lật thẻ, không sang từ mới
    await expect(the).toBeFocused();
    await page.keyboard.press('Space');
    await expect(the).toHaveAttribute('aria-pressed', 'true');
    await page.keyboard.press('Space');
    await expect(the).toHaveAttribute('aria-pressed', 'false');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect(page.getByText(/^Thẻ 1\//)).toBeVisible();
    await page.keyboard.press('Space');
    await kiem(page, info, 'tu-vung');
    await page.getByRole('button', { name: 'Xem cả bảng từ' }).click();
    await kiem(page, info, 'tu-vung-bang');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByRole('button', { name: 'Tiếp: Hội thoại' }).click();

    // Hội thoại: lời thoại trên nền tối, máy phát dính trên nút Tiếp (Chromium ở CI không có giọng Đức nên không bấm phát)
    await expect(h1(page)).toHaveText('Hội thoại');
    await expect(page.getByRole('list', { name: 'Các câu của bài' }).getByRole('listitem').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Phát', exact: true })).toBeVisible();
    await kiem(page, info, 'hoi-thoai');
    await page.getByRole('button', { name: 'Tiếp: Ngữ pháp' }).click();

    // Ngữ pháp: lật hết trang
    // Giao diện L đợt 27: trang đầu còn phần dẫn nên tiêu đề là "Ngữ pháp"; trang sau lấy tên điểm ngữ pháp làm tiêu đề
    await expect(h1(page)).toHaveText('Ngữ pháp');
    await kiem(page, info, 'ngu-phap');
    // Máy tính (29/12): hai điểm ngắn đứng cạnh nhau nên "Das Verb" đã hiện ở trang đầu
    if (info.project.name === 'dien-thoai') {
        await page.getByRole('button', { name: 'Trang sau' }).click();
        await expect(h1(page)).toContainText('Das Verb');
    } else await expect(page.getByRole('heading', { name: /Das Verb/ })).toBeVisible();
    // Trang nằm trên địa chỉ nên đổi trễ một nhịp sau khi bấm: nút "Trang sau" có thể vừa biến mất, bấm có hạn giờ rồi xem lại
    const sangBaiTap = page.getByRole('button', { name: 'Tiếp: Bài tập' });
    await expect(async () => {
        if (!(await sangBaiTap.isVisible())) await page.getByRole('button', { name: 'Trang sau' }).click({ timeout: 1000 });
        expect(await sangBaiTap.isVisible()).toBe(true);
    }).toPass({ timeout: 30_000 });
    await sangBaiTap.click();

    // Bài tập (29/12): bộ chưa làm thì vào thẳng câu đầu; bỏ qua (khoá mềm) bằng danh sách các bước
    await expect(page.locator('[data-canh-chu]')).toBeVisible();
    await expect(page.getByRole('link', { name: /^Làm bài/ })).toHaveCount(0);
    await sangBuoc(page, 'Xong bài');
    await expect(h1(page)).toHaveText('Xong bài');
    await expect(page.getByText(/^Còn \d+ bước chưa xong\./)).toBeVisible();
    await kiem(page, info, 'xong');
    await page.getByRole('link', { name: /^Bài tiếp theo:/ }).click();
    await expect(page).toHaveURL(/\/app\/khoa-hoc\/K01\/S\d{2}\/hoc$/);
    expect(new URL(page.url()).pathname).not.toBe(baiNay);

    // Phần Aussprache: bước bài tập một câu, làm ngay trong trình học (lộ trình học đợt 5); xong thì tự về đúng bước, "Đã làm xong"
    await page.goto('/app/khoa-hoc/K01/S03/hoc');
    await expect(h1(page)).toBeVisible();
    if (await tiep(page).isVisible()) await sangBuoc(page, /Bài tập/);
    const buocBt = new URL(page.url()).search;
    const dapAn = page.getByRole('group', { name: 'Các đáp án' });
    await expect(dapAn).toBeVisible();
    await kiem(page, info, 'bai-tap-nhung');
    await dapAn.getByRole('button', { name: /Tag/ }).click();
    const nop = page.waitForResponse((r) => r.url().includes('/api/v1/bai-tap/ket-qua') && r.ok());
    await page.keyboard.press('Enter');
    await nop;
    await expect(page).toHaveURL(new RegExp(`/app/khoa-hoc/K01/S03/hoc(\\?b=\\d)?$`));
    expect(['', buocBt, '?b=1', '?b=2']).toContain(new URL(page.url()).search);
    await expect(page.getByText(/^Vừa làm: đúng \d+\/1 câu\.$/)).toBeVisible();
    await expect(page.getByText('Đã làm xong').first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^Tiếp:|^Xong bài$/ })).toBeVisible();

    expect(loi).toEqual([]);
});

// Lộ trình học đợt 3: bài tự kiểm K01/S06 (một câu gap, đáp án "bist") có điểm đạt; sai thì "Chưa đạt", ôn câu sai đúng thì "Đạt".
test('bài tự kiểm: trả lời sai thì chưa đạt, ôn câu sai đúng thì đạt; trang chương hiện Đạt 1/1', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 46));

    const lamMotCau = async (lanDau: string) => {
        const o = page.getByRole('textbox', { name: 'Câu trả lời' });
        const nop = page.waitForResponse((r) => r.url().includes('/api/v1/bai-tap/ket-qua') && r.ok());
        await o.fill(lanDau);
        await o.press('Enter');
        await page.keyboard.press('Enter');
        // Sai lần đầu thì câu quay lại cuối lượt: trả lời đúng để kết thúc (máy chủ ghi lần trả lời đầu)
        if (lanDau !== 'bist') {
            await o.fill('bist');
            await o.press('Enter');
            await page.keyboard.press('Enter');
        }
        await nop;
    };

    await page.goto('/app/khoa-hoc/K01/S06/hoc');
    await expect(h1(page)).toBeVisible();
    if (await page.getByRole('button', { name: 'Tiếp: Bài tập' }).isVisible()) await page.getByRole('button', { name: 'Tiếp: Bài tập' }).click();
    const buoc = page.url();
    await expect(page.getByText('Cần đúng 1/1 câu để đạt.')).toBeVisible();
    await page.getByRole('link', { name: 'Làm bài (1 câu)' }).click();
    await lamMotCau('falsch');

    await page.goto(buoc);
    await expect(page.getByText('Chưa đạt: cần đúng 1 câu')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Làm lại' })).toBeVisible();
    await kiem(page, info, 'tu-kiem-chua-dat');

    await page.getByRole('link', { name: 'Ôn lại 1 câu sai' }).click();
    await expect(page).toHaveURL(/\/app\/bai-tap\/lam\?.*on=1/);
    await lamMotCau('bist');

    await page.goto(buoc);
    await expect(page.getByText('Đạt', { exact: true })).toBeVisible();
    await expect(page.getByText('Đã làm xong').first()).toBeVisible();

    await page.goto('/app/khoa-hoc/K01');
    // 30/12: các phần của chương gập lại, chỉ phần đang học mở sẵn
    if (!(await page.getByText(/Đạt 1\/1/).isVisible())) await page.getByRole('heading', { level: 2, name: /Kiểm tra/ }).click();
    await expect(page.getByText(/Đạt 1\/1/)).toBeVisible();
    expect(loi).toEqual([]);
});
