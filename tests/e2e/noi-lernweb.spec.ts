import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, dongMuc, emailHoc } from './phien';

// Đức–Anh đợt 6 (docs/viec-de-en-dot-6.md mục 6): câu đọc theo, đề nói dài, bộ đề nói nhập từ mẫu tests/fixtures/lernweb/sprechen
// (web-checks.sh), hai cỡ màn hình, tài khoản 42 (AI dùng được, Premium; NguoiHocThuSeeder xoá lượt nói, phát âm, tiến độ). Micro giả
// của Chromium và bộ chấm giả (mọi từ đúng), nhận giọng giả cho bài nói dài, AI giả. WCAG 2.2 AA hai nền, không tràn ngang, không lỗi console.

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
    await chupDu(page, info, `noi-lernweb-${ten}`);
}

/** Lớp nhận giọng giả: bắt đầu thì phát một kết quả (17 từ, có "deshalb"), dừng thì kết thúc phiên. */
const NHAN_GIONG_GIA = () => {
    class May {
        lang = '';
        interimResults = false;
        maxAlternatives = 1;
        continuous = false;
        onresult: ((e: unknown) => void) | null = null;
        onerror: ((e: unknown) => void) | null = null;
        onend: (() => void) | null = null;
        start() {
            setTimeout(() => this.onresult?.({ results: [[{ transcript: 'Ich stehe um sieben Uhr auf und trinke Kaffee deshalb bin ich wach und fahre zur Arbeit' }]] }), 300);
        }
        stop() {
            setTimeout(() => this.onend?.(), 0);
        }
        abort() {
            this.stop();
        }
    }
    // Chromium mới có cả SpeechRecognition không tiền tố: thay cả hai
    const w = window as unknown as { SpeechRecognition: unknown; webkitSpeechRecognition: unknown };
    w.SpeechRecognition = May;
    w.webkitSpeechRecognition = May;
};

test('đọc theo, nói dài, bộ đề nói', async ({ page }, info) => {
    const loi = ghiLoi(page);
    await page.addInitScript(NHAN_GIONG_GIA);
    await dangNhap(page, emailHoc(info.project.name, 42));

    // Hai lối vào ở Bài nói
    await page.goto('/app/noi');
    await expect(page.getByRole('link', { name: /^Mein Morgen/ })).toContainText('A1 · 20–45 giây');
    await kiem(page, info, 'danh-sach');

    // Đọc theo: nhóm Food, ghi bằng micro giả, bộ chấm giả cho mọi từ đúng
    await page.getByRole('link', { name: 'Đọc theo', exact: true }).click();
    await page.getByRole('link', { name: /^Food/ }).click();
    await expect(page.getByText('Ich esse gern Brot.')).toBeVisible();
    await kiem(page, info, 'doc-theo');
    await page.getByRole('button', { name: 'Đọc câu này' }).click();
    // Ghi ít nhất 2 giây (micro giả phát tiếng bíp; file quá ngắn bị coi là im lặng)
    await expect(page.getByText(/Đang ghi 2\//)).toBeVisible({ timeout: 6000 });
    await page.getByRole('button', { name: 'Dừng' }).click();
    await expect(page.getByText('Đạt: khớp 4/4 từ')).toBeVisible({ timeout: 15_000 });
    await kiem(page, info, 'doc-theo-kq');
    await page.getByRole('button', { name: 'Câu sau' }).click();
    await expect(page.getByText('Wir trinken heute Tee.')).toBeVisible();
    await page.getByRole('link', { name: 'Đọc theo' }).first().click();
    await expect(page.getByRole('link', { name: /^Food/ })).toContainText('đã đạt 1/3');
    await expect(dongMuc(page, /^Food/)).toContainText('1/3');

    // Nói dài: nhận giọng giả, AI giả cho 100 điểm khi có "deshalb"
    await page.goto('/app/noi');
    await page.getByRole('link', { name: /^Mein Morgen/ }).click();
    await page.getByRole('button', { name: 'Bắt đầu nói' }).click();
    await expect(page.getByText(/Đang chép .* · 17 từ/)).toBeVisible();
    await page.getByRole('button', { name: 'Dừng' }).click();
    await expect(page.getByText('Nội dung bạn đã nói', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Nộp cho AI chấm' }).click();
    await expect(page.getByText('Điểm tổng: 100/100')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/không phải điểm thi chính thức/)).toBeVisible();
    await kiem(page, info, 'noi-dai-kq');

    // Bộ đề nói B1: bài mẫu có hai lựa chọn; đánh dấu phần 1
    await page.goto('/app/noi/bo-de?cap=B1');
    await page.getByRole('link', { name: /^Arbeit/ }).click();
    // 29/12: mỗi lúc một phần, chọn ở cột đề
    const cacPhan = page.getByRole('list', { name: 'Các phần của bộ đề' }).getByRole('button');
    await cacPhan.nth(1).click();
    const p2 = page.getByRole('region', { name: /^Teil 2/ });
    // Đợt 18e: ghi bằng micro giả, dừng, nghe lại được; nói xong thì bài mẫu mới mở
    await expect(p2.getByText('Xem bài mẫu (nên nói xong rồi mới xem)')).toHaveCount(0);
    await p2.getByRole('button', { name: 'Bấm để nói' }).click();
    await expect(p2.getByText('0:02')).toBeVisible({ timeout: 6000 });
    await p2.getByRole('button', { name: 'Dừng', exact: true }).click();
    await expect(p2.getByText('Bài của bạn')).toBeVisible();
    await p2.getByRole('button', { name: 'Nghe bài của bạn' }).click();
    await expect(p2.getByRole('button', { name: 'Dừng nghe' })).toBeVisible();
    await expect(p2.getByRole('button', { name: 'Nghe bài của bạn' })).toBeVisible({ timeout: 8000 });
    await p2.getByText('Xem bài mẫu (nên nói xong rồi mới xem)').click();
    await expect(p2.getByText('Ich reise gern ans Meer.')).toBeVisible();
    await expect(p2.getByText('Ich spiele Fußball.')).toBeVisible();
    await cacPhan.first().click();
    await page.getByRole('region', { name: /^Teil 1/ }).getByRole('checkbox', { name: 'Đã luyện phần này' }).check();
    await kiem(page, info, 'bo-de');
    // Nút quay lại về đúng trình độ đang xem
    await page.getByRole('link', { name: 'Bộ đề nói' }).first().click();
    await expect(page).toHaveURL(/\/app\/noi\/bo-de\?cap=B1$/);
    await expect(page.getByRole('link', { name: /^Arbeit/ })).toContainText('đã luyện 1/3');

    expect(loi).toEqual([]);
});
