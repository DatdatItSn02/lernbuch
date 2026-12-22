import { expect, type Page } from '@playwright/test';

// Giao diện L, đợt 18c: câu hỏi bài đọc, nghe hiểu trả lời từng câu (components/CauHoiTungCau.tsx).

/** Điện thoại: mở ngăn kéo câu hỏi nếu đang thu; máy tính không có tay nắm. */
export async function moCauHoi(page: Page) {
    const nut = page.getByRole('button', { name: /Mở câu hỏi/ });
    if (await nut.isVisible()) await nut.click();
    await expect(page.getByRole('region', { name: 'Câu hỏi', exact: true }).getByRole('heading').first()).toBeVisible();
}

export async function thuCauHoi(page: Page) {
    const nut = page.getByRole('button', { name: /Thu câu hỏi lại/ });
    if (await nut.isVisible()) await nut.click();
}

/** Chọn một đáp án của câu đang hiện (radio nằm trong nhãn, bấm vào nhãn như người dùng). */
export async function chonDap(page: Page, dap: string) {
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
