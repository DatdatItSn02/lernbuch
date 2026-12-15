import AxeBuilder from '@axe-core/playwright';
import { test, type Page, type TestInfo } from '@playwright/test';
import { dangNhap, emailHoc } from './phien';

// Khảo sát lần 2 (soạn đợt 5f): Hỏi AI, các màn làm bài sau khi nộp, làm đề, màn Đơn ở giao diện L, nền sáng.
// Chỉ để chụp và in "KS|" ra log; không khẳng định gì. Xoá sau khi chụp.

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function ghi(page: Page, info: TestInfo, ten: string) {
    try {
        await page.waitForLoadState('networkidle').catch(() => {});
        await page.evaluate(() => document.fonts.ready);
        const skin = await page.locator('html').getAttribute('data-skin');
        const theme = await page.locator('html').getAttribute('data-theme');
        const tran = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        const loi = violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' ; ').slice(0, 300)}`);
        console.log(`KS|${info.project.name}|${ten}|${page.url().replace(/^https?:\/\/[^/]+/, '')}|skin=${skin}|theme=${theme}|tran=${tran}|${loi.join(' ## ') || 'axe-ok'}`);
        await page.screenshot({ path: `test-results/anh/ks2-${ten}-${info.project.name}.png`, fullPage: true });
    } catch (e) {
        console.log(`KS|${info.project.name}|${ten}|HONG-GHI|${String(e).slice(0, 200)}`);
    }
}

async function buoc(info: TestInfo, ten: string, lam: () => Promise<void>) {
    try {
        await lam();
    } catch (e) {
        console.log(`KS|${info.project.name}|${ten}|HONG|${String(e).replace(/\s+/g, ' ').slice(0, 260)}`);
    }
}

async function sang(page: Page) {
    await page.addInitScript(() => {
        window.localStorage.setItem('lernbuch.caidat.v1', JSON.stringify({ theme: 'light' }));
        window.localStorage.setItem('lernbuch.caidat.cho', JSON.stringify({ theme: 'light' }));
    });
}

test.describe('khảo sát 2, tài khoản có AI', () => {
    test.use({ storageState: { cookies: [], origins: [] } });
    test.setTimeout(240_000);

    test('Hỏi AI: bốn tab, kết quả, cuộc trò chuyện, bài học AI', async ({ page }, info) => {
        const may = info.project.name;
        await sang(page);
        await dangNhap(page, emailHoc(may, 15));
        await page.goto('/giao-dien/l');
        await page.goto('/app/hoi-ai');
        await ghi(page, info, 'ai-dich');
        await buoc(info, 'ai-dich-kq', async () => {
            await page.getByLabel('Câu cần dịch').fill(`Tôi muốn đặt bàn cho hai người (${may}).`);
            await page.getByRole('button', { name: 'Dịch', exact: true }).click();
            await page.waitForTimeout(2500);
            await ghi(page, info, 'ai-dich-kq');
        });
        await buoc(info, 'ai-sua-kq', async () => {
            await page.getByRole('tab', { name: 'Sửa ngữ pháp' }).click();
            await page.getByLabel('Đoạn tiếng Đức của bạn').fill('Ich bin gestern gegangt.');
            await page.getByRole('button', { name: 'Sửa ngữ pháp', exact: true }).click();
            await page.waitForTimeout(2500);
            await ghi(page, info, 'ai-sua-kq');
        });
        await buoc(info, 'ai-tro-chuyen', async () => {
            await page.getByRole('tab', { name: 'Trò chuyện' }).click();
            await page.waitForTimeout(800);
            await ghi(page, info, 'ai-tro-chuyen');
            await page.getByRole('radio', { name: 'Gọi món ở nhà hàng' }).check();
            await page.getByRole('button', { name: 'Bắt đầu trò chuyện' }).click();
            await page.getByLabel('Tin nhắn của bạn (tiếng Đức)').fill('Guten Tag, ich möchte einen Kaffee.');
            await page.getByRole('button', { name: 'Gửi', exact: true }).click();
            await page.waitForTimeout(3000);
            await ghi(page, info, 'ai-cuoc');
        });
        await buoc(info, 'ai-bai-hoc', async () => {
            await page.goto('/app/hoi-ai?tab=bai-hoc');
            await page.waitForTimeout(800);
            await ghi(page, info, 'ai-bai-hoc');
            await page.getByLabel('Chủ đề', { exact: true }).fill(`Khảo sát ${may}`);
            await page.getByLabel(/Từ muốn luyện/).fill('der Kaffee, trinken');
            await page.getByRole('button', { name: 'Soạn bài' }).click();
            await page.waitForURL(/\/hoi-ai\/bai-hoc\/\d+/, { timeout: 20_000 });
            await ghi(page, info, 'ai-xem-bai');
        });
    });

    test('làm bài: viết, nói, nghe, đọc sau khi nộp; làm đề', async ({ page }, info) => {
        const may = info.project.name;
        await sang(page);
        await dangNhap(page, emailHoc(may, 15));
        await page.goto('/giao-dien/l');
        await page.goto('/app/bai-tap');
        await ghi(page, info, 'bai-tap-ai');

        await buoc(info, 'viet', async () => {
            await page.goto('/app/viet');
            await page.locator('main li a').first().click();
            await page.waitForURL(/\/viet\/\d+/);
            await ghi(page, info, 'viet-ai');
            const o = page.locator('textarea').first();
            await o.fill('Liebe Lena, ich habe am Samstag Geburtstag und mache eine Party. Die Party ist um 18 Uhr bei mir zu Hause. Kannst du bitte einen Kuchen mitbringen? Ich freue mich auf dich. Viele Grüße, Anna');
            await o.press('Control+Enter');
            await page.waitForTimeout(5000);
            await ghi(page, info, 'viet-kq');
        });

        await buoc(info, 'noi', async () => {
            await page.goto('/app/noi');
            await page.locator('main li a').first().click();
            await page.waitForURL(/\/noi\/\d+/);
            await ghi(page, info, 'noi-ai');
            await page.getByRole('button', { name: 'Bắt đầu nói' }).click();
            await page.waitForTimeout(2500);
            await ghi(page, info, 'noi-dang-ghi');
            await page.getByRole('button', { name: 'Dừng và nộp' }).click();
            await page.getByRole('heading', { name: /Kết quả lượt/ }).waitFor({ timeout: 20_000 });
            await ghi(page, info, 'noi-kq');
        });

        await buoc(info, 'nghe', async () => {
            await page.goto('/app/nghe');
            await page.locator('main li a').first().click();
            await page.waitForURL(/\/nghe\/\d+$/);
            const id = page.url().match(/\/nghe\/(\d+)/)?.[1];
            await page.getByRole('textbox').first().fill('Guten Tag');
            await page.getByRole('button', { name: 'Kiểm tra' }).click();
            await page.waitForTimeout(1500);
            await ghi(page, info, 'nghe-kq');
            await page.goto(`/app/nghe/${id}/tu-vung`);
            await page.waitForTimeout(1500);
            await ghi(page, info, 'nghe-tu-vung-ai');
        });

        await buoc(info, 'doc', async () => {
            await page.goto('/app/doc');
            await page.locator('main li a').first().click();
            await page.waitForURL(/\/doc\/\d+/);
            const nhom = page.getByRole('radiogroup');
            const n = await nhom.count();
            for (let i = 0; i < n; i++) await nhom.nth(i).getByRole('radio').first().check();
            if (n === 0) {
                const fs = page.locator('fieldset');
                for (let i = 0; i < (await fs.count()); i++) await fs.nth(i).getByRole('radio').first().check();
            }
            await page.getByRole('button', { name: 'Nộp bài' }).click();
            await page.waitForTimeout(2000);
            await ghi(page, info, 'doc-kq');
        });

        await buoc(info, 'de', async () => {
            await page.goto('/app/de-luyen');
            await page.locator('main li a').first().click();
            await page.waitForURL(/\/de-luyen\/\d+/);
            await page.getByRole('button', { name: /Bắt đầu làm|Làm lại/ }).click();
            await page.waitForTimeout(2000);
            await ghi(page, info, 'de-dang-lam');
            await page.getByRole('link', { name: /Làm phần/ }).first().click();
            await page.waitForTimeout(2000);
            await ghi(page, info, 'de-phan');
        });
    });
});

test('khảo sát 2: màn Đơn (người học thử)', async ({ page }, info) => {
    await sang(page);
    await page.goto('/giao-dien/l');
    await buoc(info, 'don', async () => {
        await page.goto('/app/goi');
        await ghi(page, info, 'goi-sang');
        await page.getByRole('link', { name: /^LB\d+/ }).first().click();
        await page.waitForURL(/\/don\//);
        await ghi(page, info, 'don');
    });
    await page.goto('/app/lo-trinh');
    await ghi(page, info, 'lo-trinh-sang');
});
