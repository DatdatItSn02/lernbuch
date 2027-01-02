import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// Giải thích từ trên trình duyệt thật với AI giả (AI_DRIVER=fake): khai ngày sinh, đồng ý, AI viết, lưu lại cho mọi người (26/12/2026,
// docs/viec-giai-thich-chung.md); người chưa đủ tuổi; người không dùng AI xem bản đã lưu.
// Tài khoản 12 và 13 của mỗi cỡ màn hình nằm trong danh sách thử AI (NguoiHocThuSeeder). Mỗi bước: axe WCAG 2.2 AA ở
// giao diện sáng và tối, không tràn ngang, không lỗi trong console.

test.use({ storageState: { cookies: [], origins: [] } });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

function ghiLoi(page: Page) {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
    });
    return errors;
}

/** Sáng rồi tối (đổi data-theme ngay trên trang, giữ nguyên trạng thái đang có): axe, tràn ngang; chụp ảnh khi chạy [anh]. */
async function kiem(page: Page, info: TestInfo, ten: string) {
    // Đổi giao diện ngay trên trang: tắt hiệu ứng chuyển màu, không thì axe đo màu đang chuyển dở (lỗi tương phản giả)
    // Lên đầu trang: link nằm dưới thanh trên (sticky) thì axe báo target-size giả (G5 tuần 1 thêm nút Thêm vào bộ, trang dài hơn)
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    for (const theme of ['light', 'dark'] as const) {
        await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`), `${ten} (${theme})`).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `tràn ngang ở ${ten} (${theme})`).toBeLessThanOrEqual(0);
    }
    await page.evaluate(() => (document.documentElement.dataset.theme = 'light'));
    await chupDu(page, info, ten);
}

const nutGiaiThich = (page: Page) => page.getByRole('button', { name: /^AI phân tích từ này/ });
/** Khối giải thích trong tab Nghĩa và ví dụ. */
const khoi = (page: Page) => page.getByRole('tabpanel', { name: 'Nghĩa và ví dụ' }).getByRole('group', { name: 'AI phân tích từ này' });

async function moThe(page: Page, front: string) {
    await page.goto('/app/chu-de/banh-mi-tu-vung');
    await page.getByRole('link', { name: front, exact: true }).click();
    await expect(page.locator('h1')).toHaveText(front);
}

async function chonNgaySinh(page: Page, ngay: string, thang: string, nam: string) {
    await page.getByLabel('Ngày', { exact: true }).selectOption(ngay);
    await page.getByLabel('Tháng', { exact: true }).selectOption(thang);
    await page.getByLabel('Năm', { exact: true }).selectOption(nam);
    await page.getByRole('button', { name: 'Tiếp tục' }).click();
}

test('khai ngày sinh, đồng ý trong phiếu, AI viết lời giải thích ngay trong tab Nghĩa; tải lại trang thì còn đó, không hỏi lại', async ({ page }, info) => {
    const errors = ghiLoi(page);
    // Mỗi cỡ màn hình một từ: lời giải thích lưu chung cho mọi người, hai cỡ chạy song song sẽ thấy bản của nhau
    const tu = info.project.name === 'may-tinh' ? 'das Brötchen' : 'das Brot';
    let lanHoi = 0;
    page.on('request', (r) => {
        if (r.url().endsWith('/ai/giai-thich-tu')) lanHoi++;
    });
    await dangNhap(page, emailHoc(info.project.name, 12));

    await moThe(page, tu);
    await expect(page.getByRole('tab')).toHaveText(['Nghĩa và ví dụ', 'Ngữ pháp', 'Ghi chú']);
    await kiem(page, info, 'ai-moi-giai-thich');
    await nutGiaiThich(page).click();
    const phieu = page.getByRole('dialog', { name: 'AI phân tích từ này' });
    await expect(phieu.getByRole('heading', { name: 'Ngày sinh của bạn' })).toBeVisible();
    await kiem(page, info, 'ai-ngay-sinh');

    await chonNgaySinh(page, '15', '6', '1995');
    await expect(phieu.getByRole('heading', { name: 'Trước khi dùng AI' })).toBeFocused();
    await kiem(page, info, 'ai-dong-y');

    await phieu.getByRole('button', { name: 'Tôi đồng ý' }).click();
    await expect(khoi(page).getByText(`Nghĩa của ${tu} (AI giả).`)).toBeVisible();
    await expect(phieu).toHaveCount(0);
    await expect(khoi(page).getByRole('heading', { level: 2, name: 'AI phân tích từ này' })).toBeVisible();
    // Người dùng 01/01/2027: thẻ đã có ví dụ riêng, AI không viết thêm
    await expect(khoi(page).getByText('Thêm ví dụ')).toHaveCount(0);
    await expect(khoi(page).getByText('Lỗi thường gặp')).toBeVisible();
    await expect(khoi(page).getByText('Nội dung do AI viết, có thể có sai sót.')).toBeVisible();
    await expect(nutGiaiThich(page)).toHaveCount(0);
    await kiem(page, info, 'ai-ket-qua');
    expect(lanHoi).toBe(1);

    await page.reload();
    await expect(khoi(page).getByText(`Nghĩa của ${tu} (AI giả).`)).toBeVisible();
    await expect(khoi(page).getByText('Miễn phí')).toBeVisible();
    await expect(nutGiaiThich(page)).toHaveCount(0);
    expect(lanHoi).toBe(1);

    expect(errors).toEqual([]);
});

test('chưa đủ 18 tuổi: phiếu nói rõ; đóng phiếu, tải lại thì thẻ từ không còn mời dùng AI', async ({ page }, info) => {
    const errors = ghiLoi(page);
    await dangNhap(page, emailHoc(info.project.name, 13));

    await moThe(page, 'das Mehl');
    await nutGiaiThich(page).click();
    const phieu = page.getByRole('dialog', { name: 'AI phân tích từ này' });
    await chonNgaySinh(page, '1', '1', String(new Date().getFullYear() - 10));
    await expect(phieu.getByText('AI chỉ dành cho người từ 18 tuổi. Các phần học khác bạn vẫn dùng bình thường.')).toBeVisible();
    await kiem(page, info, 'ai-chua-du-tuoi');
    await phieu.getByRole('button', { name: 'Đóng' }).click();
    await expect(phieu).toHaveCount(0);
    await expect(nutGiaiThich(page)).toHaveCount(0);

    await page.reload();
    await expect(page.locator('h1')).toHaveText('das Mehl');
    await expect(page.getByRole('tab', { name: 'Nghĩa và ví dụ' })).toBeVisible();
    await expect(nutGiaiThich(page)).toHaveCount(0);

    expect(errors).toEqual([]);
});

test('từ đã có lời giải thích: người không dùng AI cũng thấy ngay; máy tính cuộn đọc thì từ và nút nghe đứng yên; báo lỗi được', async ({ page }, info) => {
    const errors = ghiLoi(page);
    let lanHoi = 0;
    page.on('request', (r) => {
        if (r.url().endsWith('/ai/giai-thich-tu')) lanHoi++;
    });
    // Tài khoản học thường, AI chưa mở. Lời giải thích của "dreißig" ghi sẵn ở NoiDungThuSeeder::giaiThichAiMau
    await dangNhap(page, emailHoc(info.project.name, 34));
    await page.goto('/app/tra-tu');
    await page.getByRole('searchbox', { name: 'Tra từ tiếng Đức, Việt, Anh hoặc Trung' }).fill('dreißig');
    const dau = page.getByRole('region', { name: 'Tra từ' }).getByRole('listitem').first().getByRole('link');
    await expect(dau).toHaveText('dreißig');
    await expect(dau.locator('[data-dau-ai]')).toBeVisible();
    await expect(dau).toHaveAccessibleDescription(/AI phân tích miễn phí/);
    await expect(page.getByText('Từ có dấu này:')).toBeVisible();
    await dau.click();
    await expect(page.locator('h1')).toHaveText('dreißig');

    await expect(khoi(page).getByText('Số ba mươi.')).toBeVisible();
    await expect(khoi(page).getByText('Miễn phí')).toBeVisible();
    await expect(khoi(page).locator('strong')).toHaveText(['dreizig']);
    // Bản mẫu lưu kiểu cũ, còn hai câu ví dụ trong database: không hiện ra nữa
    await expect(khoi(page).getByText('Das kostet dreißig Euro.')).toHaveCount(0);
    expect(lanHoi).toBe(0);
    await kiem(page, info, 'ai-co-san');

    if (info.project.name === 'may-tinh') {
        // Màn thấp để cột phải dài hơn màn: cuộn tới cuối mà từ và nút Nghe vẫn nằm trong màn
        await page.setViewportSize({ width: 1280, height: 520 });
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await expect(khoi(page).getByText('Nội dung do AI viết, có thể có sai sót.')).toBeInViewport();
        await expect(page.locator('h1')).toBeInViewport();
        await expect(page.getByRole('button', { name: 'Nghe', exact: true })).toBeInViewport();
    }

    await khoi(page).getByRole('button', { name: 'Báo lỗi lời giải thích' }).click();
    const phieu = page.getByRole('dialog', { name: 'Báo lỗi' });
    await phieu.getByRole('radio', { name: 'Sai nghĩa' }).check();
    await phieu.getByRole('button', { name: 'Gửi báo lỗi' }).click();
    await expect(phieu.getByText('Đã gửi. Cảm ơn bạn.')).toBeVisible();
    await phieu.getByRole('button', { name: 'Đóng' }).last().click();
    await expect(phieu).toHaveCount(0);

    expect(errors).toEqual([]);
});
