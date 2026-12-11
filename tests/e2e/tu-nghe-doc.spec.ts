import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// Việc từ, nghe, đọc (docs/viec-tu-nghe-doc.md mục 5) trên trình duyệt thật, hai cỡ màn hình, tài khoản 38 (NguoiHocThuSeeder:
// Premium, xoá tiến độ đọc và nghe mỗi lần chạy): màn lời thoại "Im Café" bằng phím, phím tắt ở Chép chính tả, bài đọc
// "Ein Tag im Park" bốn loại câu hỏi, lời giải thích ở Quiz. Mỗi màn đạt WCAG 2.2 AA hai nền, không tràn ngang, không lỗi console.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 150_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Lời giải thích mẫu của NoiDungThuSeeder::GIAI_THICH_MAU (chủ đề số đếm). */
const GIAI_THICH: Record<string, string> = {
    'die Zahl': 'Danh từ: con số. Khác "zählen" là động từ đếm.',
    zählen: 'Động từ: đếm. Khác "zahlen" (không có umlaut) là trả tiền.',
    zahlen: 'Động từ: trả tiền. Khác "zählen" (có umlaut) là đếm.',
};

type The = { front: string; meanings: { vi?: string } };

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
    await chupDu(page, info, `tu-nghe-doc-${ten}`);
}

const dong = (page: Page) => page.getByRole('list', { name: 'Các câu của bài' }).getByRole('listitem');

test('lời thoại "Im Café": ba câu; → đổi câu đang chọn; Space phát rồi dừng; R bật lặp, S bật chậm', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 38));
    await page.goto('/app/nghe');
    await page.getByRole('link', { name: 'Lời thoại: Im Café' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Lời thoại: Im Café' })).toBeVisible();
    await expect(dong(page)).toHaveCount(3);
    await expect(dong(page).nth(0)).toHaveAttribute('aria-current', 'true');
    await kiem(page, info, 'loi-thoai');

    await page.locator('body').click({ position: { x: 1, y: 1 } });
    await page.keyboard.press('ArrowRight');
    await expect(dong(page).nth(1)).toHaveAttribute('aria-current', 'true');
    await expect(page.getByText('2 / 3')).toBeVisible();

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowLeft');
    await expect(dong(page).nth(1)).toHaveAttribute('aria-current', 'true');
    // ← → cũng phát câu mới chọn (mỗi câu một giây): chờ dừng hẳn rồi mới thử Space
    await expect(page.getByRole('button', { name: 'Phát', exact: true })).toBeVisible();
    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Dừng', exact: true })).toBeVisible();
    await page.keyboard.press('Space');
    await expect(page.getByRole('button', { name: 'Phát', exact: true })).toBeVisible();

    await page.keyboard.press('r');
    await expect(page.getByRole('checkbox', { name: 'Lặp lại câu này' })).toBeChecked();
    await page.keyboard.press('s');
    await expect(page.getByRole('checkbox', { name: 'Chậm (0,75×)' })).toBeChecked();

    // Bấm nút của câu 3: câu 3 thành câu đang chọn
    await page.getByRole('button', { name: 'Nghe từ câu 3' }).click();
    await expect(dong(page).nth(2)).toHaveAttribute('aria-current', 'true');
    expect(loi).toEqual([]);
});

test('Chép chính tả "Im Café": có danh sách phím tắt và link lời thoại; gõ sai, Enter, Esc thì ô trống để gõ lại', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 38));
    await page.goto('/app/nghe');
    await page.getByRole('link', { name: 'Im Café', exact: true }).click();
    await expect(page.getByText('Câu 1/3')).toBeVisible();

    await page.getByText('Phím tắt', { exact: true }).click();
    await expect(page.getByText('Kiểm tra, rồi sang câu tiếp')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Vừa nghe vừa xem lời thoại' })).toBeVisible();

    const o = page.getByLabel('Gõ lại câu bạn nghe được');
    await o.click();
    await page.keyboard.type('Guten Abend');
    await page.keyboard.press('Enter');
    await expect(page.getByText(/1 từ sai/)).toBeVisible();
    await kiem(page, info, 'chep-phim-tat');
    await o.press('Escape');
    await expect(o).toHaveValue('');
    await expect(o).toBeFocused();
    await expect(page.getByText(/1 từ sai/)).toHaveCount(0);
    expect(loi).toEqual([]);
});

test('bài đọc "Ein Tag im Park": trả lời bốn loại (đổi thứ tự bằng nút, điền từ), nộp, đúng 4/4', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 38));
    await page.goto('/app/doc');
    await page.getByRole('link', { name: 'Ein Tag im Park' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Ein Tag im Park' })).toBeVisible();

    await page.getByRole('group', { name: /Wohin gehen Lena und Tim/ }).getByRole('radio', { name: 'in den Park' }).check();
    await page.getByRole('group', { name: /Tim schießt drei Tore/ }).getByRole('radio', { name: 'Sai' }).check();

    // Sắp xếp: đưa từng câu lên đúng chỗ bằng nút "Đưa lên"
    const dung = ['Sie füttern die Enten.', 'Sie spielen Fußball.', 'Sie essen ein Eis.'];
    const nhom = page.getByRole('group', { name: /Bringen Sie die Sätze/ });
    for (const [i, cau] of dung.entries()) {
        for (let lan = 0; lan < 3; lan++) {
            const thuTu = (await nhom.getByRole('button', { name: /^Đưa lên: / }).evaluateAll((ds) => ds.map((d) => d.getAttribute('aria-label') ?? ''))).map((s) =>
                s.replace(/^Đưa lên: /, ''),
            );
            if (thuTu.indexOf(cau) <= i) break;
            await nhom.getByRole('button', { name: `Đưa lên: ${cau}` }).click();
        }
    }

    await page.getByLabel('Từ cần điền').fill('schokolade');
    await kiem(page, info, 'doc-bon-loai');
    await page.getByRole('button', { name: 'Nộp bài' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Bạn đúng 4/4 câu.' })).toBeVisible();
    await expect(page.getByText('Thứ tự đúng:')).toBeVisible();
    await kiem(page, info, 'doc-ket-qua');
    expect(loi).toEqual([]);
});

test('Quiz chủ đề số đếm: trả lời thẻ có lời giải thích thì khung đáp án mở sẵn và hiện lời giải thích', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 38));
    const tra = page.waitForResponse((r) => r.url().endsWith('/api/v1/hoc/phien') && r.request().method() === 'POST');
    await page.goto('/app/hoc?che-do=quiz&chu-de=so-dem-tu-vung');
    const phien = ((await (await tra).json()) as { data: { cards: The[] } }).data;
    const tu = page.locator('main article [lang="de"]').first();

    let thay = false;
    for (let i = 0; i < phien.cards.length && !thay; i++) {
        await expect(tu).toBeVisible();
        const truoc = (await tu.textContent())?.trim() ?? '';
        const the = phien.cards.find((c) => c.front === truoc);
        expect(the, `thẻ "${truoc}"`).toBeDefined();
        const nut = page.getByRole('group', { name: 'Các đáp án' }).getByRole('button');
        await expect(nut.first()).toBeEnabled();
        const chu = (await nut.allTextContents()).map((c) => c.trim().replace(/^[1-4]/, '').trim());
        await page.keyboard.press(String(chu.indexOf(the?.meanings.vi ?? '') + 1));
        await expect(page.locator('main [role="status"]')).toContainText('Đúng');

        const giai = GIAI_THICH[truoc];
        if (giai) {
            await expect(page.getByText(giai)).toBeVisible();
            await expect(page.getByRole('button', { expanded: true }).first()).toBeVisible();
            await kiem(page, info, 'quiz-giai-thich');
            thay = true;
        } else {
            await page.keyboard.press('Enter');
            if (i < phien.cards.length - 1) await expect(tu).not.toHaveText(truoc);
        }
    }
    expect(thay, 'phiên không có thẻ nào có lời giải thích').toBe(true);
    expect(loi).toEqual([]);
});
