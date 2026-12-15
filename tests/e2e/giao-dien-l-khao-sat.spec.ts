import AxeBuilder from '@axe-core/playwright';
import { test, type Page, type TestInfo } from '@playwright/test';
import { chupDu } from './phien';

// Khảo sát các màn chưa làm lại ở giao diện L (soạn đợt 5d): chụp từng màn, in tràn ngang và lỗi axe ra log (dòng "KS|").
// Chỉ đọc, không khẳng định gì: chạy khi commit có [anh].

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function ghi(page: Page, info: TestInfo, ten: string) {
    await page.waitForLoadState('networkidle').catch(() => {});
    await page.evaluate(() => document.fonts.ready);
    const skin = await page.locator('html').getAttribute('data-skin');
    const tran = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    const loi = violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' ; ').slice(0, 400)}`);
    console.log(`KS|${info.project.name}|${ten}|${page.url().replace(/^https?:\/\/[^/]+/, '')}|skin=${skin}|tran=${tran}|${loi.join(' ## ') || 'axe-ok'}`);
    await chupDu(page, info, `ks-${ten}`);
}

async function mo(page: Page, info: TestInfo, ten: string, duong: string) {
    try {
        await page.goto(duong);
        await ghi(page, info, ten);
    } catch (e) {
        console.log(`KS|${info.project.name}|${ten}|${duong}|HONG|${String(e).slice(0, 200)}`);
    }
}

/** Mở link đầu tiên trong main có href khớp mẫu (trang chi tiết của một danh sách). */
async function moCon(page: Page, info: TestInfo, ten: string, mau: RegExp) {
    try {
        const hrefs = await page.locator('main a[href]').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
        const href = hrefs.find((h) => mau.test(h));
        if (!href) {
            console.log(`KS|${info.project.name}|${ten}|-|KHONG-CO-LINK|${hrefs.slice(0, 8).join(',')}`);
            return;
        }
        await page.goto(href);
        await ghi(page, info, ten);
    } catch (e) {
        console.log(`KS|${info.project.name}|${ten}|-|HONG|${String(e).slice(0, 200)}`);
    }
}

test.describe('khảo sát giao diện L', () => {
    test.skip(process.env.ANH_DU !== '1', 'chỉ chạy khi chụp đủ ảnh');
    test.setTimeout(240_000);

    test('luyện tập và bốn kỹ năng', async ({ page }, info) => {
        await page.goto('/giao-dien/l');
        await mo(page, info, 'bai-tap', '/app/bai-tap');
        await mo(page, info, 'ngu-phap', '/app/ngu-phap');
        await moCon(page, info, 'bai-ngu-phap', /\/app\/ngu-phap\/.+/);
        await mo(page, info, 'nghe', '/app/nghe');
        await moCon(page, info, 'nghe-bai', /\/app\/nghe\/\d+$/);
        const nghe = page.url().match(/\/app\/nghe\/(\d+)/)?.[1];
        if (nghe) {
            await mo(page, info, 'nghe-loi-thoai', `/app/nghe/${nghe}/loi-thoai`);
            await mo(page, info, 'nghe-cau-hoi', `/app/nghe/${nghe}/cau-hoi`);
            await mo(page, info, 'nghe-tu-vung', `/app/nghe/${nghe}/tu-vung`);
        }
        await mo(page, info, 'doc', '/app/doc');
        await moCon(page, info, 'doc-bai', /\/app\/doc\/\d+/);
        await mo(page, info, 'viet', '/app/viet');
        await moCon(page, info, 'viet-bai', /\/app\/viet\/\d+/);
        await mo(page, info, 'noi', '/app/noi');
        await moCon(page, info, 'noi-bai', /\/app\/noi\/\d+/);
        await mo(page, info, 'de-luyen', '/app/de-luyen');
        await moCon(page, info, 'de-luyen-bai', /\/app\/de-luyen\/\d+/);
    });

    test('lộ trình, hỏi AI, gói, bộ thẻ và các màn phụ', async ({ page }, info) => {
        await page.goto('/giao-dien/l');
        await mo(page, info, 'lo-trinh', '/app/lo-trinh');
        await moCon(page, info, 'lo-trinh-module', /\/app\/lo-trinh\/\d+/);
        await mo(page, info, 'hoi-ai', '/app/hoi-ai');
        await mo(page, info, 'goi', '/app/goi');
        await mo(page, info, 'bo-the', '/app/bo-the');
        await moCon(page, info, 'bo-the-chi-tiet', /\/app\/bo-the\/\d+/);
        await mo(page, info, 'cap-do', '/app/cap-do');
        await mo(page, info, 'giao-tiep', '/app/giao-tiep');
        await mo(page, info, 'so-nhieu', '/app/so-nhieu');
        await mo(page, info, 'dong-tu', '/app/dong-tu');
        await mo(page, info, 'lien-he', '/app/lien-he');
        await mo(page, info, 'tro-giup', '/app/tro-giup');
        await mo(page, info, 'khong-thay', '/app/khong-co-trang-nay');
    });

    test('trang công khai và trang tài khoản', async ({ browser }, info) => {
        const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] }, viewport: info.project.use.viewport ?? undefined });
        const page = await ctx.newPage();
        await page.goto('/giao-dien/l');
        await mo(page, info, 'ck-gia', '/vi/preise');
        await mo(page, info, 'ck-ngu-phap', '/vi/grammatik');
        try {
            const hrefs = await page.locator('a[href*="/grammatik/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''));
            if (hrefs[0]) await mo(page, info, 'ck-bai', hrefs[0]);
        } catch {
            /* bỏ qua */
        }
        try {
            const goc = await (await page.request.get('/sitemap.xml')).text();
            const tep = [...goc.matchAll(/<loc>([^<]+sitemap-wort-vi-[^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)[0];
            const tu = tep ? [...(await (await page.request.get(tep)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)[0] : undefined;
            if (tu) await mo(page, info, 'ck-tu', tu);
            else console.log(`KS|${info.project.name}|ck-tu|-|KHONG-CO-LINK|`);
        } catch (e) {
            console.log(`KS|${info.project.name}|ck-tu|-|HONG|${String(e).slice(0, 200)}`);
        }
        await mo(page, info, 'dang-ky', '/dang-ky');
        await mo(page, info, 'quen-mat-khau', '/quen-mat-khau');
        await mo(page, info, 'dieu-khoan', '/dieu-khoan');
        await ctx.close();
    });
});
