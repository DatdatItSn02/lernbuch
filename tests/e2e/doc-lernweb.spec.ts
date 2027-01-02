import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';
import { chonDap, hienCau, laCaTrang, moCauHoi, sangChang } from './tungCau';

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
    await page.getByRole('link', { name: /^Ein Tag am See/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Ein Tag am See' })).toBeVisible();
    // Người dùng 30/12: bỏ dòng mục tiêu
    await expect(page.getByText(/Understand a short story/)).toHaveCount(0);
    // 30/12: từ vựng là chặng đầu, bài đọc là chặng kế
    await expect(page.getByRole('region', { name: 'Từ vựng trong bài (8)' }).getByText('bicycle')).toBeVisible();
    await kiem(page, info, 'tu');
    await sangChang(page, /^Bài đọc/);
    await expect(page.getByRole('heading', { level: 2, name: 'Am See' })).toBeVisible();
    await kiem(page, info, 'bai');

    // 02/01/2027: chỉ từ khó được tô và chạm được; thẻ nghĩa lấy từ bảng từ của bài, không gọi mạng
    const than = page.getByRole('article', { name: 'Ein Tag am See' });
    const to = than.locator('[data-to][role="button"]');
    await expect(to).toHaveCount(4);
    const tra: string[] = [];
    page.on('request', (r) => r.url().includes('/tra-chu') && tra.push(r.url()));
    await than.getByText('dabei', { exact: true }).click();
    const theNghia = page.getByRole('region', { name: 'Nghĩa của “dabei haben”' });
    await expect(theNghia).toBeVisible();
    await expect(than.getByRole('button', { name: 'hat … dabei' })).toHaveAttribute('aria-expanded', 'true');
    await kiem(page, info, 'tu-kho');
    await page.keyboard.press('Escape');
    await expect(theNghia).toHaveCount(0);
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Space');
    await expect(page.getByRole('region', { name: 'Nghĩa của “treffen”' })).toBeVisible();
    await page.keyboard.press('Escape');
    expect(tra).toEqual([]);

    await moCauHoi(page);
    const khung = page.getByRole('region', { name: 'Câu hỏi', exact: true });
    const caTrang = await laCaTrang(page);
    const lam: [RegExp, string][] = [
        [/Mia fährt mit dem Fahrrad/, 'Đúng'],
        [/einen blauen Ball/, 'Sai'],
        [/eine Schwester/, 'Không có trong bài'],
        [/Wen trifft Mia/, 'Tom'],
        [/^lake$/, 'lake'],
        [/^jemanden sehen/, 'jemanden sehen und sprechen'],
    ];
    // Mười câu, thứ tự theo dữ liệu thử: nhận câu đang hiện rồi trả lời
    let oDien = 0;
    let daXem = false;
    for (let i = 1; i <= 10; i++) {
        // Máy tính: câu thứ i ở trang của nó; điện thoại: khung chỉ có câu đang hiện
        const cau = caTrang ? khung.locator('[data-cau]').nth(i - 1) : khung;
        if (caTrang) await hienCau(page, cau);
        else await expect(khung.getByText(`Câu ${i}/10`).filter({ visible: true })).toBeVisible();
        const go = (await cau.getByRole('textbox').count()) > 0;
        const lc = cau.locator('[data-lc]');
        let tuCham = go;
        if (await cau.getByRole('combobox').count()) {
            await cau.getByRole('combobox', { name: /^Mia/ }).selectOption('wohnt in einer Stadt');
            await cau.getByRole('combobox', { name: /^Tom/ }).selectOption('hat einen Ball');
            await cau.getByRole('combobox', { name: /^Am Abend/ }).selectOption('ist Mia müde');
        } else if (go) {
            await cau.getByRole('textbox', { name: 'Từ cần điền' }).fill(['2', 'Wasser.'][oDien++]);
            await cau.getByRole('textbox', { name: 'Từ cần điền' }).press('Enter');
        } else if (await lc.count()) {
            const hoi = (await cau.getByRole('heading').first().textContent()) ?? '';
            const dap = caTrang ? (await lc.allTextContents()).map((d) => d.trim()) : await cau.getByRole('radio').evaluateAll((ds) => ds.map((d) => (d as HTMLInputElement).value));
            const viec = lam.find(([ten]) => ten.test(hoi) || dap.some((d) => ten.test(d)));
            expect(viec, `câu ${i}: ${hoi}`).toBeDefined();
            await chonDap(page, viec![1], cau);
            tuCham = caTrang;
        }
        if (!tuCham) await cau.getByRole('button', { name: 'Kiểm tra' }).click();
        const tiep = khung.getByRole('button', { name: /^(Câu tiếp|Xem kết quả)$/ });
        if (caTrang) await expect(cau.getByText(/^(Đúng|Chưa đúng)$/).first()).toBeAttached();
        else await expect(tiep).toBeFocused();
        if (i === 3) await expect(page.getByText('The story does not mention a sister.')).toBeVisible();
        // Máy tính chỉ giải thích câu sai hay câu có ghi chú, nên lấy câu đầu tiên có nút này
        const xem = cau.getByRole('button', { name: 'Xem trong bài' }).first();
        if (!daXem && (await xem.isVisible())) {
            daXem = true;
            await xem.click();
            await expect(page.locator('[data-sang]').first()).toBeInViewport();
            await kiem(page, info, 'dan-chung');
        }
        if (!caTrang) await tiep.click();
    }
    await expect(page.getByRole('heading', { name: /^\d+\/10 câu đúng$/ })).toBeVisible();
    expect(daXem || caTrang, 'không câu nào có nút Xem trong bài').toBe(true);

    if (caTrang) await page.getByRole('button', { name: 'Xem kết quả' }).click();
    const mo = page.getByRole('region', { name: 'Câu hỏi mở' });
    await mo.getByRole('textbox', { name: 'Câu trả lời của bạn' }).fill('Am Samstag lese ich.');
    await mo.getByRole('button', { name: 'Xem bài mẫu' }).click();
    await expect(mo.getByText('Am Samstag fahre ich gern Rad.')).toBeVisible();
    await kiem(page, info, 'ket-qua');

    expect(loi).toEqual([]);
});
