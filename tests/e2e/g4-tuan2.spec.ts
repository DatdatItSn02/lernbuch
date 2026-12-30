import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// G4 tuần 2, mục tự kiểm 11 trên trình duyệt thật, hai cỡ màn hình, tài khoản 34. Thật: công tắc "mở đủ chức năng" đang bật nên
// người học thấy câu beta và không có dấu khoá nào. Thay câu trả lời (page.route): GET toi trả gói Free, GET doc đánh dấu bài đầu
// khoá, GET doc/{id} của bài đó trả 403 can_goi: thấy dấu khoá, khối "thuộc gói Premium", màn Gói có dòng đầu. Màn Gói và danh
// sách có dấu khoá đạt WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 120_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const KHOA = 'Thuộc gói Premium';

function ghiLoi(page: Page) {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(String(e)));
    page.on('console', (m) => {
        // 403 của bài đọc khoá là câu trả lời giả có chủ ý: trình duyệt ghi lỗi tải tài nguyên, không phải lỗi của app
        if ((m.type() === 'error' && !/status of 403/.test(m.text())) || /Content Security Policy|Refused to/i.test(m.text())) loi.push(m.text());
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
    await chupDu(page, info, `g4-tuan2-${ten}`);
}

const FREE = {
    levels: [1],
    sample_topics: 3,
    modes: ['flashcard', 'quiz', 'typing', 'match'],
    offline: false,
    custom_decks: 3,
    dictation_links: 2,
    exam_prep: 1,
    ai_daily: 5,
    pron_daily: 10,
    writing_daily: 1,
    speaking_daily: 1,
    transcribe_daily: 0,
    subtitle_fetches: 3,
};

/** Giả gói Free: GET toi và GET goi lấy câu trả lời thật rồi thay plan. */
async function giaFree(page: Page) {
    const goi = { code: 'free', name: 'Free', tier: 1, ends_at: null, open_access: false, entitlements: FREE };
    await page.route('**/api/v1/toi', async (r) => {
        if (r.request().method() !== 'GET') return r.fallback();
        const res = await r.fetch();
        const body = (await res.json()) as { data: Record<string, unknown> };
        body.data.plan = goi;
        await r.fulfill({ response: res, json: body });
    });
    await page.route('**/api/v1/goi', async (r) => {
        const res = await r.fetch();
        const body = (await res.json()) as { data: Record<string, unknown> };
        body.data.plan = goi;
        await r.fulfill({ response: res, json: body });
    });
}

test('thật, công tắc bật: Cài đặt có phần Gói ghi beta → màn Gói có câu beta và bảng 12 hàng; danh sách Đọc không có dấu khoá', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 34));

    await page.goto('/app/cai-dat/tai-khoan');
    const phan = page.getByRole('region', { name: 'Gói', exact: true });
    await expect(phan.getByText('Miễn phí trong thời gian beta')).toBeVisible();
    await phan.getByRole('link', { name: 'Xem quyền lợi của gói' }).click();
    await expect(page).toHaveURL(/\/app\/goi$/);
    // Đợt 17a: h1 là câu ở ảnh đầu trang; bảng so sánh gập
    await expect(page.getByRole('heading', { level: 1, name: /^Đi hết lộ trình, đến / })).toBeVisible();
    await expect(page.getByText(/đang miễn phí trong thời gian beta/)).toBeVisible();
    await page.getByText('Xem bảng so sánh đầy đủ').click();
    await expect(page.getByRole('table').getByRole('rowheader')).toHaveCount(12);
    await kiem(page, info, 'goi-beta');

    await page.goto('/app/doc');
    await expect(page.getByRole('region', { name: 'Bài đọc' }).getByRole('link').first()).toBeVisible();
    await expect(page.getByText(KHOA)).toHaveCount(0);
    expect(loi).toEqual([]);
});

test('thay câu trả lời, gói Free: dấu khoá ở Đọc → khối "thuộc gói Premium" → màn Gói có dòng đầu; Chủ đề: Listening khoá, không có nút tải', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 34));
    await giaFree(page);
    let idKhoa = 0;
    await page.route('**/api/v1/doc', async (r) => {
        const res = await r.fetch();
        const body = (await res.json()) as { data: { id: number; locked?: boolean }[] };
        idKhoa = body.data[0].id;
        body.data[0].locked = true;
        await r.fulfill({ response: res, json: body });
    });
    await page.route(/\/api\/v1\/doc\/\d+$/, (r) =>
        r.request().url().endsWith(`/doc/${idKhoa}`)
            ? r.fulfill({ status: 403, json: { code: 'can_goi', kind: 'read', need: 'premium', message: 'Nội dung này thuộc gói Premium.' } })
            : r.fallback(),
    );

    await page.goto('/app/doc');
    const vung = page.getByRole('region', { name: 'Bài đọc' });
    await expect(vung.getByText(KHOA)).toHaveCount(1);
    await kiem(page, info, 'doc-co-khoa');

    // Dấu khoá đứng sau tên bài (ngoài link): bấm tên bài của dòng có dấu khoá
    await vung.getByRole('listitem').filter({ hasText: KHOA }).getByRole('link').first().click();
    await expect(page.getByText('Bài đọc này thuộc gói Premium.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Thử lại' })).toHaveCount(0);
    await chupDu(page, info, 'g4-tuan2-can-goi');
    await page.getByRole('link', { name: 'Xem gói Premium' }).click();
    await expect(page).toHaveURL(/\/app\/goi\?vi=read$/);
    await expect(page.getByText('Bài đọc này thuộc gói Premium.')).toBeVisible();
    await expect(page.getByText('Bạn đang dùng gói Free', { exact: true })).toBeVisible();
    await kiem(page, info, 'goi-free');

    await page.goto('/app/chu-de/banh-mi-tu-vung');
    await page.getByRole('button', { name: /^Đổi chế độ/ }).click();
    const cheDo = page.getByRole('navigation', { name: 'Chế độ học' });
    await expect(cheDo.getByRole('link', { name: /Listening/ })).toContainText(KHOA);
    await expect(cheDo.getByRole('link', { name: /Quiz/ })).not.toContainText(KHOA);
    // Đợt 27g: các chế độ nằm trong phiếu; đóng phiếu rồi xem hàng nút của danh sách
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    // Đợt 10: trang chủ đề chỉ có biểu tượng khoá, link tới màn Gói
    await expect(page.getByRole('link', { name: /^Tính năng tải về máy thuộc gói Premium\./ })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Tải về máy:/ })).toHaveCount(0);
    expect(loi).toEqual([]);
});
