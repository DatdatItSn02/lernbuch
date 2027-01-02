import { expect, test, type Locator, type Page } from '@playwright/test';
import { dangNhap, emailHoc, giaGiongDoc } from './phien';

// Mục tự kiểm 19 (G2): các màn của G2 dùng được chỉ bằng bàn phím. Trong file này không bấm chuột, không fill, không
// check: chỉ page.keyboard (Tab, Shift+Tab, Enter, Space, mũi tên, gõ chữ). Đăng nhập (dangNhap) chỉ là bước chuẩn bị.
// Tài khoản 18 của mỗi cỡ màn hình dùng được AI ngay, có chấm phát âm và báo lỗi (NguoiHocThuSeeder), AI giả.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 120_000 });

/** Bấm Tab tới khi phần tử nhận tiêu điểm; quá số lần thì hỏng (phần tử không tới được bằng bàn phím). */
async function tabToi(page: Page, dich: Locator, toiDa = 40) {
    await expect(dich).toBeVisible();
    for (let i = 0; i < toiDa; i++) {
        if (await dich.evaluate((el) => el === document.activeElement)) return;
        await page.keyboard.press('Tab');
    }
    await expect(dich, `không tới được bằng Tab sau ${toiDa} lần`).toBeFocused();
}

/** Mở một thẻ từ trang chủ đề, bằng Tab và Enter. */
async function moThe(page: Page, tu = 'das Brötchen') {
    await page.goto('/app/chu-de/banh-mi-tu-vung');
    await tabToi(page, page.getByRole('link', { name: tu, exact: true }), 80);
    await page.keyboard.press('Enter');
    await expect(page.locator('h1')).toHaveText(tu);
}

test('chỉ bàn phím: Dịch, đổi tab, Giải thích từ trên thẻ, chấm phát âm', async ({ page }, info) => {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(String(e)));
    const may = info.project.name;
    // Đợt 27f: nút micro chỉ có khi máy có bài mẫu để nghe (máy CI không có giọng tiếng Đức)
    await giaGiongDoc(page);
    await dangNhap(page, emailHoc(may, 18));

    // Dịch: tới ô, gõ, Ctrl+Enter gửi
    await page.goto('/app/hoi-ai');
    await expect(page.getByRole('heading', { level: 1, name: 'Hỏi AI' })).toBeVisible();
    await tabToi(page, page.getByLabel('Câu cần dịch'), 60);
    await page.keyboard.type(`Tôi muốn đặt bàn, bàn phím (${may}).`);
    await page.keyboard.press('Control+Enter');
    await expect(page.getByText(`Bản dịch (AI giả): Tôi muốn đặt bàn, bàn phím (${may}).`)).toBeVisible();

    // Hàng tab: tab đang chọn nhận tiêu điểm, mũi tên phải chọn tab kế
    await tabToi(page, page.getByRole('tab', { name: 'Dịch' }), 60);
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Sửa ngữ pháp' })).toBeFocused();
    await expect(page.getByRole('tab', { name: 'Sửa ngữ pháp' })).toHaveAttribute('aria-selected', 'true');

    // Thẻ từ: Tab tới dòng Giải thích từ này, Enter; tiêu điểm ở lại khối vừa có chữ, Tab đi tiếp vào nút của khối. Lời giải thích lưu
    // chung cho mọi người, nên mỗi cỡ màn hình một từ, và không trùng từ của ai.spec.ts
    const tu = may === 'may-tinh' ? 'backen' : 'süß';
    await moThe(page, tu);
    await tabToi(page, page.getByRole('button', { name: /^AI phân tích từ này/ }), 60);
    await page.keyboard.press('Enter');
    await expect(page.getByText(`Nghĩa của ${tu} (AI giả).`)).toBeVisible();
    await expect(page.getByRole('group', { name: 'AI phân tích từ này' })).toBeFocused();
    await tabToi(page, page.getByRole('group', { name: 'AI phân tích từ này' }).getByRole('button', { name: 'Báo lỗi lời giải thích' }), 5);

    // Chấm phát âm: Enter ở nút micro là ghi luôn, Enter ở nút Dừng
    await moThe(page);
    await tabToi(page, page.getByRole('button', { name: 'Đọc và chấm phát âm' }), 60);
    await page.keyboard.press('Enter');
    const dung = page.getByRole('button', { name: 'Dừng' });
    await expect(dung).toBeVisible();
    await expect(page.getByText(/Đang ghi 2\/\d+ giây/)).toBeVisible({ timeout: 5000 });
    await tabToi(page, dung, 10);
    await page.keyboard.press('Enter');
    await expect(page.getByText('Điểm phát âm')).toBeVisible({ timeout: 15_000 });

    expect(loi).toEqual([]);
});

test('chỉ bàn phím: báo lỗi một thẻ, gửi yêu cầu Liên hệ', async ({ page }, info) => {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(String(e)));
    const may = info.project.name;
    await dangNhap(page, emailHoc(may, 18));

    // Báo lỗi (đợt 27f: trong phiếu của nút ba chấm): Tab không ra khỏi phiếu, mũi tên chọn lý do; Huỷ trả tiêu điểm về nút ba chấm
    await moThe(page);
    const baCham = page.getByRole('button', { name: 'Thêm lựa chọn' });
    const phieu = page.getByRole('dialog', { name: 'Báo lỗi' });
    const moBaoLoi = async () => {
        await page.keyboard.press('Enter');
        await tabToi(page, page.getByRole('button', { name: 'Báo lỗi', exact: true }), 6);
        await page.keyboard.press('Enter');
        await expect(phieu).toBeVisible();
    };
    await tabToi(page, baCham, 80);
    await moBaoLoi();
    await tabToi(page, phieu.getByRole('button', { name: 'Huỷ' }), 15);
    await page.keyboard.press('Enter');
    await expect(phieu).toHaveCount(0);
    await expect(baCham).toBeFocused();

    await moBaoLoi();
    const lyDo = phieu.getByRole('group', { name: 'Lý do' }).getByRole('radio');
    await tabToi(page, lyDo.first(), 8);
    await page.keyboard.press('ArrowRight');
    await expect(lyDo.nth(1)).toBeChecked();
    await page.keyboard.press('Tab');
    await expect(page.getByLabel('Mô tả thêm')).toBeFocused();
    await page.keyboard.type(`Báo lỗi bằng bàn phím (${may})`);
    await tabToi(page, page.getByRole('button', { name: 'Gửi báo lỗi' }), 5);
    await page.keyboard.press('Enter');
    await expect(page.getByText('Đã gửi. Cảm ơn bạn.')).toBeVisible();
    // Tiêu điểm nằm ở nút Đóng dưới câu báo: Enter là đóng phiếu, về nút ba chấm
    await page.keyboard.press('Enter');
    await expect(phieu).toHaveCount(0);
    await expect(baCham).toBeFocused();

    // Liên hệ: tới từng ô bằng Tab, gõ, gửi
    const chuDe = `Bàn phím ${may} ${Date.now()}`;
    await page.goto('/app/lien-he');
    await expect(page.getByRole('heading', { level: 1, name: 'Liên hệ' })).toBeVisible();
    await tabToi(page, page.getByLabel('Chủ đề'), 60);
    await page.keyboard.type(chuDe);
    await tabToi(page, page.getByLabel('Loại'), 5);
    await tabToi(page, page.getByLabel('Nội dung'), 5);
    await page.keyboard.type('Câu ví dụ của thẻ das Brötchen có đúng không?');
    await tabToi(page, page.getByRole('button', { name: 'Gửi yêu cầu' }), 5);
    await page.keyboard.press('Enter');
    await expect(page.getByText(/Đã gửi yêu cầu/)).toBeVisible();
    await expect(page.getByRole('link', { name: chuDe })).toBeVisible();

    expect(loi).toEqual([]);
});
