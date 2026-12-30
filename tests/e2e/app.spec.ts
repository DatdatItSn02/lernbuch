import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { chupDu } from './phien';

// App học trên trình duyệt thật, cỡ máy tính và cỡ điện thoại: không tràn ngang, không lỗi console, đạt WCAG 2.2 AA
// theo axe ở cả giao diện sáng và tối, dùng được bằng bàn phím. Mọi trang đọc API với nội dung mẫu nhỏ (NoiDungThuSeeder).
// Thẻ từ có id tự tăng nên ở noi-dung.spec.ts, mở qua trang chủ đề. Phiên học có chấm thẻ ở hoc.spec.ts, che-do.spec.ts
// (tài khoản riêng); ở đây chỉ mở câu đầu của từng chế độ, không chấm.

// [tên, đường dẫn, tên ảnh khi chụp đủ (tests/e2e/phien.ts, ANH_DU)]
const SCREENS = [
    ['Hôm nay', '/app/hom-nay', 'hom-nay'],
    ['Học', '/app/hoc', 'hoc'],
    ['Học: Flashcard', '/app/hoc?che-do=flashcard&chu-de=banh-mi-tu-vung', 'hoc-flashcard'],
    ['Học: Quiz', '/app/hoc?che-do=quiz&chu-de=banh-mi-tu-vung', 'hoc-quiz'],
    ['Học: Listening', '/app/hoc?che-do=listening&chu-de=banh-mi-tu-vung', 'hoc-listening'],
    ['Học: Typing', '/app/hoc?che-do=typing&chu-de=banh-mi-tu-vung', 'hoc-typing'],
    ['Học: Ghép cặp', '/app/hoc?che-do=match&chu-de=banh-mi-tu-vung', 'hoc-ghep-cap'],
    ['Học: Hỗn hợp', '/app/hoc?che-do=mixed&chu-de=banh-mi-tu-vung', 'hoc-hon-hop'],
    ['Học: Đặt câu', '/app/hoc?che-do=sentence&chu-de=banh-mi-tu-vung', 'hoc-dat-cau'],
    ['Chủ đề', '/app/chu-de', 'chu-de'],
    ['Giao tiếp', '/app/giao-tiep', 'giao-tiep'],
    ['Trang chủ đề', '/app/chu-de/banh-mi-tu-vung', 'trang-chu-de'],
    ['Tra từ', '/app/tra-tu?q=brot', 'tra-tu'],
    ['Tra từ, lịch sử', '/app/tra-tu', 'tra-tu-lich-su'],
    ['Sổ tay', '/app/so-tay', 'so-tay'],
    ['Cài đặt', '/app/cai-dat', 'cai-dat'],
    ['Cài đặt, Hiển thị', '/app/cai-dat/hien-thi', 'cai-dat-hien-thi'],
    ['Cài đặt, Việc học', '/app/cai-dat/viec-hoc', 'cai-dat-viec-hoc'],
    ['Cài đặt, Nhắc học', '/app/cai-dat/nhac-hoc', 'cai-dat-nhac-hoc'],
    ['Cài đặt, Gói và tài khoản', '/app/cai-dat/tai-khoan', 'cai-dat-tai-khoan'],
    ['Cài đặt, App và dữ liệu', '/app/cai-dat/app', 'cai-dat-app'],
    ['Cài đặt, Trợ giúp', '/app/cai-dat/tro-giup', 'cai-dat-tro-giup'],
    ['Ngữ pháp', '/app/ngu-phap', 'ngu-phap'],
    ['Bài ngữ pháp', '/app/ngu-phap/g-A1-22', 'bai-ngu-phap'],
    ['Bài tập', '/app/bai-tap', 'bai-tap'],
    ['Bài tập (danh sách bộ)', '/app/bai-tap/bo', 'bai-tap-bo'],
    ['Bài tập, Ôn tập', '/app/bai-tap/bo?tab=on-tap', 'bai-tap-on-tap'],
    ['Số nhiều', '/app/so-nhieu', 'so-nhieu'],
    ['Bảng động từ', '/app/dong-tu', 'bang-dong-tu'],
    ['Không tìm thấy', '/app/khong-co', 'khong-tim-thay'],
    ['Chủ đề không có', '/app/chu-de/khong-co', 'chu-de-khong-co'],
] as const;

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function open(page: Page, path: string, theme: 'light' | 'dark' = 'light') {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text());
    });
    // Cài đặt được lưu trong tài khoản: đặt giao diện như một thay đổi đang chờ gửi (lernbuch.caidat.cho) để thắng bản trên máy chủ
    await page.addInitScript((t) => {
        window.localStorage.setItem('lernbuch.caidat.v1', JSON.stringify({ theme: t }));
        window.localStorage.setItem('lernbuch.caidat.cho', JSON.stringify({ theme: t }));
    }, theme);
    await page.goto(path);
    await expect(page.locator('#app')).not.toBeEmpty();
    // Trang đọc API: chờ có tiêu đề trang (h1) và hết chữ "Đang tải…"
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByText('Đang tải…')).toHaveCount(0);
    await page.evaluate(() => document.fonts.ready);
    return errors;
}

async function axe(page: Page) {
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
}

for (const theme of ['light', 'dark'] as const) {
    for (const [name, path, anh] of SCREENS) {
        test(`${name} (${theme === 'light' ? 'sáng' : 'tối'}): không tràn ngang, không lỗi, đạt WCAG 2.2 AA`, async ({ page }, info) => {
            const errors = await open(page, path, theme);
            await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
            await expect(page.locator('h1')).toHaveCount(1);
            const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
            expect(overflow, 'tràn ngang (px)').toBeLessThanOrEqual(0);
            expect(await axe(page)).toEqual([]);
            // Trang chủ đề không có: API trả 404 là đúng, trình duyệt ghi dòng "Failed to load resource" vào console
            const coY = path === '/app/chu-de/khong-co' ? /status of 404/ : null;
            expect(errors.filter((e) => !coY?.test(e))).toEqual([]);
            await chupDu(page, info, `app-${anh}-${theme}`);
        });
    }
}

test('trang chủ đề: phím / vào ô tìm, máy chủ lọc khi ngừng gõ (không dấu vẫn ra), che rồi chạm cả ô để xem, sang trang 2', async ({ page }) => {
    await open(page, '/app/chu-de/so-dem-tu-vung');
    const o = page.locator('[data-o-tu]');
    await expect(o).toHaveCount(20);
    await page.keyboard.press('/');
    await expect(page.getByRole('searchbox', { name: 'Tìm trong chủ đề' })).toBeFocused();
    await page.keyboard.type('zwolf');
    await expect(page).toHaveURL(/tim=zwolf/);
    await expect(o).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'zwölf' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(o).toHaveCount(20);
    // Đợt 27g: một chạm là che nghĩa; đổi sang che tiếng Đức ở hàng hiện ra dưới nút
    await page.getByRole('button', { name: 'Che nghĩa để tự kiểm tra' }).click();
    await expect(page.getByText('số hai', { exact: true })).toHaveCount(0);
    await page.getByRole('radio', { name: 'Tiếng Đức', exact: true }).check();
    const cao = (await o.nth(2).boundingBox())!.height;
    await page.getByRole('button', { name: 'Xem tiếng Đức của “số hai”' }).click();
    await expect(page.getByRole('link', { name: 'zwei', exact: true })).toBeVisible();
    // Ô không đổi chiều cao lúc hiện ra, nên danh sách không nhảy
    expect(Math.abs((await o.nth(2).boundingBox())!.height - cao)).toBeLessThanOrEqual(1);
    expect(await axe(page)).toEqual([]);
    await page.getByRole('link', { name: 'Trang sau' }).click();
    await expect(o).toHaveCount(5);
    await expect(page).toHaveURL(/trang=2$/);
});

test('font của app học đã nạp: Wix Madefor Display cho tiêu đề, Wix Madefor Text cho chữ', async ({ page }) => {
    await open(page, '/app/hom-nay');
    const fonts = await page.evaluate(() => ({
        loaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/["']/g, '')),
        h1: getComputedStyle(document.querySelector('h1')!).fontFamily,
        body: getComputedStyle(document.body).fontFamily,
    }));
    expect(fonts.loaded).toContain('Wix Madefor Text');
    expect(fonts.loaded).not.toContain('Nunito');
    expect(fonts.h1).toMatch(/^"?Wix Madefor Display/);
    expect(fonts.body).toMatch(/^"?Wix Madefor Text/);
});

test('giao diện Theo máy (đợt 27h): theo bản sáng tối của máy ngay từ khung hình đầu, đổi khi máy đổi', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.addInitScript(() => {
        window.localStorage.setItem('lernbuch.caidat.v1', JSON.stringify({ theme: 'auto' }));
        window.localStorage.setItem('lernbuch.caidat.cho', JSON.stringify({ theme: 'auto' }));
    });
    // Chặn code của app: chỉ còn đoạn script trong trang đặt bản sáng tối trước khi vẽ
    await page.route('**/build/assets/*.js', (r) => r.abort());
    await page.goto('/app/cai-dat/hien-thi');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.unroute('**/build/assets/*.js');
    await page.reload();
    await expect(page.getByRole('radio', { name: 'Theo máy' })).toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('giao diện tối lưu lại sau khi tải lại trang', async ({ page }) => {
    await page.goto('/app/cai-dat/hien-thi');
    await page.getByText('Tối', { exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});
