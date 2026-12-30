import { expect, test } from '@playwright/test';
import { dangNhap, emailHoc, giaGiongDoc } from './phien';
import { batDauPhanThi, chonCau, ghiLoi, goXong, kiemMan, luaChon, nopPhanThi, sangTeil, vaoPhongThi, xemKetQua } from './thi';

// Đề thi thử đợt 26 (docs/viec-de-thi-dot-26.md): chế độ thi trên trình duyệt thật, hai cỡ màn hình. Tài khoản 48 không có AI, gói
// Premium (NguoiHocThuSeeder xoá lượt làm đề mỗi lần chạy); đề goethe-a1-01 nhập ở .github/scripts/web-checks.sh. Đi hết một đề như
// người học: trang bìa, bốn phần thi có đồng hồ riêng, bài nghe tự phát, tải lại trang giữa phần Đọc rồi làm tiếp, ghi âm bằng
// micro giả của Chromium, tự chấm bài viết và bài nói theo bài mẫu, kết quả và xem lại. Nghe 2/15, Đọc 3/15, Viết 15/15, Nói 1/15:
// điểm thô 21/60, quy đổi 35/100, chưa đạt. Mọi màn đạt WCAG 2.2 AA ở hai nền, không tràn ngang (cả ở 320px), không lỗi console.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 240_000 });

const BAI_VIET = 'Guten Tag, ich bin neu in der Stadt und möchte Volleyball spielen. Ich habe am Montag Zeit. Was kostet der Verein? Viele Grüße, Minh';

test('đề A1 ở chế độ thi, không có AI: bốn phần thi, tải lại giữa chừng, ghi âm, tự chấm, kết quả 35/100 và xem lại', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await giaGiongDoc(page);
    await dangNhap(page, emailHoc(info.project.name, 48));

    await page.goto('/app/de-luyen');
    const ho = page.getByRole('region', { name: 'Goethe-Format A1' });
    await expect(page.locator('[data-khoi-tiep]').getByText('80 phút', { exact: true })).toBeVisible();
    await ho.getByRole('link', { name: /Übungstest 1/ }).click();

    // Trang bìa: tên đề hai dòng, bốn phần thi kèm số phút, ngưỡng đạt, luật làm bài, thử loa, một nút bắt đầu
    await expect(page.getByRole('heading', { level: 1, name: 'Goethe-Format A1' })).toBeVisible();
    await expect(page.locator('[data-phan-thi]').getByRole('listitem')).toHaveText(['HörenNghe20 phút', 'LesenĐọc25 phút', 'SchreibenViết20 phút', 'SprechenNói15 phút']);
    await expect(page.getByText('Cả đề 80 phút')).toBeVisible();
    await expect(page.getByText('Đạt từ 60/100 điểm')).toBeVisible();
    await expect(page.getByText('Viết và Nói: bạn tự chấm theo bài mẫu.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bật AI chấm' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Thử loa' }).click();
    await expect(page.getByText('Loa nghe được')).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __daDoc: { text: string }[] }).__daDoc.map((c) => c.text))).toEqual(['Dies ist ein Tontest. Hören Sie mich gut?']);
    await expect(page.getByRole('button', { name: /^Bắt đầu thi/ })).toBeEnabled({ timeout: 20_000 });
    await kiemMan(page, info, 'bia');
    await vaoPhongThi(page);

    // Phần Nghe: tấm đầu ghi số lần nghe của từng Teil (Teil 2 chỉ một lần), đồng hồ 20 phút chỉ chạy khi bấm bắt đầu
    await expect(page.getByText('Nghe · 20 phút')).toBeVisible();
    await expect(page.getByText('nghe 2 lần')).toHaveCount(2);
    await expect(page.getByText('nghe 1 lần')).toHaveCount(1);
    await kiemMan(page, info, 'dau-phan-nghe');
    await batDauPhanThi(page, 'Hören', 'Nghe');
    await expect(page.getByRole('timer')).toHaveText(/^(20:00|19:5\d)$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Teil 1', exact: true })).toBeVisible();
    const may = page.locator('[data-may-nghe]');
    await expect(may).toContainText('6 đoạn');
    await expect(may).toContainText('Mỗi đoạn nghe hai lần');
    await kiemMan(page, info, 'nghe-cho');

    // Bài nghe tự phát: đang nghe đoạn nào, lần thứ mấy; không có nút dừng, không có lời thoại
    await may.getByRole('button', { name: 'Nghe', exact: true }).click();
    await expect(may).toHaveAttribute('data-o', 'dang');
    await expect(may.getByRole('status')).toContainText('Nummer 1');
    await expect(may.getByRole('status')).toContainText(/Lần [12]\/2/);
    await expect(may.getByRole('button')).toHaveCount(0);
    await expect(page.getByText('Frau Keller ist im zweiten Stock, Zimmer 214.')).toHaveCount(0);
    await chonCau(page, 1, 'Im zweiten Stock.');
    await chonCau(page, 2, 'Äpfel.');
    await expect(page.getByRole('button', { name: 'Phiếu trả lời, đã làm 2/15' })).toBeVisible();

    // Sang Teil sau khi bài còn đang phát: hỏi trước, vì Teil này không nghe lại được
    await page.getByRole('navigation', { name: 'Chuyển phần' }).getByRole('button', { name: 'Tiếp', exact: true }).click();
    const dangPhat = page.getByRole('dialog', { name: /^(Bài nghe đang phát|Chưa nghe xong phần này)$/ });
    await expect(dangPhat.getByText('Nếu sang phần khác, bạn sẽ không nghe lại Teil 1 được.')).toBeVisible();
    await dangPhat.getByRole('button', { name: 'Ở lại' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Teil 1', exact: true })).toBeVisible();

    // Phiếu trả lời: câu đã chọn và câu còn trống; nộp phần Nghe từ đây
    await page.getByRole('button', { name: /^Phiếu trả lời/ }).click();
    const phieu = page.getByRole('dialog', { name: 'Phiếu trả lời' });
    await expect(phieu.getByRole('button', { name: /^Câu 1, [abc]: Im zweiten Stock\.$/ })).toBeVisible();
    await expect(phieu.getByRole('button', { name: 'Câu 15: chưa trả lời' })).toBeVisible();
    await phieu.getByRole('button', { name: 'Đóng' }).click();
    await nopPhanThi(page, 'Nghe', { quaPhieu: true, nhac: 'Còn 13 câu chưa trả lời: 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15. Nộp rồi thì bạn không quay lại phần này được nữa.' });

    // Phần Đọc: đồng hồ riêng 25 phút
    await expect(page.getByText('Đã nộp phần Nghe')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('Đọc · 25 phút')).toBeVisible();
    await batDauPhanThi(page, 'Lesen', 'Đọc');
    await expect(page.getByRole('timer')).toHaveText(/^(25:00|24:5\d)$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Teil 1', exact: true })).toBeVisible();
    await chonCau(page, 1, 'Richtig');
    await chonCau(page, 2, 'Falsch');
    await kiemMan(page, info, 'doc');

    // Tải lại trang giữa phần Đọc: về trang bìa, bài còn nguyên, làm tiếp đúng chỗ, đồng hồ không chạy lại từ đầu
    await page.reload();
    await expect(page).toHaveURL(/\/de-luyen\/\d+$/);
    await expect(page.getByText('Bạn đang làm dở phần Đọc.')).toBeVisible();
    await kiemMan(page, info, 'bia-dang-do');
    await vaoPhongThi(page, /^Làm tiếp/);
    await expect(page.getByRole('heading', { level: 2, name: 'Teil 1', exact: true })).toBeVisible();
    await expect(luaChon(page, 1, 'Richtig')).toHaveAttribute('aria-checked', 'true');
    await expect(luaChon(page, 2, 'Falsch')).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('timer')).toHaveText(/^2[0-4]:\d\d$/);
    await sangTeil(page, 'Teil 2');
    await chonCau(page, 6, 'Abendschule Nord');
    await nopPhanThi(page, 'Đọc', { quaPhieu: true, nhac: /^Còn 12 câu chưa trả lời: 3, 4, 5, 7, / });

    // Phần Viết: biểu mẫu đúng cả năm ô, rồi e-mail
    await expect(page.getByText('Đã nộp phần Đọc')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('khoảng 30 từ')).toBeVisible();
    await batDauPhanThi(page, 'Schreiben', 'Viết');
    await expect(page.getByRole('timer')).toHaveText(/^(20:00|19:5\d)$/);
    const o = { Familienname: 'Rossi', 'Straße, Hausnummer': 'Gartenstraße 8', Wohnort: 'Freiburg', Beruf: 'Köchin', 'Kurs am Vormittag, am Nachmittag oder am Abend?': 'am Abend' };
    for (const [ten, chu] of Object.entries(o)) await page.getByRole('textbox', { name: ten, exact: true }).fill(chu);
    // Cỡ điện thoại: đang gõ thì thanh nhập (ä ö ü ß, Xong) thay chỗ thanh dưới; bấm Xong thì thanh dưới hiện lại
    if (info.project.name === 'dien-thoai') {
        const thanh = page.locator('[data-thanh-nhap]');
        await expect(thanh.getByRole('button', { name: 'Gõ ß' })).toBeVisible();
        await expect(page.getByRole('navigation', { name: 'Chuyển phần' })).toBeHidden();
        await kiemMan(page, info, 'viet-dang-go');
        await thanh.getByRole('button', { name: 'Xong' }).click();
        await expect(thanh).toHaveCount(0);
    }
    await expect(page.getByRole('navigation', { name: 'Chuyển phần' })).toBeVisible();
    await kiemMan(page, info, 'viet-bieu-mau');
    await sangTeil(page, 'Teil 2');
    await expect(page.getByText('0 từ · cần khoảng 30')).toBeVisible();
    await page.getByLabel('Bài viết của bạn').fill(BAI_VIET);
    await expect(page.getByText('24 từ · cần khoảng 30')).toBeVisible();
    await goXong(page);
    // Bài mẫu là đáp án: trong lúc làm không thấy
    await expect(page.getByText('Mit freundlichen Grüßen')).toHaveCount(0);
    await kiemMan(page, info, 'viet-tu-do');
    await nopPhanThi(page, 'Viết', { nhac: 'Bạn đã làm đủ. Nộp rồi thì bạn không quay lại phần này được nữa.' });

    // Phần Nói: ghi âm Teil 1 bằng micro (dải sóng theo tiếng micro; không có AI nên không có ô chữ), bỏ Teil 2 và 3
    await expect(page.getByText('Đã nộp phần Viết')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('nói 30 giây')).toHaveCount(3);
    await batDauPhanThi(page, 'Sprechen', 'Nói');
    await expect(page.getByRole('timer')).toHaveText(/^(15:00|14:5\d)$/);
    const khoi = page.locator('[data-khoi-ghi]');
    await expect(khoi).toHaveAttribute('data-o', 'san');
    await expect(khoi.getByText('Chỉ ghi một lần.')).toBeVisible();
    await kiemMan(page, info, 'noi-cho');
    await khoi.getByRole('button', { name: 'Ghi âm' }).click();
    await expect(khoi).toHaveAttribute('data-o', 'ghi');
    await expect(khoi.locator('[data-nghe-duoc]')).toHaveCount(0);
    // Đang ghi thì không rời Teil được
    await expect(page.getByRole('navigation', { name: 'Chuyển phần' }).getByRole('button', { name: 'Tiếp', exact: true })).toBeDisabled();
    await expect(khoi.getByRole('status')).toHaveText(/Đang ghi [4-9]\/30 giây/, { timeout: 15_000 });
    await khoi.getByRole('button', { name: 'Dừng', exact: true }).click();
    await expect(khoi).toHaveAttribute('data-o', 'xong', { timeout: 15_000 });
    await expect(khoi).toContainText(/Đã ghi 0:0[4-9]/);
    await expect(khoi.getByText('Bạn nghe lại và tự chấm sau khi nộp cả đề.')).toBeVisible();
    await expect(khoi.getByRole('button', { name: 'Ghi lại' })).toHaveCount(0);
    await expect(khoi.locator('[data-song-tinh] > i')).toHaveCount(44);
    await kiemMan(page, info, 'noi-da-ghi');
    await sangTeil(page, 'Teil 2');
    await sangTeil(page, 'Teil 3');
    await nopPhanThi(page, 'Nói', { nhac: 'Chưa làm xong: Teil 2, Teil 3. Nộp rồi thì bạn không quay lại phần này được nữa.' });

    // Tự chấm bài viết: bài của mình cạnh bài mẫu, ba ý và mức tiếng Đức, điểm xem trước
    await expect(page.getByRole('heading', { level: 2, name: 'Schreiben · Teil 2' })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(BAI_VIET)).toBeVisible();
    await expect(page.getByText(/Mit freundlichen Grüßen/)).toBeVisible();
    const diemXem = page.locator('[data-diem-xem]');
    await expect(diemXem).toHaveText('0/10');
    for (const y of ['Warum schreiben Sie?', 'Wann haben Sie Zeit?', 'Fragen Sie: Was kostet der Verein?']) await page.getByRole('button', { name: y }).click();
    await page.getByRole('radio', { name: 'Gần như đúng' }).click();
    await expect(diemXem).toHaveText('10/10');
    await kiemMan(page, info, 'tu-cham-viet');
    await page.getByRole('navigation', { name: 'Điểm và bước tiếp' }).getByRole('button', { name: 'Tiếp', exact: true }).click();

    // Tự chấm bài nói: nghe lại bản vừa ghi, đánh dấu ba trong sáu ý
    await expect(page.getByRole('heading', { level: 2, name: 'Sprechen · Teil 1' })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Nghe lại · 0:0[4-9]$/ })).toBeVisible();
    for (const y of ['Name', 'Alter', 'Land']) await page.getByRole('button', { name: y, exact: true }).click();
    await expect(diemXem).toHaveText('1/3');
    await kiemMan(page, info, 'tu-cham-noi');
    await page.getByRole('button', { name: /^Xem kết quả/ }).click();

    // Kết quả: 21/60 điểm thô, quy đổi 35/100, chưa đạt
    await xemKetQua(page, { diem: '35/100', dau: 'rot', phan: { Hören: '2/15', Lesen: '3/15', Schreiben: '15/15', Sprechen: '1/15' } });
    await expect(page.getByText('2 phần do bạn tự chấm.')).toBeVisible();
    await kiemMan(page, info, 'ket-qua');

    // Xem lại: đáp án từng câu, biểu mẫu, bài viết cạnh bài mẫu
    await page.getByRole('button', { name: 'Xem lại bài làm' }).click();
    const nghe = page.locator('[data-xem-phan="listen"]');
    await expect(nghe.locator('[data-cau="1"] [data-o="dung"]')).toContainText('Bạn đúng');
    await expect(nghe.locator('[data-cau="3"]')).toContainText('Bạn chưa trả lời câu này.');
    await expect(nghe.locator('[data-cau="3"] [data-o="dung"]')).toContainText('Um 9.20 Uhr.');
    await expect(page.locator('[data-xem-phan="write"] [data-o="dung"]')).toHaveCount(5);
    await expect(page.locator('[data-xem-phan="write"]').getByText('tự chấm')).toHaveCount(1);
    await expect(page.locator('[data-xem-phan="write"]').getByText(BAI_VIET)).toBeVisible();
    await kiemMan(page, info, 'xem-lai');

    // Trang bìa nhớ lần vừa làm (máy chủ giữ điểm); mở ở máy khác thì vẫn xem được điểm, còn bài làm Nghe, Đọc thì không
    await page.getByRole('link', { name: 'Làm lại' }).click();
    await expect(page.locator('[data-lan-truoc]')).toContainText('35%');
    await expect(page.locator('[data-lan-truoc]')).toContainText('Chưa đạt');
    await expect(page.getByRole('button', { name: /^Làm lại/ })).toBeEnabled({ timeout: 20_000 });
    // Như mở ở máy khác: máy này không còn giữ bài làm và kết quả của đề
    await page.evaluate(() => {
        for (const k of Object.keys(localStorage)) if (k.startsWith('lb.thi')) localStorage.removeItem(k);
    });
    await page.locator('[data-lan-truoc]').click();
    await xemKetQua(page, { diem: '35/100', dau: 'rot', phan: { Hören: '2/15', Lesen: '3/15', Schreiben: '15/15', Sprechen: '1/15' }, tuPhongThi: false });
    await page.getByRole('button', { name: 'Xem lại bài làm' }).click();
    await expect(page.getByText('Bài làm phần Nghe và Đọc chỉ lưu trên máy bạn đã làm đề. Ở đây bạn xem được điểm và phần AI chấm.')).toBeVisible();

    expect(loi).toEqual([]);
});
