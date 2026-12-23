import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc, NGHE_LE } from './phien';

// G5 tuần 3, mục tự kiểm 13 trên trình duyệt thật, hai cỡ màn hình, tài khoản 27 (NguoiHocThuSeeder xoá đường dẫn riêng và
// kết quả chép mỗi lần chạy): từ Bài tập vào Nghe; làm "Im Café" bằng bàn phím (đúng, sai có nhãn, bỏ qua), hết bài, luyện lại;
// "Am Bahnhof" với trình phát YouTube giả (page.route): bấm tải mới có iframe, "Nghe câu này" gửi seekTo đúng giây;
// thêm rồi xoá một đường dẫn riêng. Hai màn đạt WCAG 2.2 AA ở hai nền, không tràn ngang, không lỗi console, không vi phạm CSP.

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ timeout: 150_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/** Trình phát YouTube giả: nói đúng giao thức postMessage (listening → onReady; ghi lại mọi lệnh vào window.lenh). */
const YT_GIA = `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Trình phát giả</title></head><body><p>Video</p><script>
window.lenh = [];
addEventListener('message', function (e) {
  var d; try { d = JSON.parse(e.data); } catch (x) { return; }
  if (d.event === 'listening') parent.postMessage(JSON.stringify({ event: 'onReady' }), '*');
  if (d.event === 'command') {
    window.lenh.push(d);
    if (d.func === 'playVideo') parent.postMessage(JSON.stringify({ event: 'infoDelivery', info: { playerState: 1, currentTime: 4 } }), '*');
  }
});
</script></body></html>`;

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
    await chupDu(page, info, `g5-tuan3-${ten}`);
}

const oGo = (page: Page) => page.getByLabel('Gõ lại câu bạn nghe được');

test('vào Nghe từ Bài tập; chép "Im Café" bằng bàn phím, luyện lại; YouTube giả nhận seekTo; thêm rồi xoá đường dẫn riêng', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await page.addInitScript(() => {
        (window as unknown as { __csp: string[] }).__csp = [];
        document.addEventListener('securitypolicyviolation', (e) => (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`));
    });
    await page.route('https://www.youtube-nocookie.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: YT_GIA }));
    await dangNhap(page, emailHoc(info.project.name, 27));

    // Bài tập → Nghe
    await page.goto('/app/bai-tap');
    await page.getByRole('navigation', { name: 'Cách luyện' }).getByRole('link', { name: /^Hören Nghe/ }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Nghe', exact: true })).toBeVisible();
    // Đợt 27i: mở sẵn chương đầu của A1; bài lẻ ở mục cuối
    await expect(page.getByRole('link', { name: /^Guten Tag!/ })).toBeVisible();
    await kiem(page, info, 'danh-sach');
    await page.goto(NGHE_LE);
    await expect(page.getByRole('link', { name: /^Im Café/ })).toBeVisible();

    // Im Café: câu 1 đúng, câu 2 sai (thấy nhãn), câu 3 bỏ qua
    await page.getByRole('link', { name: /^Im Café/ }).click();
    await expect(page.getByText('Câu 1/3')).toBeVisible();
    await expect(page.getByText('Guten Morgen.')).toHaveCount(0);
    await expect(oGo(page)).toBeFocused();
    await page.keyboard.type('Guten Morgen');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Đúng cả câu.')).toBeVisible();
    await page.keyboard.press('Enter');

    await expect(page.getByText('Câu 2/3')).toBeVisible();
    await page.keyboard.press('Shift+Enter');
    await page.keyboard.type('Ich hatte gern Kaffee');
    await page.keyboard.press('Enter');
    await expect(page.getByText('1 từ sai, 1 từ thiếu, 0 từ thừa.')).toBeVisible();
    const tungTu = page.getByRole('list', { name: 'Chấm từng từ' });
    await expect(tungTu.getByText('(sai)')).toBeVisible();
    await expect(tungTu.getByText('(thiếu)')).toBeVisible();
    await kiem(page, info, 'cham');
    await oGo(page).press('Enter');

    await expect(page.getByText('Câu 3/3')).toBeVisible();
    await page.getByRole('button', { name: 'Bỏ qua câu này' }).press('Enter');
    await expect(page.getByText('Bạn đã bỏ qua câu này.')).toBeVisible();
    await page.getByRole('main').getByRole('button', { name: 'Câu tiếp' }).press('Enter');
    await expect(page.getByText('Bạn đạt 1/3 câu.')).toBeVisible();
    await expect(page.getByText('Câu chưa đạt: 2, 3')).toBeVisible();

    await page.getByRole('button', { name: 'Luyện lại câu chưa đạt' }).press('Enter');
    await expect(page.getByText('Câu 1/2')).toBeVisible();

    // Danh sách: Im Café có câu chưa đạt
    await page.getByRole('link', { name: 'Về danh sách bài nghe' }).click();
    await expect(page).toHaveURL(/chuong=A1-khac$/);
    await expect(page.getByRole('region', { name: 'Câu chưa đạt' }).getByText('Im Café')).toBeVisible();

    // Am Bahnhof: chưa bấm tải thì không có iframe
    await page.getByRole('link', { name: /^Am Bahnhof/ }).click();
    await expect(page.getByText('Câu 1/2')).toBeVisible();
    await expect(page.locator('iframe')).toHaveCount(0);
    await page.getByRole('button', { name: 'Tải video từ YouTube' }).click();
    await expect(page.locator('iframe[title="Trình phát của \\"Am Bahnhof\\""]')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Nghe câu này' })).toBeEnabled();
    await page.getByRole('button', { name: 'Bỏ qua câu này' }).click();
    await page.getByRole('main').getByRole('button', { name: 'Câu tiếp' }).click();
    await expect(page.getByText('Câu 2/2')).toBeVisible();
    await page.getByRole('button', { name: 'Nghe câu này' }).click();
    const khung = page.frames().find((f) => f.url().startsWith('https://www.youtube-nocookie.com/embed/aaaaaaaaaaa'))!;
    await expect
        .poll(() => khung.evaluate(() => (window as unknown as { lenh: { func: string; args: unknown[] }[] }).lenh.map((l) => `${l.func} ${JSON.stringify(l.args)}`)))
        .toEqual(expect.arrayContaining(['seekTo [4,true]', 'playVideo []']));

    // Thêm đường dẫn riêng kèm lời thoại chép kiểu YouTube, rồi xoá
    await page.goto('/app/nghe');
    await page.getByRole('button', { name: 'Thêm đường dẫn' }).click();
    await page.getByLabel('Link YouTube').fill('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    await page.getByLabel('Tên (không bắt buộc)').fill('Mein Video');
    await page.getByLabel('Lời thoại', { exact: true }).fill('0:00\nGuten Tag,\n0:02\nwie geht es dir?\n0:05\nMir geht es gut.');
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Mein Video' })).toBeVisible();
    await page.getByRole('button', { name: 'Thêm lựa chọn' }).click();
    await expect(page.getByRole('dialog', { name: 'Mein Video' }).getByRole('button', { name: 'Sửa lời thoại' })).toBeVisible();

    await page.goto('/app/nghe');
    const cuaToi = page.getByRole('region', { name: 'Đường dẫn của tôi' });
    await cuaToi.getByRole('button', { name: 'Xoá "Mein Video"' }).click();
    await cuaToi.getByRole('group', { name: 'Xoá "Mein Video"' }).getByRole('button', { name: 'Xoá' }).click();
    await expect(cuaToi.getByText('Bạn chưa thêm đường dẫn nào.')).toBeVisible();

    expect(await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp)).toEqual([]);
    expect(loi).toEqual([]);
});
