import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// Lộ trình học đợt 4 (docs/viec-lo-trinh-hoc-dot-4.md mục 4): bài kiểm tra xếp trình độ, tài khoản 47 (NguoiHocThuSeeder xoá
// trình độ mỗi lần chạy). Dữ liệu e2e chỉ có cấp 1 và không có câu trắc nghiệm 3 lựa chọn, nên câu hỏi do page.route giả; lưu
// trình độ là PUT thật. Màn câu hỏi và màn kết quả đạt WCAG 2.2 AA hai nền, không tràn ngang (cả 360 px), không lỗi console.
// Lộ trình học đợt 2 (docs/viec-lo-trinh-hoc-dot-2.md mục 8): trình học từng bước trên mẫu tests/fixtures/lernweb, tài khoản 46
// (NguoiHocThuSeeder: xoá tiến độ khối, lượt làm bài, trình độ mỗi lần chạy). Từ Lộ trình bấm Học tiếp vào …/hoc, đi qua mục tiêu,
// từ vựng, hội thoại, ngữ pháp, bỏ qua bài tập, tới Xong bài và bài kế; bước bài tập ở K01/S03 làm xong một bộ 1 câu rồi quay về.
// Bước từ vựng, hội thoại, màn Xong bài đạt WCAG 2.2 AA hai nền, không tràn ngang (cả 360 px), không lỗi console.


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
    await chupDu(page, info, `xep-trinh-do-${ten}`);
}


test.use({ storageState: { cookies: [], origins: [] } });

const cauGia = (id: number) => ({
    id,
    kind: 'mc',
    prompt: `Frage ${id}: Das ist ein ____.`,
    answers: ['Haus'],
    options: ['Hund', 'Haus', 'Katze'],
    hint: null,
    explanation: null,
    label: null,
    instr: null,
    case_sensitive: false,
    bank: null,
    tokens: null,
    lead: null,
    frag: [],
    set: { slug: 'st', title: 'Selbsttest', group: null, note: null },
});

test('từ màn chọn trình độ làm bài kiểm tra, được gợi ý A1, bắt đầu ở A1 thì lưu trình độ và về bản đồ', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await page.route('**/api/v1/khoa-hoc/xep-trinh-do*', (r) =>
        r.fulfill({ json: { data: { level: 1, questions: [cauGia(1), cauGia(2)] }, meta: { need: 2, levels: [1], locked: [] } } }),
    );
    await dangNhap(page, emailHoc(info.project.name, 47));

    await page.goto('/app/khoa-hoc');
    await expect(page.getByRole('group', { name: 'Bạn đang ở trình độ nào?' })).toBeVisible();
    await page.getByRole('link', { name: 'Chưa chắc? Làm bài kiểm tra xếp trình độ' }).click();
    await expect(page).toHaveURL(/\/app\/khoa-hoc\/xep-trinh-do$/);
    await page.getByRole('button', { name: 'Bắt đầu' }).click();

    await expect(page.getByText('A1 · Câu 1 trên 2')).toBeVisible();
    await page.getByRole('radio', { name: 'Haus' }).check();
    await kiem(page, info, 'cau');
    await page.getByRole('button', { name: 'Tiếp' }).click();
    await expect(page.getByText('A1 · Câu 2 trên 2')).toBeVisible();
    await page.getByRole('radio', { name: 'Haus' }).check();
    await page.getByRole('button', { name: 'Tiếp' }).click();

    await expect(page.getByRole('heading', { level: 1, name: 'Gợi ý: bắt đầu ở A1' })).toBeVisible();
    await expect(page.getByText('A1: đúng 2 trên 2 câu đã làm · vững')).toBeVisible();
    await kiem(page, info, 'ket-qua');
    const luu = page.waitForResponse((r) => r.url().includes('/api/v1/khoa-hoc/trinh-do') && r.request().method() === 'PUT' && r.ok());
    await page.getByRole('button', { name: 'Bắt đầu ở A1' }).click();
    await luu;

    await expect(page).toHaveURL(/\/app\/khoa-hoc$/);
    await expect(page.getByRole('heading', { level: 1, name: 'A1 · Người mới bắt đầu' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'Bạn đang ở trình độ nào?' })).toHaveCount(0);
    expect(loi).toEqual([]);
});
