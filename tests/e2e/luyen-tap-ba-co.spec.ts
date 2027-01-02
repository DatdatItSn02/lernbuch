import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, NGHE_LE } from './phien';
import { cham, chonDap, laCaTrang, moCauHoi, sangCau, thuCauHoi } from './tungCau';

// Giao diện L, đợt 18f (docs/viec-giao-dien-l-dot-18.md mục 8): năm màn luyện tập ở ba cỡ (điện thoại, máy tính bảng 820 × 1180, máy
// tính). Mỗi màn ở đúng lúc đang làm: axe hai nền, không tràn ngang (cả 320px), nút trong màn cao từ 44px, hai cột từ 768px.
// Dùng phiên chung của người học thử: chỉ xem và chấm từng câu, không nộp gì.

test.describe.configure({ timeout: 90_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const tran = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

async function kiem(page: Page, info: TestInfo, ten: string) {
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    const thap = await page.locator('main button:visible').evaluateAll((ds) =>
        ds
            // Chữ bấm để tra nằm trong dòng văn bản: WCAG 2.5.8 miễn cho mục tiêu trong dòng
            .filter((b) => !(b as HTMLElement).dataset.o)
            .map((b) => ({ ten: b.getAttribute('aria-label') ?? b.textContent ?? '', cao: b.getBoundingClientRect().height }))
            .filter((b) => b.cao < 43.5),
    );
    expect(thap, `nút thấp hơn 44px ở ${ten}`).toEqual([]);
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
    await chupDu(page, info, `ba-co-${ten}`, false);
    const cu = page.viewportSize();
    await page.setViewportSize({ width: 320, height: 720 });
    await expect.poll(() => tran(page), `tràn ngang ở ${ten} (320px)`).toBeLessThanOrEqual(0);
    if (cu) await page.setViewportSize(cu);
}

const cham1 = (page: Page, ten: string | RegExp) => page.getByRole('button', { name: ten }).click();

test('ô điền đang gõ: máy chạm có thanh nhập đủ phím và nút, máy có chuột có hàng phím dưới ô', async ({ page }, info) => {
    await page.goto('/app/bai-tap/lam?bo=pl-e&n=20&thu-tu=1');
    const o = page.getByRole('textbox', { name: 'Câu trả lời' });
    await o.click();
    await o.fill('Tisch');
    const thanh = page.locator('[data-thanh-nhap]');
    const chamDuoc = await page.evaluate(() => window.matchMedia('(pointer: coarse)').matches);
    await expect(thanh).toHaveCount(chamDuoc ? 1 : 0);
    await expect((chamDuoc ? thanh : page.locator('[data-hang-phim]')).getByRole('button', { name: 'Gõ ß' })).toBeVisible();
    // Chữ của đề không nằm trên ảnh
    const anh = await page.locator('[data-canh-anh]').boundingBox();
    const chu = await page.locator('[data-canh-chu]').boundingBox();
    expect(chu!.y).toBeGreaterThanOrEqual(anh!.y + anh!.height - 1);
    await kiem(page, info, 'o-dien');
});

test('lời thoại đang phát ở câu 2: máy phát dính đáy, câu 2 đang sáng', async ({ page }, info) => {
    await page.goto(NGHE_LE);
    await page.getByRole('link', { name: /^Im Café/ }).click();
    await page.getByRole('link', { name: 'Lời thoại', exact: true }).click();
    // Lặp câu 2 để câu ấy còn sáng trong lúc kiểm
    await cham1(page, 'Lặp lại câu này');
    await cham1(page, 'Nghe từ câu 2');
    await expect(page.locator('[data-dong="nay"]')).toHaveCount(1);
    await expect(page.locator('[aria-current="true"]').filter({ hasText: /./ }).last()).toBeVisible();
    await expect(page.locator('[data-may-phat]')).toBeInViewport();
    await kiem(page, info, 'loi-thoai');
});

test('bài đọc ở câu 2, thẻ tra chữ đang mở: hai cột từ 768px, ngăn kéo ở điện thoại', async ({ page }, info) => {
    await page.goto('/app/doc');
    await page.getByRole('link', { name: /^Ein Tag im Park/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Ein Tag im Park' })).toBeVisible();
    await moCauHoi(page);
    await chonDap(page, 'in den Park');
    // Máy tính: chọn là chấm ngay, ba câu một trang
    if (await laCaTrang(page)) await expect(page.locator('[data-cau]').getByText('Đúng', { exact: true }).first()).toBeAttached();
    else {
        await cham(page, true);
        await sangCau(page);
    }
    await thuCauHoi(page);
    const bai = page.getByRole('article');
    // 02/01/2027: bài không có từ tô sẵn thì chỉ chữ có trong từ điển (dữ liệu thử: zwei, fünf) bấm được
    await bai.getByRole('button', { name: 'zwei', exact: true }).click();
    await expect(page.getByRole('region', { name: 'Nghĩa của “zwei”' })).toBeVisible();

    const cot = await page.getByRole('region', { name: 'Câu hỏi', exact: true }).boundingBox();
    const trai = await bai.boundingBox();
    if (info.project.name === 'dien-thoai') expect(cot!.x).toBe(0);
    else {
        expect(cot!.x).toBeGreaterThanOrEqual(trai!.x + trai!.width - 1);
        // Người dùng 28/12: cả trang vừa một màn hình, chỉ bài đọc cuộn trong khung của nó
        expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(2);
        expect(trai!.y + trai!.height).toBeLessThanOrEqual(page.viewportSize()!.height);
    }
    await kiem(page, info, 'bai-doc');
});

test('bộ đề nói sau khi ghi: có bản ghi và bài mẫu', async ({ page }, info) => {
    await page.goto('/app/noi/bo-de?cap=B1');
    await page.getByRole('link', { name: /^Arbeit/ }).click();
    const p1 = page.getByRole('region', { name: /^Teil 1/ });
    await p1.getByRole('button', { name: 'Bấm để nói' }).click();
    await expect(p1.getByText('0:02')).toBeVisible({ timeout: 6000 });
    await p1.getByRole('button', { name: 'Dừng', exact: true }).click();
    await expect(p1.getByRole('button', { name: 'Nghe bài của bạn' })).toBeVisible();
    await p1.locator('[data-ghi-nghe]').scrollIntoViewIfNeeded();
    await kiem(page, info, 'bo-de-noi');
});

test('chép chính tả: đang gõ câu 1', async ({ page }, info) => {
    await page.goto(NGHE_LE);
    await page.getByRole('link', { name: /^Im Café/ }).click();
    const o = page.getByRole('textbox', { name: 'Gõ lại câu bạn nghe được' });
    await o.click();
    await o.fill('Guten');
    await kiem(page, info, 'chep-chinh-ta');
});
