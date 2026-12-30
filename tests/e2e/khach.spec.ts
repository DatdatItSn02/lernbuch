import { expect, test } from '@playwright/test';
import { chupDu, giaGiongDoc } from './phien';
import { batDauPhanThi, chonCau, ghiLoi, goXong, kiemMan, nopPhanThi, sangTeil, vaoPhongThi, xemKetQua } from './thi';

// Vai khách xem thử, trên máy chủ thứ hai của playwright.config.ts (đăng nhập tắt như web thật; dự án "khach", cỡ điện thoại).
// 24/12/2026: khách dùng đủ tính năng (config app.khach_day_du mặc định bật). Hai lần người dùng báo "vào đề không làm được gì"
// đều là lỗi chỉ có ở vai khách: kịch bản này đi đúng đường đó. Đợt 26 (docs/viec-de-thi-dot-26.md): khách làm trọn một đề ở chế độ
// thi, kể cả bật AI chấm ngay tại trang bìa (ngày sinh và lời đồng ý của khách nằm trong cookie của trình duyệt).

test.describe.configure({ mode: 'serial', timeout: 240_000 });

const BAI_VIET = 'Guten Tag, ich bin neu in der Stadt, deshalb möchte ich im Verein Volleyball spielen. Ich habe am Montag und am Mittwoch Zeit. Was kostet der Verein? Viele Grüße, Minh';

test('GET toi của khách: shared, không có guest, có chuỗi ngày, gói bậc 2 trở lên', async ({ request }) => {
    const r = await request.get('/api/v1/toi', { headers: { Accept: 'application/json' } });
    expect(r.status()).toBe(200);
    const d = (await r.json()).data;

    expect(d.email).toBe('khach-xem-thu@lernbuch.invalid');
    expect(d.shared).toBe(true);
    expect(d.guest).toBeUndefined();
    expect(typeof d.streak).toBe('number');
    expect(d.plan.tier).toBeGreaterThanOrEqual(2);
});

test('khách làm đề thi thử A1 ở chế độ thi: bật AI chấm từ trang bìa, bốn phần thi, AI chấm bài viết, kết quả và xem lại', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await giaGiongDoc(page);

    await page.goto('/app/de-luyen');
    await page.getByRole('region', { name: 'Goethe-Format A1' }).getByRole('link', { name: /Übungstest 1/ }).click();

    // Trang bìa của khách: có nút bắt đầu (không phải chế độ chỉ xem); AI chưa bật cho trình duyệt này nên mời bật
    await expect(page.getByRole('heading', { level: 1, name: 'Goethe-Format A1' })).toBeVisible();
    await expect(page.locator('[data-chi-xem]')).toHaveCount(0);
    await expect(page.getByText('Viết và Nói: bạn tự chấm theo bài mẫu.')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Bắt đầu thi/ })).toBeEnabled({ timeout: 20_000 });
    await kiemMan(page, info, 'khach-bia');

    // Bật AI chấm ngay tại trang bìa: khai ngày sinh, đồng ý, rồi dòng luật đổi sang AI chấm
    await page.getByRole('button', { name: 'Bật AI chấm' }).click();
    const cong = page.getByRole('dialog', { name: 'Bật AI chấm' });
    await cong.getByLabel('Ngày', { exact: true }).selectOption('15');
    await cong.getByLabel('Tháng', { exact: true }).selectOption('6');
    await cong.getByLabel('Năm', { exact: true }).selectOption('1990');
    await cong.getByRole('button', { name: 'Tiếp tục' }).click();
    await cong.getByRole('button', { name: 'Tôi đồng ý' }).click();
    await expect(cong.getByText('AI đã bật. Đề này sẽ do AI chấm.')).toBeVisible();
    await cong.getByRole('button', { name: 'Đóng' }).last().click();
    await expect(page.getByText('Viết và Nói do AI chấm sau khi bạn nộp.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bật AI chấm' })).toHaveCount(0);
    await vaoPhongThi(page);

    // Nghe: bài tự phát; trả lời một câu rồi nộp cả phần qua phiếu trả lời
    await batDauPhanThi(page, 'Hören', 'Nghe');
    await expect(page.getByRole('timer')).toHaveText(/^(20:00|19:5\d)$/);
    const may = page.locator('[data-may-nghe]');
    await may.getByRole('button', { name: 'Nghe', exact: true }).click();
    await expect(may.getByRole('status')).toContainText('Nummer 1');
    await chonCau(page, 1, 'Im zweiten Stock.');
    await chupDu(page, info, 'khach-thi-nghe');
    await nopPhanThi(page, 'Nghe', { quaPhieu: true, nhac: /^Còn 14 câu chưa trả lời: 2, 3, / });

    // Đọc: trong phòng thi không có đường nào rẽ sang thư viện bài đọc (25/12: "ấn vào thì app nhảy qua menu bài đọc")
    await expect(page.getByText('Đã nộp phần Nghe')).toBeVisible({ timeout: 20_000 });
    await batDauPhanThi(page, 'Lesen', 'Đọc');
    await chonCau(page, 1, 'Richtig');
    await expect(page.locator('[data-phong-thi]').getByRole('link')).toHaveCount(0);
    await kiemMan(page, info, 'khach-thi-doc');
    await nopPhanThi(page, 'Đọc', { quaPhieu: true });

    // Viết: biểu mẫu đúng cả năm ô; e-mail có "deshalb" (AI giả cho đủ điểm)
    await expect(page.getByText('Đã nộp phần Đọc')).toBeVisible({ timeout: 20_000 });
    await batDauPhanThi(page, 'Schreiben', 'Viết');
    const o = { Familienname: 'Rossi', 'Straße, Hausnummer': 'Gartenstraße 8', Wohnort: 'Freiburg', Beruf: 'Köchin', 'Kurs am Vormittag, am Nachmittag oder am Abend?': 'am Abend' };
    for (const [ten, chu] of Object.entries(o)) await page.getByRole('textbox', { name: ten, exact: true }).fill(chu);
    // Đang gõ trên máy chạm: thanh nhập có ä ö ü ß thay chỗ thanh dưới; bấm Xong thì thanh dưới hiện lại
    await page.locator('[data-thanh-nhap]').getByRole('button', { name: 'Xong' }).click();
    await sangTeil(page, 'Teil 2');
    await page.getByLabel('Bài viết của bạn').fill(BAI_VIET);
    await goXong(page);
    await nopPhanThi(page, 'Viết', { nhac: 'Bạn đã làm đủ. Nộp rồi thì bạn không quay lại phần này được nữa.' });

    // Nói: không ghi âm (dự án này không có micro giả), nộp luôn; AI chấm xong bài viết thì ra kết quả
    await expect(page.getByText('Đã nộp phần Viết')).toBeVisible({ timeout: 20_000 });
    await batDauPhanThi(page, 'Sprechen', 'Nói');
    await expect(page.locator('[data-khoi-ghi]')).toBeVisible();
    await sangTeil(page, 'Teil 2');
    await sangTeil(page, 'Teil 3');
    await nopPhanThi(page, 'Nói', { nhac: 'Chưa làm xong: Teil 1, Teil 2, Teil 3. Nộp rồi thì bạn không quay lại phần này được nữa.' });

    // Nghe 1/15, Đọc 1/15, Viết 15/15, Nói 0/15: điểm thô 17/60, quy đổi 28/100
    await xemKetQua(page, { diem: '28/100', dau: 'rot', phan: { Hören: '1/15', Lesen: '1/15', Schreiben: '15/15', Sprechen: '0/15' } });
    await expect(page.getByText('Bài viết do AI chấm, để tham khảo. Kết quả luyện tập, không phải điểm thi chính thức.')).toBeVisible();
    await kiemMan(page, info, 'khach-ket-qua');
    await page.getByRole('button', { name: 'Xem lại bài làm' }).click();
    const viet = page.locator('[data-xem-phan="write"]');
    await expect(viet.locator('[data-o="dung"]')).toHaveCount(5);
    await expect(viet.locator('[data-xem-ai]').getByText(BAI_VIET)).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('[data-xem-phan="listen"] [data-cau="1"] [data-o="dung"]')).toContainText('Bạn đúng');
    await chupDu(page, info, 'khach-thi-xem-lai');

    // Khách dùng chung một tài khoản: lần vừa làm nhớ ở máy này, không lấy lượt của người xem thử khác
    await page.getByRole('link', { name: 'Làm lại' }).click();
    await expect(page.locator('[data-lan-truoc]')).toContainText('28%');
    await expect(page.getByRole('button', { name: /^Làm lại/ })).toBeEnabled({ timeout: 20_000 });
    expect(loi).toEqual([]);
});

test('khách ở Cài đặt: lời dặn dữ liệu dùng chung, không có đăng xuất, không có nhắc học', async ({ page }, info) => {
    await page.goto('/app/cai-dat/tai-khoan');
    await expect(page.getByText(/Bạn đang xem thử với đầy đủ tính năng, không cần đăng nhập/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Lưu tên' })).toHaveCount(0);
    await chupDu(page, info, 'khach-cai-dat-tai-khoan');

    await page.goto('/app/cai-dat');
    await expect(page.getByRole('navigation', { name: 'Các nhóm cài đặt' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đăng xuất' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /^Nhắc học/ })).toHaveCount(0);
});
