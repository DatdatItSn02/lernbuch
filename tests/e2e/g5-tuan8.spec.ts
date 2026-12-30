import { expect, test, type Page } from '@playwright/test';
import { dangNhap, dongMuc, emailHoc, giaGiongDoc } from './phien';
import { batDauPhanThi, chonCau, ghiLoi, goXong, kiemMan, nopPhanThi, vaoPhongThi, xemKetQua } from './thi';

// G5 tuần 8, mục tự kiểm 13 trên trình duyệt thật, hai cỡ màn hình, tài khoản 32 (AI dùng được ngay, gói Premium; NguoiHocThuSeeder
// xoá lượt làm đề, bài viết, lượt nói, tiến độ đọc mỗi lần chạy; đề mẫu "Übungstest A1" ở NoiDungThuSeeder::deLuyenMau). Từ đợt 26
// đề làm ở chế độ thi (docs/viec-de-thi-dot-26.md): bốn phần thi chung một đồng hồ 20 phút, bài nghe kiểu file đọc bằng giọng của
// máy theo lời thoại (hai lần), AI giả chấm bài viết, micro giả của Chromium và bộ chấm giả ở máy chủ cho bài nói (chữ app nghe được
// hiện trong lúc ghi). Đọc 2/3 câu đúng (17/25), nghe 2/2 (25/25), viết 16/20 (20/25), nói 90 (23/25): tổng 85%, đạt.
// Mọi màn đạt WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console, không vi phạm CSP.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 240_000 });

const BAI_VIET = 'Liebe Lena, ich habe am Samstag Geburtstag und mache eine Party. Kommst du? Viele Grüße, Anna';
const LOI_THOAI = ['Guten Morgen.', 'Ich hätte gern einen Kaffee.', 'Danke schön.'];

/** Đợt 21: đề tự ghép nằm trong khối gấp khi cấp đã có đề thi thử. */
async function moDeKhac(page: Page) {
    await page.locator('summary').filter({ hasText: 'Đề khác' }).click();
}

test('Bài tập → Đề luyện → làm đề ở chế độ thi, AI chấm Viết và Nói, nộp bằng bàn phím → kết quả 85%, đạt; danh sách và Tiến độ', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await giaGiongDoc(page);
    await page.addInitScript(() => {
        (window as unknown as { __csp: string[] }).__csp = [];
        document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await dangNhap(page, emailHoc(info.project.name, 32));

    await page.goto('/app/bai-tap');
    await page.getByRole('navigation', { name: 'Cách luyện' }).getByRole('link', { name: /^Prüfung/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Đề luyện' })).toBeVisible();
    await moDeKhac(page);
    const deA1 = page.getByRole('link', { name: /^Übungstest A1/ });
    await expect(deA1).toHaveAttribute('title', 'A1 · 20 phút · 4 phần');
    await expect(dongMuc(page, /^Übungstest A1/).locator('[data-ket-qua]')).toHaveCount(0);
    await kiemMan(page, info, 'g5-danh-sach');
    await deA1.click();

    // Trang bìa: đề không theo họ đề nào nên bốn phần thi chung một đồng hồ; tài khoản dùng được AI
    await expect(page.getByRole('heading', { level: 1, name: 'Übungstest A1' })).toBeVisible();
    await expect(page.locator('[data-phan-thi]').getByRole('listitem')).toHaveText(['LesenĐọc', 'HörenNghe', 'SchreibenViết', 'SprechenNói']);
    await expect(page.getByText('Cả đề 20 phút')).toBeVisible();
    await expect(page.getByText('Đạt từ 60%')).toBeVisible();
    await expect(page.getByText('Hết giờ, bài sẽ tự động nộp.')).toBeVisible();
    await expect(page.getByText('Viết và Nói do AI chấm sau khi bạn nộp.')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Bắt đầu thi/ })).toBeEnabled({ timeout: 20_000 });
    await kiemMan(page, info, 'g5-bia');
    await vaoPhongThi(page);

    // Đọc: hai câu đúng, một câu sai. Không chấm từng câu, không tra từ, không có đường sang thư viện bài đọc
    await expect(page.getByText('Đọc · cả đề 20 phút')).toBeVisible();
    await batDauPhanThi(page, 'Lesen', 'Đọc');
    await expect(page.getByRole('timer')).toHaveText(/^(20:00|19:5\d)$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Im Supermarkt' })).toBeVisible();
    await chonCau(page, 1, 'Anna kauft im Supermarkt ein.');
    await chonCau(page, 2, 'die Milch');
    await chonCau(page, 3, 'bar');
    await expect(page.getByRole('button', { name: 'Kiểm tra' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Bài khác|Về đề thi/ })).toHaveCount(0);
    await kiemMan(page, info, 'g5-doc');
    await nopPhanThi(page, 'Đọc', { nhac: 'Bạn đã làm đủ. Nộp rồi thì bạn không quay lại phần này được nữa.' });

    // Nghe: bài kiểu file, trong đề máy đọc lời thoại hai lần rồi thôi; đồng hồ của cả đề chạy tiếp, không về 20:00
    await expect(page.getByText('Đã nộp phần Đọc')).toBeVisible({ timeout: 20_000 });
    await batDauPhanThi(page, 'Hören', 'Nghe');
    await expect(page.getByRole('timer')).toHaveText(/^1\d:\d\d$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Im Café' })).toBeVisible();
    const may = page.locator('[data-may-nghe]');
    await expect(may).toContainText('1 đoạn');
    await expect(may).toContainText('Mỗi đoạn nghe hai lần');
    // Lời thoại là đáp án: trong đề không hiện
    await expect(page.getByText('Ich hätte gern einen Kaffee.')).toHaveCount(0);
    await may.getByRole('button', { name: 'Nghe', exact: true }).click();
    await expect(may).toHaveAttribute('data-o', 'xong', { timeout: 20_000 });
    await expect(may).toContainText('Đã phát xong Im Café');
    await expect(may.getByRole('button')).toHaveCount(0);
    expect(await page.evaluate(() => (window as unknown as { __daDoc: { text: string; rate: number }[] }).__daDoc)).toEqual([...LOI_THOAI, ...LOI_THOAI].map((text) => ({ text, rate: 0.95 })));
    await chonCau(page, 1, 'einen Kaffee');
    await chonCau(page, 2, 'Morgen');
    await kiemMan(page, info, 'g5-nghe');
    await nopPhanThi(page, 'Nghe', { nhac: 'Bạn đã làm đủ. Nộp rồi thì bạn không quay lại phần này được nữa.' });

    // Viết: bài không có "deshalb" (AI giả 16/20); gửi AI chấm lúc nộp phần Viết, điểm chỉ hiện ở trang kết quả
    await expect(page.getByText('Đã nộp phần Nghe')).toBeVisible({ timeout: 20_000 });
    await batDauPhanThi(page, 'Schreiben', 'Viết');
    await expect(page.getByRole('heading', { level: 2, name: 'E-Mail: Einladung zum Geburtstag' })).toBeVisible();
    await page.getByLabel('Bài viết của bạn').click();
    await page.keyboard.type(BAI_VIET);
    await expect(page.getByText('16 từ · cần khoảng 30')).toBeVisible();
    await goXong(page);
    await kiemMan(page, info, 'g5-viet');
    await nopPhanThi(page, 'Viết');
    await expect(page.getByText(/Tổng điểm/)).toHaveCount(0);

    // Nói: ghi âm chừng năm giây; chữ app nghe được hiện ngay trong lúc nói (máy chủ nhận chữ từng đoạn), ghi xong thì gửi AI chấm
    await expect(page.getByText('Đã nộp phần Viết')).toBeVisible({ timeout: 20_000 });
    await batDauPhanThi(page, 'Sprechen', 'Nói');
    const khoi = page.locator('[data-khoi-ghi]');
    await expect(khoi.getByText('Chỉ ghi một lần. Bạn nói đến đâu, phần chữ hiện đến đó.')).toBeVisible();
    await kiemMan(page, info, 'g5-noi-cho');
    await khoi.getByRole('button', { name: 'Ghi âm' }).click();
    await expect(khoi).toHaveAttribute('data-o', 'ghi');
    await expect(khoi.locator('[data-nghe-duoc]')).toContainText('Ich heiße Anna und ich komme aus Vietnam.', { timeout: 20_000 });
    await expect(khoi.getByRole('status')).toHaveText(/Đang ghi ([5-9]|[12]\d)\/30 giây/, { timeout: 20_000 });
    await khoi.getByRole('button', { name: 'Dừng', exact: true }).click();
    await expect(khoi).toHaveAttribute('data-o', 'xong', { timeout: 20_000 });
    await expect(khoi.locator('[data-nghe-duoc]')).toContainText('Ich heiße Anna und ich komme aus Vietnam.');
    await expect(khoi.getByText('AI chấm sau khi bạn nộp phần Nói.')).toBeVisible();
    await expect(khoi.getByRole('button', { name: 'Ghi lại' })).toHaveCount(0);
    await kiemMan(page, info, 'g5-noi-da-ghi');

    // Nộp phần cuối bằng bàn phím: chờ AI chấm xong rồi ra kết quả, tiêu điểm ở tên trang
    const nop = page.getByRole('navigation', { name: 'Chuyển phần' }).getByRole('button', { name: 'Nộp phần Nói' });
    await expect(nop).toHaveAttribute('data-chinh', '');
    await nop.press('Enter');
    await page.getByRole('dialog', { name: 'Nộp phần Nói?' }).getByRole('button', { name: 'Nộp', exact: true }).press('Enter');
    await xemKetQua(page, { diem: '85%', dau: 'dat', phan: { Lesen: '17/25', Hören: '25/25', Schreiben: '20/25', Sprechen: '23/25' } });
    await expect(page.getByText('Viết và Nói do AI chấm, để tham khảo.')).toBeVisible();
    await kiemMan(page, info, 'g5-ket-qua');

    // Xem lại: phần AI chấm có bài của mình, điểm từng tiêu chí và một chỗ cần sửa; bài nói có chữ máy chủ nghe được
    await page.getByRole('button', { name: 'Xem lại bài làm' }).click();
    const viet = page.locator('[data-xem-phan="write"]');
    await expect(viet.getByText('AI chấm')).toBeVisible();
    await expect(viet.locator('[data-xem-ai]').getByText(BAI_VIET)).toBeVisible({ timeout: 20_000 });
    const noi = page.locator('[data-xem-phan="speak"]');
    await expect(noi.getByText('AI chấm')).toBeVisible();
    await expect(noi.locator('[data-xem-ai]')).toContainText('weil ich in Deutschland arbeiten möchte.', { timeout: 20_000 });
    await expect(page.locator('[data-xem-phan="read"] [data-cau="3"] [data-o="sai"]')).toContainText('Bạn chọn');
    await expect(page.locator('[data-xem-phan="read"] [data-cau="3"] [data-o="dung"]')).toContainText('mit Karte');
    await kiemMan(page, info, 'g5-xem-lai');

    await page.getByRole('link', { name: 'Đề khác' }).click();
    await moDeKhac(page);
    await expect(dongMuc(page, /^Übungstest A1/).locator('[data-ket-qua="dat"]')).toHaveText('85%');

    // Dòng gợi ý kỹ năng (giao diện L: ở màn Tiến độ)
    await page.goto('/app/thanh-tich');
    await expect(page.getByRole('link', { name: /^Nên luyện / })).toBeVisible();

    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
    expect(loi).toEqual([]);
});
