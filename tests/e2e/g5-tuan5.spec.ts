import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';
import { laCaTrang, moCauHoi, sangChang, thuCauHoi } from './tungCau';

// G5 tuần 5, mục tự kiểm 11 trên trình duyệt thật, hai cỡ màn hình, tài khoản 29 (NguoiHocThuSeeder xoá tiến độ bài đọc và
// sổ tay mỗi lần chạy; bài mẫu ở NoiDungThuSeeder::baiDocMau): từ Bài tập vào Bài đọc; lọc Tin; mở "Im Supermarkt", bấm chữ
// "Brot" thấy bảng tra, đánh sao rồi thấy thẻ ở Sổ tay; trả lời ba câu bằng bàn phím (hai đúng, một sai), nộp, không thấy câu
// nháp; đánh dấu đã đọc; danh sách có "Đã đọc" và "Câu hỏi: 2/3"; bài tin có link bài gốc. Hai màn đạt WCAG 2.2 AA ở hai nền,
// không tràn ngang, không lỗi console, không vi phạm CSP.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 150_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

function ghiLoi(page: Page) {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(String(e)));
    page.on('console', (m) => {
        if (m.type() === 'error' || /Content Security Policy|Refused to/i.test(m.text())) loi.push(m.text());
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
    await chupDu(page, info, `g5-tuan5-${ten}`);
}

/** Chọn một lựa chọn của câu hỏi bằng bàn phím: Tab tới nhóm radio, mũi tên tới đúng lựa chọn (Space chọn cái đầu). */
async function chonBangPhim(page: Page, cau: string, luaChon: string) {
    // Máy tính (29/12): mọi câu trong một khung, mỗi lựa chọn là một nút, Enter là chọn và chấm
    if (await laCaTrang(page)) {
        const khung = page.locator('[data-cau]').filter({ has: page.getByRole('heading', { name: cau }) });
        await khung.getByRole('button', { name: luaChon, exact: true }).focus();
        await page.keyboard.press('Enter');
        await expect(khung.getByText(/^(Đúng|Chưa đúng)$/).first()).toBeAttached();
        return;
    }
    const nhom = page.getByRole('radiogroup', { name: cau });
    const radio = nhom.getByRole('radio');
    await radio.first().focus();
    await page.keyboard.press('Space');
    const ten = await radio.evaluateAll((ds) => ds.map((r) => (r as HTMLInputElement).value));
    for (let i = 0; i < ten.indexOf(luaChon); i++) await page.keyboard.press('ArrowDown');
    await expect(nhom.getByRole('radio', { name: luaChon })).toBeChecked();
    // Enter chấm câu; tiêu điểm sang nút tiếp, Enter lần nữa sang câu sau
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: /^(Câu tiếp|Xem kết quả)$/ })).toBeFocused();
    await page.keyboard.press('Enter');
}

test('vào Bài đọc từ Bài tập; lọc Tin; đọc "Im Supermarkt", tra chữ và đánh sao, trả lời bằng bàn phím, đã đọc; tin có link bài gốc', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await page.addInitScript(() => {
        (window as unknown as { __csp: string[] }).__csp = [];
        document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await dangNhap(page, emailHoc(info.project.name, 29));

    // Bài tập → Bài đọc
    await page.goto('/app/bai-tap');
    await page.getByRole('navigation', { name: 'Cách luyện' }).getByRole('link', { name: /^Lesen Đọc/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Bài đọc' })).toBeVisible();
    // Đợt 11: cấp, kiểu, số từ thành title của dòng. Đợt 27i: chưa học lộ trình thì mở cấp thấp nhất, A1 chỉ có truyện
    await expect(page.getByRole('link', { name: /^Im Supermarkt/ })).toHaveAttribute('title', /^A1 · Truyện ·/);
    await expect(page.getByRole('link', { name: /^Neue Fahrradwege/ })).toHaveCount(0);
    await kiem(page, info, 'danh-sach');

    // Mọi cấp: có cả truyện và tin nên có hàng lọc kiểu
    await page.getByRole('button', { name: 'A1, đổi trình độ' }).click();
    await page.getByRole('dialog', { name: 'Trình độ' }).getByRole('button', { name: 'Mọi trình độ' }).click();
    await expect(page).toHaveURL(/\?cap=tat-ca$/);
    await page.getByRole('radio', { name: 'Tin', exact: true }).check();
    await expect(page.getByRole('link', { name: /^Im Supermarkt/ })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /^Neue Fahrradwege in der Stadt/ })).toBeVisible();
    await page.getByRole('radio', { name: 'Tất cả dạng câu hỏi' }).check();

    // Im Supermarkt: tra chữ "Brot", đánh sao
    await page.getByRole('link', { name: /^Im Supermarkt/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Im Supermarkt' })).toBeVisible();
    await page.getByRole('button', { name: 'Brot', exact: true }).first().click();
    const bang = page.getByRole('region', { name: 'Nghĩa của “Brot”' });
    await expect(bang.getByRole('link', { name: /das Brot/ })).toBeVisible();
    await bang.getByRole('button', { name: /^Lưu vào sổ tay/ }).click();
    await expect(bang.getByRole('button', { name: /^Đã lưu vào sổ tay/ })).toHaveAttribute('aria-pressed', 'true');

    // Ba câu đã xuất bản, không có câu nháp thứ tư; hai đúng một sai
    await moCauHoi(page);
    if (await laCaTrang(page)) await expect(page.locator('[data-cau]')).toHaveCount(3);
    else await expect(page.getByText('Câu 1/3').filter({ visible: true })).toBeVisible();
    await chonBangPhim(page, 'Worum geht es im Text?', 'Anna kauft im Supermarkt ein.');
    await chonBangPhim(page, 'Was findet Anna nicht?', 'die Milch');
    await chonBangPhim(page, 'Wie bezahlt Anna?', 'bar');
    await expect(page.getByRole('heading', { name: '2/3 câu đúng' })).toBeVisible();
    // Máy tính: xem kết quả, rồi bấm số của câu sai thì về đúng câu đó
    if (await laCaTrang(page)) {
        await page.getByRole('button', { name: 'Xem kết quả' }).click();
        await page.getByRole('button', { name: 'Câu 3/3' }).click();
    }
    await expect(page.getByText('Wie bezahlt Anna?').first()).toBeVisible();
    await kiem(page, info, 'bai');
    await thuCauHoi(page);

    await sangChang(page, /^Bài đọc/);
    // Nộp xong đã là đã đọc; bỏ rồi đánh dấu lại
    const nut = page.getByRole('button', { name: 'Đã đọc (bấm để bỏ đánh dấu)' });
    await expect(nut).toHaveAttribute('aria-pressed', 'true');
    await nut.click();
    await page.getByRole('button', { name: 'Đánh dấu đã đọc' }).click();
    await expect(page.getByRole('button', { name: 'Đã đọc (bấm để bỏ đánh dấu)' })).toBeVisible();

    // Danh sách: đã đọc và điểm
    await page.getByRole('link', { name: 'Về danh sách bài đọc' }).first().click();
    const dong = page.getByRole('link', { name: /^Im Supermarkt/ });
    await expect(dong).toContainText(/A1 · Truyện · \d+ từ/);
    await expect(dong).toContainText('Câu hỏi: 2/3');

    // Bài tin: link bài gốc mở trang khác. Nút quay lại đã về đúng "Mọi trình độ"
    await page.getByRole('link', { name: /^Neue Fahrradwege in der Stadt/ }).click();
    const goc = page.getByRole('link', { name: 'Xem bài gốc (mở trang mới)' });
    await expect(goc).toHaveAttribute('href', 'https://example.org/fahrradwege');
    await expect(goc).toHaveAttribute('target', '_blank');
    await expect(page.getByRole('region', { name: 'Câu hỏi', exact: true })).toHaveCount(0);

    // Sổ tay có thẻ vừa đánh sao
    await page.goto('/app/so-tay');
    await expect(page.getByRole('link', { name: /das Brot\b/ }).first()).toBeVisible();

    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
    expect(loi).toEqual([]);
});
