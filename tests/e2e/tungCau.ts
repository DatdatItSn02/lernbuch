import { expect, type Locator, type Page } from '@playwright/test';

// Câu hỏi bài đọc, nghe hiểu. Điện thoại: từng câu một (components/CauHoiTungCau.tsx, đợt 18c). Máy tính từ 30/12: mỗi trang ba câu, chọn là
// chấm ngay, làm hết thì tự gửi (components/CauHoiCaTrang.tsx).

/** Khung hiện cả trang câu hỏi (máy tính). Gọi sau moCauHoi. */
export const laCaTrang = async (page: Page) => (await page.locator('[data-cau-hoi-ca-trang]').count()) > 0;

/** 30/12: bài đọc có ba chặng (Từ vựng, Bài đọc, Câu hỏi), mỗi lúc một chặng. */
export const sangChang = (page: Page, ten: RegExp) => page.getByRole('navigation', { name: 'Các phần của bài' }).getByRole('button', { name: ten }).click();

/** Máy tính: mỗi trang ba câu; bấm sang trang tới khi thấy câu này. */
export async function hienCau(page: Page, cau: Locator) {
    const sau = page.getByRole('button', { name: 'Các câu sau' });
    for (let i = 0; i < 20 && !(await cau.isVisible()); i++) await sau.click();
    await expect(cau).toBeVisible();
}

/** Bài đọc: sang chặng câu hỏi. Điện thoại: mở ngăn kéo câu hỏi nếu đang thu; máy tính không có tay nắm. */
export async function moCauHoi(page: Page) {
    if (await page.getByRole('navigation', { name: 'Các phần của bài' }).count()) await sangChang(page, /^Câu hỏi/);
    await expect(page.locator('[data-cau-hoi-ca-trang], [data-ngan-keo]').first()).toBeVisible();
    const nut = page.getByRole('button', { name: /Mở câu hỏi/ });
    if (await nut.isVisible()) await nut.click();
    await expect(page.getByRole('region', { name: 'Câu hỏi', exact: true }).getByRole('heading').first()).toBeVisible();
}

/** Bài ngữ pháp trên máy tính (29/12) mỗi lúc một hai điểm: bấm "Phần tiếp theo" tới khi thấy phần cần xem. Điện thoại hiện cả bài nên không bấm gì. */
export async function toiPhan(page: Page, can: Locator) {
    const ke = page.getByRole('button', { name: /^(Phần tiếp theo|Next part)$/ });
    await expect(page.getByRole('article').first()).toBeVisible();
    for (let i = 0; i < 12 && !(await can.first().isVisible()) && (await ke.isVisible()); i++) await ke.click();
    await expect(can.first()).toBeVisible();
}

export async function thuCauHoi(page: Page) {
    const nut = page.getByRole('button', { name: /Thu gọn câu hỏi/ });
    if (await nut.isVisible()) await nut.click();
}

/** Chọn một đáp án của câu đang hiện (radio nằm trong nhãn, bấm vào nhãn như người dùng). */
export async function chonDap(page: Page, dap: string, cau: Page | Locator = page) {
    if (await laCaTrang(page)) return cau.locator('button[data-lc]').filter({ hasText: new RegExp(`^${dap.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).click();
    await page.locator('[data-lc]').filter({ has: page.getByRole('radio', { name: dap, exact: true }) }).click();
}

/** Chấm câu đang hiện rồi sang câu sau; câu cuối thì xem kết quả. dung: đúng hay sai như chờ đợi. */
export async function cham(page: Page, dung: boolean) {
    const khung = page.getByRole('region', { name: 'Câu hỏi', exact: true });
    await khung.getByRole('button', { name: 'Kiểm tra' }).click();
    await expect(khung.getByRole('status')).toHaveText(dung ? 'Đúng' : 'Chưa đúng');
}

export async function sangCau(page: Page) {
    await page.getByRole('button', { name: /^(Câu tiếp|Xem kết quả)$/ }).click();
}
