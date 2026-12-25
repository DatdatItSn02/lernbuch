import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// Đề thi thử đợt 21 (docs/viec-de-thi-dot-21.md): tài khoản 48 không có AI, gói Premium (NguoiHocThuSeeder xoá lượt làm đề mỗi lần chạy);
// đề goethe-a1-01 nhập ở .github/scripts/web-checks.sh. Bắt đầu thì vào thẳng phần đầu; biểu mẫu đúng cả năm ô; e-mail tự chấm trọn điểm;
// nộp đề thấy "tự chấm". WCAG 2.2 AA hai nền, không tràn ngang (cả ở 320px), không lỗi console.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 180_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function kiem(page: Page, info: TestInfo, ten: string) {
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    const co = page.viewportSize();
    for (const theme of ['light', 'dark'] as const) {
        await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`), `${ten} (${theme})`).toEqual([]);
    }
    await page.evaluate(() => (document.documentElement.dataset.theme = 'light'));
    await chupDu(page, info, `de-thi-tu-cham-${ten}`);
    for (const rong of [co?.width ?? 1280, 320]) {
        await page.setViewportSize({ width: rong, height: co?.height ?? 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `tràn ngang ở ${ten}, ${rong}px`).toBeLessThanOrEqual(0);
    }
    if (co) await page.setViewportSize(co);
}

/** 25/12 (người dùng: "chữ và nút nhảy lên nhảy xuống"): cột phải của mọi dòng (mũi tên, dấu tích) thẳng một hàng dọc và nằm cạnh khối chữ, không rơi xuống dưới tên phần. */
async function cotPhaiDungYen(page: Page, ten: string) {
    const co = page.viewportSize();
    for (const rong of [co?.width ?? 1280, 320]) {
        await page.setViewportSize({ width: rong, height: co?.height ?? 800 });
        const dong = await page
            .getByRole('listitem')
            .filter({ hasText: /Teil \d/ })
            .evaluateAll((ds) =>
                ds.map((li) => {
                    const hang = li.firstElementChild as HTMLElement;
                    const phai = (hang.lastElementChild as Element).getBoundingClientRect();
                    const chu = ((hang.lastElementChild as Element).previousElementSibling as Element).getBoundingClientRect();
                    return { ten: (li.textContent ?? '').slice(0, 40), mep: Math.round(phai.right), canh: phai.left >= chu.right - 1, giua: phai.top >= chu.top - 1 && phai.bottom <= chu.bottom + 1 };
                }),
            );
        expect(dong.length, `${ten}, ${rong}px`).toBe(11);
        expect([...new Set(dong.map((d) => d.mep))].length, `mép phải lệch ở ${ten}, ${rong}px`).toBe(1);
        expect(dong.filter((d) => !d.canh || !d.giua), `cột phải rơi khỏi dòng ở ${ten}, ${rong}px`).toEqual([]);
    }
    if (co) await page.setViewportSize(co);
}

test('đề A1 không có AI: vào thẳng phần đầu, biểu mẫu, e-mail tự chấm, nộp đề có nhãn tự chấm', async ({ page }, info) => {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && loi.push(m.text()));
    await dangNhap(page, emailHoc(info.project.name, 48));

    await page.goto('/app/de-luyen');
    const ho = page.getByRole('region', { name: 'Goethe-Format A1' });
    await expect(ho.getByText('80 phút', { exact: true })).toBeVisible();
    await kiem(page, info, 'danh-sach');
    await ho.getByRole('link', { name: /Übungstest 1/ }).click();
    await page.getByRole('button', { name: 'Bắt đầu làm' }).click();

    // Vào thẳng phần nghe đầu tiên, có đồng hồ
    await expect(page.getByText('Phần 1/11')).toBeVisible();
    await expect(page.getByRole('timer')).toHaveText(/^(80:00|79:\d\d)$/);
    await page.getByRole('link', { name: 'Quay lại đề' }).click();
    await expect(page.getByRole('link', { name: 'Làm tiếp: Hören, Teil 1: Kurze Gespräche' })).toBeVisible();
    await kiem(page, info, 'dang-lam');
    await cotPhaiDungYen(page, 'dang-lam');

    await page.getByRole('listitem').filter({ hasText: 'Schreiben, Teil 1' }).getByRole('link', { name: 'Làm phần này' }).click();
    const o = { Familienname: 'Rossi', 'Straße, Hausnummer': 'Gartenstraße 8', Wohnort: 'Freiburg', Beruf: 'Köchin', 'Kurs am Vormittag, am Nachmittag oder am Abend?': 'am Abend' };
    for (const [ten, chu] of Object.entries(o)) await page.getByRole('textbox', { name: ten }).fill(chu);
    await page.getByRole('button', { name: 'Nộp biểu mẫu' }).click();
    await expect(page.getByText('Đã ghi kết quả phần này vào đề.')).toBeVisible({ timeout: 15_000 });

    // Đi thẳng sang e-mail bằng nút ở dải
    await page.getByRole('link', { name: 'Phần tiếp: Schreiben, Teil 2: Eine E-Mail' }).click();
    await expect(page.getByText('Phần 8/11')).toBeVisible();
    await expect(page.getByText('Mit freundlichen Grüßen')).toHaveCount(0);
    await page.getByLabel('Bài viết của bạn').fill('Guten Tag, ich möchte Volleyball spielen. Ich habe am Montag Zeit. Was kostet das? Viele Grüße, Minh');
    await page.getByRole('button', { name: 'Viết xong, xem bài mẫu và tự chấm' }).click();
    const khoi = page.getByRole('region', { name: 'Tự chấm' });
    await expect(khoi.getByText('Mit freundlichen Grüßen')).toBeVisible();
    for (const y of ['Warum schreiben Sie?', 'Wann haben Sie Zeit?', 'Fragen Sie: Was kostet der Verein?']) await khoi.getByText(y).click();
    await khoi.getByText('Dễ hiểu, ít lỗi').click();
    await expect(khoi.getByText('10/10')).toBeVisible();
    await kiem(page, info, 'tu-cham');
    await khoi.getByRole('button', { name: 'Ghi điểm vào đề' }).click();
    await expect(page.getByText('Đã ghi 10/10 điểm (tự chấm).')).toBeVisible();
    await expect(page.getByRole('link', { name: /^Phần tiếp: Sprechen, Teil 1/ })).toBeVisible();
    await kiem(page, info, 'da-ghi');

    await page.getByRole('link', { name: 'Quay lại đề' }).click();
    await expect(page.getByText('2/11 phần đã nộp')).toBeVisible();
    // Hai dòng đã nộp (dấu tích) và chín dòng còn làm (mũi tên) vẫn thẳng một cột
    await cotPhaiDungYen(page, 'da-nop-hai-phan');
    await page.getByRole('button', { name: 'Nộp đề' }).click();
    await page.getByRole('group').getByRole('button', { name: 'Nộp đề' }).click();
    await expect(page.getByRole('heading', { name: 'Kết quả lượt 1' })).toBeFocused();
    await expect(page.getByText('1 phần do bạn tự chấm.')).toBeVisible();
    const dong = page.getByRole('table', { name: 'Điểm từng phần' }).getByRole('row').filter({ hasText: 'Eine E-Mail' });
    await expect(dong).toContainText('10/10');
    await expect(dong).toContainText('tự chấm');
    await kiem(page, info, 'ket-qua');

    expect(loi).toEqual([]);
});
