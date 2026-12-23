import { expect, test, type Page } from '@playwright/test';

// Cổng beta, mục tự kiểm 2: CSP chặt (docs/viec-cong-beta.md mục 1.4 a) không chặn gì của app trên trình duyệt thật, hai cỡ
// màn hình (service worker có CSP riêng: pwa.spec.ts đạt nguyên là đủ). Mỗi trang ghi mọi sự kiện securitypolicyviolation và mọi thông báo console nhắc tới Content Security Policy.

const TRANG = [
    '/app/hom-nay',
    '/app/hoc?che-do=listening&chu-de=banh-mi-tu-vung',
    '/app/chu-de/banh-mi-tu-vung',
    '/app/tra-tu?q=brot',
    '/app/ngu-phap/g-A1-22',
    '/app/bai-tap',
    '/app/de-luyen',
    '/app/lo-trinh',
    '/app/thanh-tich',
    '/app/hoi-ai',
    '/app/cai-dat',
    '/app/cai-dat/viec-hoc',
    '/app/goi',
    '/app/don/01JF0000000000000000000ABC',
    '/app/so-tay',
    '/app/nghe',
    '/app/doc',
    '/app/viet',
    '/app/noi',
] as const;

async function ghiViPham(page: Page) {
    const loi: string[] = [];
    page.on('console', (m) => {
        if (/Content Security Policy|Refused to/i.test(m.text())) loi.push(m.text());
    });
    await page.addInitScript(() => {
        (window as unknown as { __csp: string[] }).__csp = [];
        document.addEventListener('securitypolicyviolation', (e) =>
            (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`),
        );
    });
    return loi;
}

test('mười một màn của app học không vi phạm CSP', async ({ page }) => {
    const loi = await ghiViPham(page);
    for (const duong of TRANG) {
        await page.goto(duong);
        await page.waitForLoadState('networkidle');
        const viPham = await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
        expect(viPham, duong).toEqual([]);
    }
    expect(loi).toEqual([]);
});

test.describe('trang công khai', () => {
    test.use({ storageState: { cookies: [], origins: [] } });
    test('trang chủ, đăng nhập, quyền riêng tư không vi phạm CSP', async ({ page }) => {
        const loi = await ghiViPham(page);
        for (const duong of ['/', '/dang-nhap', '/quyen-rieng-tu', '/vi', '/vi/grammatik', '/vi/grammatik/g-A1-22']) {
            await page.goto(duong);
            await page.waitForLoadState('networkidle');
            const viPham = await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
            expect(viPham, duong).toEqual([]);
        }
        expect(loi).toEqual([]);
    });
});
