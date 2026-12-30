import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// Giao diện L, đợt 1 (docs/viec-giao-dien-l-dot-1.md, mục 3): cookie xem thử giao_dien=l đổi màu, phông, bo góc ở app học
// và các trang Blade; bố cục chưa đổi. Không ghi dữ liệu, không đổi giao diện chung (test khác chạy song song ở giao diện cũ).

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const TAT_CHUYEN_DONG = '*, *::before, *::after { transition: none !important; animation: none !important; }';

type PlatformFont = { familyName: string; isCustomFont: boolean; glyphCount: number };

async function renderedFonts(page: Page, selector: string): Promise<PlatformFont[]> {
    const cdp = await page.context().newCDPSession(page);
    try {
        await cdp.send('DOM.enable');
        await cdp.send('CSS.enable');
        const { root } = await cdp.send('DOM.getDocument', { depth: -1 });
        const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector });
        const { fonts } = await cdp.send('CSS.getPlatformFontsForNode', { nodeId });
        return fonts as PlatformFont[];
    } finally {
        await cdp.detach();
    }
}

const ten = (fonts: PlatformFont[]) => fonts.map((f) => `${f.familyName}${f.isCustomFont ? '' : ' (máy)'}:${f.glyphCount}`).join(', ');

// Đợt 9: chỉ còn giao diện L, không còn cookie xem thử; giữ hàm để các test cũ không phải đổi.
async function batL(page: Page) {
    void page;
}

async function axe(page: Page) {
    await page.addStyleTag({ content: TAT_CHUYEN_DONG });
    await page.evaluate(() => window.scrollTo(0, 0));
    const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
    return violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
}

async function choAnhDau(page: Page) {
    // Đợt 11: chờ ảnh bìa đầu tiên tải xong rồi mới kiểm hay chụp. Dải bìa trên điện thoại (đợt 27g) đứng ở chương đang học,
    // các bìa trước đó nằm ngoài mép trái và tải lười: chỉ xét ảnh nằm trong bề ngang màn hình.
    await expect
        .poll(
            () =>
                page.evaluate(() => {
                    const anh = [...document.querySelectorAll<HTMLImageElement>('main img')].find((i) => {
                        const r = i.getBoundingClientRect();
                        return r.width > 0 && r.right > 0 && r.left < window.innerWidth;
                    });
                    return !!anh && anh.complete && anh.naturalWidth > 0;
                }),
            { timeout: 15_000 },
        )
        .toBe(true);
}

async function kiemMan(page: Page, ten: string) {
    await expect(page.locator('html')).toHaveAttribute('data-skin', 'l');
    await page.evaluate(() => document.fonts.ready);
    const tran = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect.soft(tran, `${ten}: tràn ngang ${tran}px`).toBeLessThanOrEqual(0);
    expect.soft(await axe(page), `${ten}: axe`).toEqual([]);
}

test('phông Wix Madefor cho chữ tiếng Việt, tiếng Đức và tiêu đề; mũi tên (không có trong phông) vẫn hiện', async ({ page }) => {
    await batL(page);
    await page.goto('/kiem-chu');
    await expect(page.locator('html')).toHaveAttribute('data-skin', 'l');
    await page.evaluate(async () => {
        const them = (id: string, tag: string, chu: string, lang: string) => {
            const n = document.createElement(tag);
            n.id = id;
            n.lang = lang;
            n.textContent = chu;
            document.body.append(n);
        };
        them('mau-l-vi', 'p', 'Học tiếng Đức mỗi ngày một chút, ôn đều thì nhớ lâu. Ứng dụng, ưu đãi, đường, ở, ỹ.', 'vi');
        them('mau-l-de', 'p', 'Ich möchte zwei Brötchen. Die Straße ist schön. Äpfel, Öl, Übung, GROẞE.', 'de');
        them('mau-l-h', 'h2', 'Chủ đề: Đồ ăn và thức uống', 'vi');
        them('mau-l-mui', 'p', 'đi → về', 'vi');
        await document.fonts.ready;
    });

    for (const [chon, phong] of [
        ['#mau-l-vi', 'Wix Madefor Text'],
        ['#mau-l-de', 'Wix Madefor Text'],
        ['#mau-l-h', 'Wix Madefor Display'],
    ] as const) {
        await expect
            .poll(async () => {
                const f = await renderedFonts(page, chon);
                return f.every((x) => x.isCustomFont && x.familyName.startsWith(phong)) ? '' : ten(f);
            }, { message: chon, timeout: 15_000 })
            .toBe('');
    }

    await expect
        .poll(async () => {
            const f = await renderedFonts(page, '#mau-l-mui');
            // → không có trong Wix Madefor lẫn bộ chữ Be Vietnam Pro đã khai: một ký tự vẽ bằng phông khác, chữ còn lại vẫn Wix
            const wix = f.filter((x) => x.isCustomFont && x.familyName.startsWith('Wix Madefor Text')).reduce((n, x) => n + x.glyphCount, 0);
            const khac = f.filter((x) => !(x.isCustomFont && x.familyName.startsWith('Wix Madefor'))).reduce((n, x) => n + x.glyphCount, 0);
            return wix > 0 && khac === 1 ? '' : ten(f);
        }, { timeout: 15_000 })
        .toBe('');
});

for (const theme of ['light', 'dark'] as const) {
    const nhan = theme === 'light' ? 'sáng' : 'tối';
    const duoi = theme === 'light' ? 'sang' : 'toi';

    test(`app học ở giao diện L (${nhan}): Hôm nay, Chủ đề, thẻ từ, Cài đặt không tràn ngang, đạt WCAG 2.2 AA`, async ({ page }, info) => {
        await page.addInitScript((t) => {
            window.localStorage.setItem('lernbuch.caidat.v1', JSON.stringify({ theme: t }));
            window.localStorage.setItem('lernbuch.caidat.cho', JSON.stringify({ theme: t }));
        }, theme);
        await batL(page);

        await page.goto('/app/hom-nay');
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.locator('h1').first()).toBeVisible();
        await kiemMan(page, 'hom-nay');
        await chupDu(page, info, `l-hom-nay-${duoi}`);

        // Đợt 27g: một chương mỗi lúc, chương đang học theo lộ trình (cây chủ đề giả, đủ loại chương); phiếu trình độ
        await page.route(CAY_CHU_DE, (r) => r.fulfill({ json: { data: cayChuDeGia() } }));
        await page.goto('/app/chu-de');
        await expect(page.getByRole('heading', { level: 2, name: 'Im Büro' })).toBeVisible();
        await choAnhDau(page);
        await kiemMan(page, 'chu-de');
        await chupDu(page, info, `l-chu-de-${duoi}`);
        await page.getByRole('button', { name: /đổi trình độ hay nhóm chủ đề$/ }).click();
        await expect(page.getByRole('dialog', { name: 'Trình độ' })).toBeVisible();
        await kiemMan(page, 'chu-de-trinh-do');
        await chupDu(page, info, `l-chu-de-trinh-do-${duoi}`, false);
        await page.unroute(CAY_CHU_DE);

        // Đợt 27g: trang một chủ đề; mở hàng tìm và lọc, rồi che nghĩa
        await page.goto('/app/chu-de/banh-mi-tu-vung');
        await expect(page.locator('[data-o-tu]').first()).toBeVisible();
        await kiemMan(page, 'trang-chu-de');
        await chupDu(page, info, `l-trang-chu-de-${duoi}`);
        await page.getByRole('button', { name: 'Tìm và lọc' }).click();
        await expect(page.getByRole('searchbox', { name: 'Tìm trong chủ đề' })).toBeVisible();
        await kiemMan(page, 'trang-chu-de-loc');
        await chupDu(page, info, `l-trang-chu-de-loc-${duoi}`);
        await page.getByRole('button', { name: 'Đóng và bỏ lọc' }).click();
        await page.getByRole('button', { name: 'Che nghĩa để tự kiểm tra' }).click();
        await kiemMan(page, 'trang-chu-de-che');
        await chupDu(page, info, `l-trang-chu-de-che-${duoi}`);
        await page.getByRole('button', { name: 'Che nghĩa để tự kiểm tra' }).click();

        await page.getByRole('link', { name: 'das Brötchen', exact: true }).click();
        await expect(page.locator('h1')).toHaveText('das Brötchen');
        await kiemMan(page, 'the-tu');
        await chupDu(page, info, `l-the-tu-${duoi}`);

        await page.goto('/app/cai-dat');
        await expect(page.locator('h1').first()).toBeVisible();
        await kiemMan(page, 'cai-dat');
        await chupDu(page, info, `l-cai-dat-${duoi}`);
        // Đợt 27h: máy tính có hai khung, danh sách đứng yên; điện thoại thì nhóm là màn riêng
        const nhom = page.getByRole('navigation', { name: 'Các nhóm cài đặt' });
        await nhom.getByRole('link', { name: /^Việc học/ }).click();
        await expect(page.getByRole('region', { name: 'Lịch học' })).toBeVisible();
        await expect(nhom).toHaveCount(info.project.name === 'may-tinh' ? 1 : 0);
        await kiemMan(page, 'cai-dat-viec-hoc');
        await chupDu(page, info, `l-cai-dat-viec-hoc-${duoi}`);
    });
}

test('trang chủ và trang đăng nhập ở giao diện L: không tràn ngang, đạt WCAG 2.2 AA', async ({ browser, page }, info) => {
    await batL(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await kiemMan(page, 'trang-chu');
    await chupDu(page, info, 'l-trang-chu-sang');

    // Người đã đăng nhập bị chuyển khỏi /dang-nhap: mở bằng cửa sổ chưa đăng nhập
    const ctx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
    const khach = await ctx.newPage();
    await batL(khach);
    await khach.goto('/dang-nhap');
    await expect(khach.getByRole('button', { name: 'Đăng nhập' })).toBeVisible();
    await kiemMan(khach, 'dang-nhap');
    await chupDu(khach, info, 'l-dang-nhap-sang');
    await ctx.close();
});

test('đợt 9: chỉ còn giao diện L; màu nền là màu giấy L kể cả khi bỏ thuộc tính data-skin; đường xem thử đã bỏ', async ({ page }) => {
    // Ghi cả khoá "cho" (thay đổi chờ đồng bộ) như hai test sáng, tối ở trên: các test chạy song song dùng chung một tài
    // khoản, thiếu khoá này thì cài đặt "tối" mà test kia vừa đẩy lên máy chủ đè lên "sáng" ở đây (CI 25/12/2026 đỏ vì thế).
    await page.addInitScript(() => {
        window.localStorage.setItem('lernbuch.caidat.v1', JSON.stringify({ theme: 'light' }));
        window.localStorage.setItem('lernbuch.caidat.cho', JSON.stringify({ theme: 'light' }));
    });
    await page.goto('/app/hom-nay');
    await expect(page.locator('html')).toHaveAttribute('data-skin', 'l');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.addStyleTag({ content: TAT_CHUYEN_DONG });
    const [nen, nenKhongSkin] = await page.evaluate(() => {
        const nen = () => getComputedStyle(document.body).backgroundColor;
        const co = nen();
        delete document.documentElement.dataset.skin;
        const khong = nen();
        document.documentElement.dataset.skin = 'l';
        return [co, khong];
    });
    expect(nen).toBe('oklch(0.975 0.008 75)');
    expect(nenKhongSkin).toBe(nen);

    expect((await page.goto('/giao-dien/cu'))?.status()).toBe(404);
});

// Đợt 2 (docs/viec-giao-dien-l-dot-2.md): khung app 4 mục, ô Tài khoản, trang chủ L

for (const theme of ['light', 'dark'] as const) {
    const duoi = theme === 'light' ? 'sang' : 'toi';

    test(`khung L (${duoi}): máy tính có 5 mục và ô Tài khoản dùng bằng bàn phím; điện thoại có thanh dưới 5 mục`, async ({ page }, info) => {
        await page.addInitScript((t) => {
            window.localStorage.setItem('lernbuch.caidat.v1', JSON.stringify({ theme: t }));
            window.localStorage.setItem('lernbuch.caidat.cho', JSON.stringify({ theme: t }));
        }, theme);
        await batL(page);
        await page.goto('/app/hom-nay');
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.locator('h1').first()).toBeVisible();

        if (info.project.name === 'dien-thoai') {
            const duoiNav = page.locator('nav.fixed[aria-label="Điều hướng chính"]');
            const muc = duoiNav.getByRole('link');
            await expect(muc).toHaveText(['Hôm nay', 'Lộ trình', 'Chủ đề', 'Kỹ năng', 'Tra từ']);
            for (const cao of await muc.evaluateAll((ds) => ds.map((a) => a.getBoundingClientRect().height))) expect(cao).toBeGreaterThanOrEqual(44);
            await muc.filter({ hasText: 'Kỹ năng' }).click();
            await expect(page).toHaveURL(/\/app\/bai-tap$/);
            await expect(page.getByRole('heading', { level: 1, name: 'Kỹ năng' })).toBeVisible();
            // Đợt 11: lưới ô ảnh, ô đầu là Nghe; không còn chữ xu
            await expect(page.getByRole('navigation', { name: 'Cách luyện' }).getByRole('link').first()).toHaveAttribute('href', '/app/nghe');
            await choAnhDau(page);
            await expect(page.getByText(/\bxu\b/)).toHaveCount(0);
            await kiemMan(page, 'bai-tap');
            await chupDu(page, info, `l-bai-tap-${duoi}`);
            return;
        }

        const tren = page.locator('header nav[aria-label="Điều hướng chính"]');
        await expect(tren.getByRole('link')).toHaveText(['Hôm nay', 'Lộ trình', 'Chủ đề', 'Kỹ năng', 'Tra từ']);
        const nut = page.getByRole('button', { name: 'Tài khoản', exact: true });
        await nut.focus();
        await page.keyboard.press('Enter');
        await expect(nut).toHaveAttribute('aria-expanded', 'true');
        const o = page.getByRole('navigation', { name: 'Tài khoản' });
        await expect(o).toBeVisible();
        await kiemMan(page, 'o-tai-khoan');
        await chupDu(page, info, `l-o-tai-khoan-${duoi}`);

        await page.keyboard.press('Escape');
        await expect(o).toHaveCount(0);
        await expect(nut).toBeFocused();

        await nut.click();
        await o.getByRole('link', { name: 'Cài đặt' }).click();
        await expect(page).toHaveURL(/\/app\/cai-dat$/);
        await expect(o).toHaveCount(0);
        await expect(nut).toHaveAttribute('aria-expanded', 'false');
    });
}

test('trang chủ L: tiêu đề mới, không tràn ngang ở 320px, nút chính màu nhấn khác nút trên thanh nổi', async ({ page }) => {
    await batL(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-skin', 'l');
    await expect(page.locator('h1')).toHaveText('Sáng mai ở Đức, bạn sẽ nói gì?');

    // Đợt 15: nút vào app trên menu chỉ có nền khi menu đã nổi (cuộn xuống)
    await page.evaluate(() => window.scrollTo(0, 400));
    await expect(page.locator('html')).toHaveAttribute('data-cuon', '');
    const [chinh, thanh] = await page.evaluate(() => {
        const nen = (e: Element | null) => (e ? getComputedStyle(e).backgroundColor : '');
        return [nen(document.querySelector('.lb-tc-dau .lb-tc-nut-chinh')), nen(document.querySelector('.lb-tc-menu .lb-tc-vao'))];
    });
    expect(chinh).not.toBe('');
    expect(thanh).not.toBe('rgba(0, 0, 0, 0)');
    expect(chinh).not.toBe(thanh);
    await page.evaluate(() => window.scrollTo(0, 0));

    await page.setViewportSize({ width: 320, height: 720 });
    await kiemMan(page, 'trang-chu-320');
});

// Đợt 3 (docs/viec-giao-dien-l-dot-3.md): ảnh mỗi ngày làm ảnh nền trang chủ L (web-checks.sh nạp hai ảnh mẫu đang bật)
test('trang chủ L: ảnh của ngày tải được, có danh sách từ tiếng Đức, đạt WCAG, không tràn ở 320px', async ({ page }) => {
    await batL(page);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    const anh = page.locator('header img[srcset]').first();
    await expect(anh).toBeVisible();
    await expect.poll(() => anh.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), { timeout: 15_000 }).toBe(true);
    await expect(page.locator('[data-tu-anh] [lang="de"]').first()).toBeVisible();
    await kiemMan(page, 'trang-chu-anh');

    await page.setViewportSize({ width: 320, height: 720 });
    await kiemMan(page, 'trang-chu-anh-320');
});

// Đợt 4 (docs/viec-giao-dien-l-dot-4.md): Hôm nay mới có ảnh của ngày, màn Ảnh hôm nay, Tiến độ.
// Chỉ đọc, trừ một phiên học mở rồi thoát (không chấm thẻ nào).
test('Hôm nay L: ảnh của ngày, phiếu từ, màn Ảnh hôm nay, học các từ, Tiến độ; đạt WCAG, không tràn ở 320px', async ({ page }, info) => {
    await batL(page);
    await page.goto('/app/hom-nay');
    await expect(page.getByRole('region', { name: 'Ôn thẻ từ' })).toBeVisible();
    const anh = page.locator('[data-anh-ngay] img').first();
    await expect(anh).toBeVisible();
    await expect.poll(() => anh.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), { timeout: 15_000 }).toBe(true);
    await kiemMan(page, 'hom-nay-l');
    await chupDu(page, info, 'l-hom-nay-anh');

    if (info.project.name !== 'dien-thoai') {
        const nhan = page.locator('[data-anh-ngay] button[aria-haspopup="dialog"]:visible').first();
        await nhan.click();
        const hop = page.getByRole('dialog');
        await expect(hop).toBeVisible();
        await expect(hop.locator('[lang="de"]').first()).toBeVisible();
        expect(await axe(page), 'phieu-tu: axe').toEqual([]);
        await page.keyboard.press('Escape');
        await expect(hop).toBeHidden();
        await expect(nhan).toBeFocused();
    }

    // Đợt 27: ảnh phủ hết bề ngang, sát mép; điện thoại chỉ nhãn của từ chính, máy tính các nhãn còn trong khung; nhãn không bị cắt chữ
    const nhanHien = page.locator('[data-khung-ngang] [data-nhan-tu]:visible');
    const phuNgang = () =>
        page.locator('[data-khung-ngang]').evaluate((k) => {
            const r = k.getBoundingClientRect();
            const tron = [...k.querySelectorAll<HTMLElement>('[data-nhan-tu]')].filter((x) => x.offsetWidth > 0 && getComputedStyle(x).visibility === 'visible');
            const loi = tron.filter((x) => {
                const n = x.getBoundingClientRect();
                return n.left < r.left || n.right > r.right || n.top < r.top || n.bottom > r.bottom;
            });
            return { trai: Math.round(r.left) + 0, thieu: Math.round(document.documentElement.clientWidth - r.right), loi: loi.length };
        });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(nhanHien).toHaveCount(1);
    await expect.poll(phuNgang).toEqual({ trai: 0, thieu: 0, loi: 0 });
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => nhanHien.count()).toBeGreaterThan(0);
    await expect.poll(phuNgang).toEqual({ trai: 0, thieu: 0, loi: 0 });

    await page.setViewportSize({ width: 320, height: 720 });
    await kiemMan(page, 'hom-nay-l-320');

    await page.goto('/app/anh-hom-nay');
    await expect(page.getByRole('heading', { level: 1, name: 'Ảnh hôm nay' })).toBeVisible();
    // Đợt 27i: nhãn của mọi từ nằm trọn trong ảnh, không chồng lên nhau, kể cả ở 320px
    const nhanLoi = () =>
        page.locator('[data-khung-lon]').evaluate((k) => {
            const r = k.getBoundingClientRect();
            const o = [...k.querySelectorAll<HTMLElement>('[data-nhan-tu]')].filter((x) => getComputedStyle(x).visibility === 'visible').map((x) => x.getBoundingClientRect());
            const ra = o.filter((n) => n.left < r.left || n.right > r.right || n.top < r.top || n.bottom > r.bottom).length;
            const chong = o.filter((a, i) => o.slice(i + 1).some((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)).length;
            return { co: o.length > 0, ra, chong };
        });
    await expect.poll(nhanLoi).toEqual({ co: true, ra: 0, chong: 0 });
    await kiemMan(page, 'anh-hom-nay-320');
    await page.setViewportSize({ width: 1280, height: 800 });
    await kiemMan(page, 'anh-hom-nay');
    // Ảnh của ngày bốc ngẫu nhiên trong hai ảnh mẫu; chỉ ảnh có từ trùng thẻ mới có nút học
    const hoc = page.getByRole('link', { name: /^Học \d+ từ này$/ });
    if ((await hoc.count()) > 0) {
        await hoc.click();
        await expect(page).toHaveURL(/\/app\/hoc\?the=\d+/);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    }
    // Đợt 16: Tiến độ gộp vào cuối Hôm nay; đường cũ chuyển về /hom-nay#tien-do
    await page.goto('/app/thanh-tich');
    await expect(page).toHaveURL(/\/app\/hom-nay#tien-do$/);
    await expect(page.getByRole('heading', { level: 2, name: 'Tiến độ' })).toBeInViewport();
    await expect(page.getByRole('tablist', { name: 'Chọn ngày' })).toBeVisible();
    await kiemMan(page, 'tien-do');
    await chupDu(page, info, 'l-tien-do');
});

// Đợt 4b (docs/viec-giao-dien-l-dot-4b.md): phiên học theo mẫu mới. Không chấm thẻ nào (không ghi tiến độ của người học thử dùng chung).
for (const theme of ['light', 'dark'] as const) {
    const duoi = theme === 'light' ? 'sang' : 'toi';

    test(`phiên học L (${duoi}): Flashcard trước và sau khi lật, Quiz; đạt WCAG, không tràn ở 320px`, async ({ page }, info) => {
        await page.addInitScript((t) => {
            window.localStorage.setItem('lernbuch.caidat.v1', JSON.stringify({ theme: t }));
            window.localStorage.setItem('lernbuch.caidat.cho', JSON.stringify({ theme: t }));
        }, theme);
        await batL(page);

        await page.goto('/app/hoc');
        await expect(page.locator('[data-the-l]')).toBeVisible();
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await kiemMan(page, `hoc-${duoi}`);
        await chupDu(page, info, `l-hoc-${duoi}`);
        await page.keyboard.press('Space');
        await expect(page.getByRole('group', { name: 'Tự chấm' })).toBeVisible();
        await kiemMan(page, `hoc-lat-${duoi}`);
        await chupDu(page, info, `l-hoc-lat-${duoi}`);
        await page.setViewportSize({ width: 320, height: 720 });
        await kiemMan(page, `hoc-lat-320-${duoi}`);
        await page.keyboard.press('Escape');
        await expect(page).toHaveURL(/\/app\/hom-nay$/);

        await page.goto('/app/hoc?che-do=quiz');
        await expect(page.locator('[data-the-l]')).toBeVisible();
        await expect(page.getByRole('heading', { level: 1, name: 'Chọn nghĩa đúng' })).toBeVisible();
        await kiemMan(page, `quiz-${duoi}`);
        await chupDu(page, info, `l-quiz-${duoi}`);
        await page.keyboard.press('Escape');
        await expect(page).toHaveURL(/\/app\/hom-nay$/);
    });
}

// Đợt 5a, 27h: đầu trang Thẻ từ, nhóm Cài đặt, cây Chủ đề. Chỉ đọc, không đổi cài đặt.
test('Thẻ từ, Cài đặt (danh sách nhóm rồi tới nhóm), Chủ đề ở giao diện L: đạt WCAG, không tràn ở 320px', async ({ page }, info) => {
    await batL(page);
    await page.goto('/app/chu-de/banh-mi-tu-vung');
    await page.getByRole('link', { name: 'das Brötchen', exact: true }).click();
    await expect(page.locator('[data-dau-the]')).toBeVisible();
    await kiemMan(page, 'the-tu-l');
    await chupDu(page, info, 'l-the-tu-dau');
    await page.setViewportSize({ width: 320, height: 720 });
    await kiemMan(page, 'the-tu-l-320');

    await page.goto('/app/cai-dat');
    const nhom = page.getByRole('navigation', { name: 'Các nhóm cài đặt' });
    await expect(nhom.getByRole('link')).toHaveCount(6);
    await kiemMan(page, 'cai-dat-l-320');
    await nhom.getByRole('link', { name: /^Việc học/ }).click();
    await expect(page).toHaveURL(/\/app\/cai-dat\/viec-hoc$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Việc học' })).toBeVisible();
    await kiemMan(page, 'cai-dat-viec-hoc-320');
    await chupDu(page, info, 'l-cai-dat-viec-hoc-320');
    await page.getByRole('navigation', { name: 'Vị trí' }).getByRole('link', { name: 'Cài đặt' }).click();
    await expect(nhom).toBeVisible();

    await page.goto('/app/chu-de');
    await expect(page.locator('[data-chu-de]').first()).toBeVisible();
    await kiemMan(page, 'chu-de-l-320');
    await chupDu(page, info, 'l-chu-de-gon');
});

// Đợt 27g (docs/viec-giao-dien-l-dot-27.md mục 7.1): cây chủ đề giả, A1 sáu chương (chương 3 đang học theo lộ trình, chương 6 chưa có
// ảnh), A2 một chương, B1 thuộc gói Premium, một nhóm gom theo chủ đề.
const CAY_CHU_DE = /\/api\/v1\/chu-de\?bo=vocab$/;
function cayChuDeGia() {
    const cd = (slug: string, name: string, hoc: number, n: number, locked = false) => ({ slug, name, icon: null, card_count: n, learned_count: hoc, ...(locked ? { locked: true } : {}) });
    const nhom = (slug: string, name: string, parents: { slug: string; name: string; topics: ReturnType<typeof cd>[] }[]) => {
        const cds = parents.flatMap((p) => p.topics);
        return { slug, name, topic_count: cds.length, card_count: cds.reduce((a, c) => a + c.card_count, 0), learned_count: cds.reduce((a, c) => a + c.learned_count, 0), parents };
    };
    const a1 = ['Hallo! · Hello!', 'Ich und meine Familie · Me and my family', 'Im Büro · In the office', 'Einkaufen · Shopping', 'Essen und Trinken · Food and drink'];
    return {
        collection: { code: 'vocab', name: 'Từ vựng' },
        topic_count: 20,
        card_count: 700,
        levels: [],
        pos: [],
        current: { group: 'lw-a1', parent: 'lw-k03-x' },
        groups: [
            nhom('lw-a1', 'A1', [
                ...a1.map((name, i) => ({
                    slug: `lw-k0${i + 1}-x`,
                    name,
                    topics: [cd(`x${i}a`, 'Am Arbeitsplatz — At the workplace', i < 2 ? 40 : 12, 40), cd(`x${i}b`, 'Berufe — Jobs', 42, 42), cd(`x${i}c`, 'Termine und Uhrzeiten — Appointments', i < 2 ? 30 : 0, 30)],
                })),
                { slug: 'lw-x-a1', name: 'Extra vocabulary A1', topics: [cd('x9', 'Extra vocabulary A1', 0, 60)] },
            ]),
            nhom('lw-a2', 'A2', [{ slug: 'lw-k13-x', name: 'Reisen · Travel', topics: [cd('y1', 'Am Bahnhof — At the station', 0, 35)] }]),
            nhom('lw-b1', 'B1', [{ slug: 'lw-k25-x', name: 'Beziehungen · Relationships', topics: [cd('z1', 'Freunde — Friends', 0, 35, true)] }]),
            nhom('lw-themen', 'Wortschatz nach Themen · Vocabulary by topic', [{ slug: 'lw-t05-x', name: 'Essen und Trinken', topics: [cd('t1', 'Obst — Fruit', 0, 35)] }]),
        ],
    };
}

test('Chủ đề (đợt 27g): vuốt dải bìa (điện thoại) hay chọn ở kệ ảnh (máy tính) để đổi chương; đổi trình độ trong phiếu; 320px', async ({ page }, info) => {
    await page.route(CAY_CHU_DE, (r) => r.fulfill({ json: { data: cayChuDeGia() } }));
    await page.goto('/app/chu-de');
    const ten = page.locator('main').getByRole('heading', { level: 2 });
    await expect(ten).toHaveText('Im Büro');
    await expect(page.getByRole('link', { name: 'Học từ: Am Arbeitsplatz' })).toBeVisible();
    if (info.project.name === 'dien-thoai') {
        // Bìa đang chọn nằm giữa màn; vuốt sang bìa kế thì tên và danh sách đổi theo
        const dai = page.getByRole('group', { name: 'Các mục, vuốt ngang để chuyển' });
        const giua = await dai.locator('[aria-current]').evaluate((e) => {
            const r = e.getBoundingClientRect();
            return Math.abs(r.left + r.width / 2 - window.innerWidth / 2);
        });
        expect(giua, 'bìa đang chọn lệch giữa màn (px)').toBeLessThanOrEqual(2);
        await dai.evaluate((e) => {
            const o = e.children[3] as HTMLElement;
            e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
            e.scrollTo({ left: o.offsetLeft + o.offsetWidth / 2 - e.clientWidth / 2, behavior: 'smooth' });
        });
        await expect(ten).toHaveText('Einkaufen');
        await expect(page).toHaveURL(/nhom=lw-a1&muc=lw-k04-x$/);
        await page.getByRole('button', { name: 'Tất cả chương' }).click();
        const phieu = page.getByRole('dialog', { name: 'Tất cả chương' });
        await expect(phieu.getByRole('button')).toHaveCount(7);
        await kiemMan(page, 'chu-de-tat-ca-chuong');
        await chupDu(page, info, 'l-chu-de-tat-ca-chuong', false);
        await phieu.getByRole('button', { name: /^Extra vocabulary A1/ }).click();
        await expect(phieu).toHaveCount(0);
    } else {
        // Máy tính (làm lại 26/12): chương đang xem nằm ở khung rộng phía trên, mọi chương là kệ ảnh phía dưới; không còn cột danh sách
        // có thanh cuộn riêng
        const ds = page.getByRole('complementary', { name: 'Tất cả chương' });
        await expect(ds.getByRole('button')).toHaveCount(6);
        expect(await ds.evaluate((e) => getComputedStyle(e).overflowY), 'kệ chương không được là vùng cuộn riêng').toBe('visible');
        await kiemMan(page, 'chu-de-may-tinh');
        await chupDu(page, info, 'l-chu-de-may-tinh');
        await page.getByRole('button', { name: 'Chương sau' }).click();
        await expect(ten).toHaveText('Einkaufen');
        await expect(page).toHaveURL(/nhom=lw-a1&muc=lw-k04-x$/);
        await ds.getByRole('button', { name: /^Extra vocabulary A1/ }).click();
        // Kệ nằm dưới khung xem: bấm một ô thì khung xem về tầm nhìn, tiêu điểm vào tên chương
        await expect(ten).toBeFocused();
        await expect(ten).toBeInViewport();
    }
    await expect(ten).toHaveText('Extra vocabulary A1');
    await expect(page).toHaveURL(/muc=lw-x-a1$/);
    await page.getByRole('button', { name: /đổi trình độ hay nhóm chủ đề$/ }).click();
    await page.getByRole('dialog', { name: 'Trình độ' }).getByRole('button', { name: /^A2/ }).click();
    await expect(ten).toHaveText('Reisen');
    await expect(page).toHaveURL(/nhom=lw-a2$/);
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto('/app/chu-de');
    await expect(ten).toHaveText('Im Büro');
    await kiemMan(page, 'chu-de-chuong-320');
    await chupDu(page, info, 'l-chu-de-chuong-320');
});

// Đợt 27g: trang một chủ đề có nút vuông mở phiếu chế độ học, hàng tìm và lọc; ô lọc và nút sao bo tròn ở Tra từ, Sổ tay. Chỉ đọc.
test('trang chủ đề, Tra từ, Sổ tay ở giao diện L: đạt WCAG, không tràn ở 320px', async ({ page }, info) => {
    await batL(page);
    await page.goto('/app/chu-de/banh-mi-tu-vung');
    const doi = page.getByRole('button', { name: /^Đổi chế độ, hiện là / });
    await expect(doi).toBeVisible();
    await doi.click();
    await expect(page.getByRole('navigation', { name: 'Chế độ học' }).getByRole('link')).toHaveCount(7);
    await kiemMan(page, 'trang-chu-de-l');
    await chupDu(page, info, 'l-trang-chu-de', false);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.setViewportSize({ width: 320, height: 720 });
    await kiemMan(page, 'trang-chu-de-l-320');
    await page.getByRole('button', { name: 'Tìm và lọc' }).click();
    await expect(page.getByRole('searchbox', { name: 'Tìm trong chủ đề' })).toBeVisible();
    await kiemMan(page, 'trang-chu-de-loc-l-320');
    await chupDu(page, info, 'l-trang-chu-de-loc-320');

    await page.goto('/app/tra-tu');
    await page.getByRole('searchbox').first().fill('brot');
    await expect(page.getByRole('button', { name: /vào sổ tay/ }).first()).toBeVisible();
    await kiemMan(page, 'tra-tu-l-320');
    await chupDu(page, info, 'l-tra-tu');

    await page.goto('/app/so-tay');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await kiemMan(page, 'so-tay-l-320');
    await chupDu(page, info, 'l-so-tay');
});

// Đợt 5c (docs/viec-giao-dien-l-dot-5c.md): Tiến độ theo chặng leo núi. Chỉ đọc.
test('Tiến độ L: đường lên đỉnh, phiếu chặng có ảnh; đạt WCAG, không tràn ở 320px', async ({ page }, info) => {
    await batL(page);
    await page.goto('/app/thanh-tich');
    await expect(page.getByRole('heading', { level: 2, name: 'Đường lên đỉnh' })).toBeVisible();
    await kiemMan(page, 'tien-do-nui');
    const nut = page.getByRole('button', { name: /^Thung lũng/ });
    await nut.click();
    const hop = page.getByRole('dialog', { name: 'Thung lũng' });
    await expect(hop).toBeVisible();
    const anh = hop.locator('img');
    await expect.poll(() => anh.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0), { timeout: 15_000 }).toBe(true);
    expect(await axe(page), 'phieu-chang: axe').toEqual([]);
    await chupDu(page, info, 'l-phieu-chang');
    await page.keyboard.press('Escape');
    await expect(hop).toBeHidden();
    await expect(nut).toBeFocused();

    await page.setViewportSize({ width: 320, height: 720 });
    await kiemMan(page, 'tien-do-nui-320');
    await nut.click();
    await expect(hop).toBeVisible();
    await kiemMan(page, 'phieu-chang-320');
    await page.keyboard.press('Escape');
    await chupDu(page, info, 'l-tien-do-nui');
});

// Đợt 5d, 11: Luyện tập là lưới ô ảnh; thư viện Đọc, Viết, Nói, Đề luyện, Nghe có banner ảnh. Chỉ đọc, không gửi form.
test('Luyện tập L: lưới ô ảnh; thư viện Đọc, Viết, Nói, Đề luyện, Nghe đạt WCAG, không tràn ở 320px', async ({ page }, info) => {
    await batL(page);
    await page.goto('/app/bai-tap');
    const nav = page.getByRole('navigation', { name: 'Cách luyện' });
    await expect(nav.getByRole('link', { name: /^Prüfung/ })).toHaveAttribute('href', '/app/de-luyen');
    await expect(nav.getByRole('link', { name: 'Ngữ pháp', exact: true })).toHaveAttribute('href', '/app/ngu-phap');
    await expect(nav.getByRole('heading', { level: 2 })).toHaveText(['Luyện nhanh']);
    await choAnhDau(page);
    await kiemMan(page, 'luyen-tap-l');
    await chupDu(page, info, 'l-luyen-tap');

    // Đợt 27i: không còn dãy A1 … C2 bày sẵn; mở cấp đang học (chưa học thì A1), đổi trong phiếu trình độ
    await page.goto('/app/doc');
    const vung = page.getByRole('region', { name: 'Bài đọc' });
    await expect(vung.getByRole('link')).toHaveCount(3); // 2 bài của NoiDungThuSeeder + 1 bài Đức–Anh mẫu (đợt 4, web-checks.sh)
    await expect(page.getByRole('link', { name: /^Đọc bài này: / })).toBeVisible();
    await choAnhDau(page);
    await kiemMan(page, 'doc-l');
    await chupDu(page, info, 'l-doc');
    const doiCap = async (cu: string, moi: RegExp) => {
        await page.getByRole('button', { name: `${cu}, đổi trình độ` }).click();
        await page.getByRole('dialog', { name: 'Trình độ' }).getByRole('button', { name: moi }).click();
        await expect(page.getByRole('dialog')).toHaveCount(0);
    };
    await doiCap('A1', /^A2/);
    await expect(vung.getByRole('link')).toHaveCount(1);
    await expect(vung.getByRole('link', { name: /^Neue Fahrradwege/ })).toBeVisible();
    await doiCap('A2', /^Mọi trình độ$/);
    await expect(vung.getByRole('link')).toHaveCount(5);
    await expect(vung.getByRole('heading', { level: 3 })).toHaveText(['A1', 'A2', 'B1']);

    await page.setViewportSize({ width: 320, height: 720 });
    for (const duong of ['/app/doc', '/app/viet', '/app/noi', '/app/de-luyen']) {
        await page.goto(duong);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        await expect(page.getByRole('link', { name: 'Về Kỹ năng' })).toHaveAttribute('href', '/app/bai-tap');
        await expect(page.locator('main li a').first()).toBeVisible();
        await kiemMan(page, `${duong.slice(5)}-l-320`);
    }
    for (const duong of ['/app/bai-tap', '/app/bai-tap/bo', '/app/ngu-phap']) {
        await page.goto(duong);
        await expect(page.locator('h1')).toHaveCount(1);
        // Đợt 27i: Bài tập theo chương và Ngữ pháp (chương mẫu chưa có bìa) không còn banner ảnh
        if (duong === '/app/bai-tap') await choAnhDau(page);
        else await page.waitForLoadState('networkidle');
        await kiemMan(page, `${duong.slice(5).replace('/', '-')}-l-320`);
    }

    await page.goto('/app/nghe');
    const them = page.getByRole('button', { name: 'Thêm link' });
    await them.click();
    await expect(page.getByRole('textbox', { name: 'Link YouTube' })).toBeFocused();
    await kiemMan(page, 'nghe-l-320');
    await chupDu(page, info, 'l-nghe');
});

// Đợt 5e (docs/viec-giao-dien-l-dot-5e.md): Gói của tôi, Lộ trình, khối gập. Chỉ đọc: không bấm Mua, không bấm ô nhánh.
test('Gói, Lộ trình L ở 320px; khối gập có mũi tên; đạt WCAG, không tràn', async ({ page }, info) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await batL(page);

    await page.goto('/app/goi');
    // Đợt 17a: bảng so sánh gập sau "Xem bảng so sánh đầy đủ"
    await page.getByText('Xem bảng so sánh đầy đủ').click();
    await expect(page.getByRole('table', { name: 'Free và Premium' }).getByRole('row')).toHaveCount(13);
    await kiemMan(page, 'goi-l-320');
    await chupDu(page, info, 'l-goi');

    await page.goto('/app/lo-trinh');
    await expect(page.getByRole('heading', { level: 1, name: 'Lộ trình học' })).toBeVisible();
    const dong = page.getByRole('link', { name: /mục ·/ }).first();
    await expect(dong).toBeVisible();
    await kiemMan(page, 'lo-trinh-l-320');
    await chupDu(page, info, 'l-lo-trinh');
    await dong.click();
    await expect(page).toHaveURL(/\/app\/lo-trinh\/\d+$/);
    await expect(page.locator('main ol li a').first()).toBeVisible();
    await kiemMan(page, 'module-l-320');

    await page.goto('/app/viet');
    await page.locator('main li a').first().click();
    const tom = page.locator('summary', { hasText: 'Tiêu chí chấm' });
    await expect(tom).toBeVisible();
    expect(await tom.evaluate((el) => getComputedStyle(el, '::before').content)).not.toBe('none');
    await tom.click();
    await expect(tom.locator('xpath=..')).toHaveAttribute('open', '');
    await kiemMan(page, 'viet-bai-l-320');
});

// Đợt 5f (docs/viec-giao-dien-l-dot-5f.md): bảng điểm Viết và Nói ở 320px; nút AI có khoảng cách biểu tượng và chữ.
test.describe('bảng điểm L, tài khoản có AI', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test('Viết, Nói: bảng điểm xếp lại ở 320px; đạt WCAG, không tràn', async ({ page }, info) => {
        await page.setViewportSize({ width: 320, height: 720 });
        await dangNhap(page, emailHoc(info.project.name, 15));
        await batL(page);

        await page.goto('/app/viet');
        await page.locator('main li a').first().click();
        const o = page.locator('textarea').first();
        await o.fill(
            'Liebe Lena, ich habe am Samstag Geburtstag und mache eine Party. Die Party ist um 18 Uhr bei mir zu Hause. Kannst du bitte einen Kuchen mitbringen? Ich freue mich auf dich. Viele Grüße, Anna',
        );
        await o.press('Control+Enter');
        await expect(page.getByRole('table', { name: 'Điểm từng tiêu chí' })).toBeVisible({ timeout: 15_000 });
        await kiemMan(page, 'viet-kq-l-320');

        await page.goto('/app/noi');
        await page.locator('main li a').first().click();
        const nut = page.getByRole('button', { name: /Bắt đầu nói|Nói lại/ });
        await expect(nut).toBeVisible();
        expect(await nut.evaluate((el) => getComputedStyle(el).columnGap)).toBe('8px');
        await nut.click();
        await expect(page.getByText(/Đang ghi 2\//)).toBeVisible({ timeout: 6000 });
        await page.getByRole('button', { name: 'Dừng và nộp' }).click();
        await expect(page.getByRole('table', { name: 'Điểm từng phần' })).toBeVisible({ timeout: 20_000 });
        await kiemMan(page, 'noi-kq-l-320');
    });
});

// Đợt 6 (docs/viec-giao-dien-l-dot-6.md): trang công khai ở giao diện L (không theo cookie xem thử, nên đặt data-skin ở trình duyệt).
test.describe('trang công khai ở giao diện L', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test('trang công khai ở giao diện L: bảng giá, mục lục ngữ pháp, một trang từ; sáng và tối; đạt WCAG, không tràn ở 320px', async ({ page }, info) => {
        const goc = await (await page.request.get('/sitemap.xml')).text();
        const tep = [...goc.matchAll(/<loc>([^<]+sitemap-wort-vi-[^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)[0];
        expect(tep, 'sitemap có file từ tiếng Việt').toBeTruthy();
        const tu = [...(await (await page.request.get(tep!)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)[0];
        expect(tu, 'có một trang từ').toBeTruthy();

        const batSkin = () => page.evaluate(() => (document.documentElement.dataset.skin = 'l'));

        // Bảng màu L có tác dụng ở trang công khai (đợt 9: không cần data-skin, nền trang là màu giấy L)
        await page.goto('/vi/preise');
        expect(await page.locator('body').evaluate((h) => getComputedStyle(h).backgroundColor)).toBe('oklch(0.975 0.008 75)');

        const khung = info.project.use.viewport ?? { width: 1280, height: 800 };
        for (const [ten, duong] of [
            ['gia', '/vi/preise'],
            ['ngu-phap', '/vi/grammatik'],
            ['tu', tu!],
        ] as const) {
            for (const colorScheme of ['light', 'dark'] as const) {
                await page.emulateMedia({ colorScheme });
                for (const cho of [khung, { width: 320, height: 720 }]) {
                    await page.setViewportSize(cho);
                    await page.goto(duong);
                    await batSkin();
                    await expect(page.locator('h1').first()).toBeVisible();
                    await kiemMan(page, `ck-${ten}-${colorScheme}-${cho.width}`);
                }
            }
        }
        await chupDu(page, info, 'l-cong-khai-tu');
    });

    // Đợt 7 (docs/viec-giao-dien-l-dot-7.md): trang lỗi của web dùng khung trang tài khoản
    test('trang lỗi 404 ở giao diện L: sáng và tối, đạt WCAG, không tràn ở 320px', async ({ page }) => {
        for (const colorScheme of ['light', 'dark'] as const) {
            await page.emulateMedia({ colorScheme });
            await page.setViewportSize({ width: 320, height: 720 });
            const tra = await page.goto('/trang-khong-co-that');
            expect(tra?.status()).toBe(404);
            await page.evaluate(() => (document.documentElement.dataset.skin = 'l'));
            await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
            await expect(page.getByRole('link', { name: /Về trang chủ|Back to home/ })).toBeVisible();
            await kiemMan(page, `loi-404-${colorScheme}`);
        }
    });
});

// Đợt 12 (docs/viec-giao-dien-l-dot-12.md, mục 2.4): màn Hoàn thành buổi học có ảnh ăn mừng. Phiên rút còn 2 thẻ, lượt chấm không tới
// máy chủ (trả lời giả), nên không đổi tiến độ của người học thử dùng chung.
async function phienHaiThe(page: Page) {
    await page.route('**/api/v1/hoc/phien*', async (r) => {
        const res = await r.fetch();
        const body = (await res.json()) as { data: { cards: unknown[] } };
        body.data.cards = body.data.cards.slice(0, 2);
        await r.fulfill({ response: res, json: body });
    });
    await page.route('**/api/v1/hoc/luot-cham', async (r) => {
        const { reviews } = r.request().postDataJSON() as { reviews: unknown[] };
        await r.fulfill({
            json: { data: { received: reviews.length, duplicates: 0, skipped: [], coins: 0, too_fast: 0, cards: [], today: { reviewed: 2, goal: 20, coins: 0, streak: 3 } } },
        });
    });
}

async function hocHaiThe(page: Page) {
    await page.goto('/app/hoc');
    await expect(page.getByText('1/2', { exact: true })).toBeVisible();
    for (let i = 1; i <= 2; i++) {
        await page.keyboard.press('Space');
        await expect(page.getByRole('group', { name: 'Tự chấm' })).toBeVisible();
        await page.keyboard.press('3');
    }
    await expect(page.getByRole('heading', { level: 1, name: /Hoàn thành buổi học|Hoàn thành chủ đề/ })).toBeVisible();
}

for (const theme of ['light', 'dark'] as const) {
    const duoi = theme === 'light' ? 'sang' : 'toi';

    test(`Hoàn thành buổi học L (${duoi}): ảnh ăn mừng, ba ô số, không thanh tiến độ; đạt WCAG, không tràn ở 320px`, async ({ page }, info) => {
        await page.addInitScript((t) => {
            window.localStorage.setItem('lernbuch.caidat.v1', JSON.stringify({ theme: t }));
            window.localStorage.setItem('lernbuch.caidat.cho', JSON.stringify({ theme: t }));
        }, theme);
        // Giảm chuyển động theo máy (không đổi cài đặt của tài khoản dùng chung): ảnh chụp ổn định, không giấy màu
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await phienHaiThe(page);
        await hocHaiThe(page);
        await expect(page.locator('[data-mung]')).toBeVisible();
        await expect(page.locator('[data-giay]')).toHaveCount(0);
        await expect(page.getByRole('progressbar')).toHaveCount(0);
        await expect(page.getByText('2 thẻ đã học', { exact: true })).toHaveCount(1);
        await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
        await choAnhDau(page);
        await kiemMan(page, `xong-phien-${duoi}`);
        await chupDu(page, info, `l-xong-phien-${duoi}`);
        await page.setViewportSize({ width: 320, height: 720 });
        await kiemMan(page, `xong-phien-320-${duoi}`);
        await page.getByRole('button', { name: 'Đóng' }).click();
        await expect(page).not.toHaveURL(/\/app\/hoc/);
    });
}

test('Hoàn thành buổi học L: giấy màu rơi khi không giảm chuyển động rồi tự biến mất', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    // Test khác có thể bật Giảm chuyển động ở tài khoản dùng chung: ở đây đọc như đang tắt
    await page.route('**/api/v1/toi', async (r) => {
        if (r.request().method() !== 'GET') return r.continue();
        const res = await r.fetch();
        const body = (await res.json()) as { data: { settings: Record<string, unknown> } };
        body.data.settings.reduced_motion = false;
        await r.fulfill({ response: res, json: body });
    });
    await phienHaiThe(page);
    await hocHaiThe(page);
    await expect(page.locator('html')).not.toHaveAttribute('data-motion', 'reduce');
    await expect(page.locator('[data-giay] i').first()).toBeAttached();
    expect(await page.locator('[data-giay] i').count()).toBeGreaterThanOrEqual(30);
    await expect(page.locator('[data-giay]')).toHaveCount(0, { timeout: 6000 });
});

// Đợt 27i: Ngữ pháp và Nghe mỗi lúc một chương như trang Chủ đề, dưới Ngữ pháp có ba ô tra lại; Bảng động từ không phải kéo ngang.
test('Ngữ pháp, Nghe, Bảng động từ, Chủ đề ở 320px: đạt WCAG, không tràn ngang', async ({ page }, info) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto('/app/ngu-phap');
    await expect(page.locator('[data-o-nhanh] a')).toHaveCount(3);
    await expect(page.locator('[data-bai] a').first()).toBeVisible();
    await kiemMan(page, 'ngu-phap-320');
    await chupDu(page, info, 'l-ngu-phap-320');
    await page.goto('/app/nghe');
    await expect(page.locator('[data-bai] a').first()).toBeVisible();
    await kiemMan(page, 'nghe-320');
    await page.goto('/app/dong-tu');
    const anrufen = page.getByRole('row').filter({ has: page.getByRole('rowheader', { name: /anrufen/ }) });
    await expect(anrufen.getByRole('cell', { name: 'hat angerufen' })).toBeInViewport();
    await expect(anrufen.locator('[data-tien-to]').first()).toHaveText('an');
    await anrufen.getByRole('button').click();
    await expect(page.locator('[data-them-dong-tu]')).toBeVisible();
    await kiemMan(page, 'dong-tu-320');
    await chupDu(page, info, 'l-dong-tu-320');
    await page.goto('/app/chu-de');
    await expect(page.locator('main h1')).toBeAttached();
    await kiemMan(page, 'chu-de-320-dot-12');
});

// Đợt 15 (docs/viec-giao-dien-l-dot-15.md, mục 3.7 và 6): trang giới thiệu có menu nổi khi cuộn, hiện dần, số đếm lên, thẻ lật
test.describe('trang chủ L, đợt 15', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test('menu nằm trên ảnh rồi nổi lên khi cuộn; phần tử hiện dần khi cuộn tới', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.goto('/');
        const html = page.locator('html');
        await expect(html).toHaveClass(/\bjs\b/);
        await expect(html).not.toHaveAttribute('data-cuon', '');
        expect(await page.locator('.lb-tc-thanh').evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
        expect(await page.locator('.lb-tc-thanh').evaluate((e) => e.getBoundingClientRect().height)).toBeLessThanOrEqual(58);

        await page.mouse.wheel(0, 300);
        await expect(html).toHaveAttribute('data-cuon', '');
        await expect.poll(() => page.locator('.lb-tc-thanh').evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');

        // Khối từ: chưa tới thì mờ, cuộn tới thì hiện
        const chu = page.locator('.lb-tc-tu-chu');
        await chu.scrollIntoViewIfNeeded();
        await expect.poll(() => chu.evaluate((e) => Number(getComputedStyle(e).opacity)), { timeout: 5000 }).toBe(1);

        await page.evaluate(() => window.scrollTo(0, 0));
        await expect(html).not.toHaveAttribute('data-cuon', '');

        // Cuộn hết trang: không còn phần tử nào mờ
        for (let y = 0; y < 12; y++) {
            await page.mouse.wheel(0, 700);
            await page.waitForTimeout(120);
        }
        // Hiện dần mất tới 0,9 giây cộng độ trễ theo lượt: chờ có điều kiện, không chờ cố định
        await expect
            .poll(() => page.evaluate(() => [...document.querySelectorAll('[data-hien]')].filter((e) => getComputedStyle(e).opacity !== '1').length), { timeout: 6000 })
            .toBe(0);
    });

    test('giảm chuyển động: nội dung hiện sẵn, chữ không chạy, ảnh không trôi; thẻ lật bằng bàn phím', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.goto('/');
        const dap = page.locator('[data-dap]');
        const dau = await dap.textContent();
        await page.waitForTimeout(3500);
        await expect(dap).toHaveText(dau ?? '');
        expect(await page.locator('.lb-tc-tu-chu').evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
        await page.mouse.wheel(0, 300);
        await page.waitForTimeout(300);
        expect(await page.locator('.lb-tc-dau > img').evaluate((e) => getComputedStyle(e).translate)).toBe('none');

        const the = page.locator('.lb-tc-the').first();
        const o = the.locator('input');
        await o.focus();
        await page.keyboard.press('Space');
        await expect(o).toBeChecked();
        await kiemMan(page, 'trang-chu-dot-15');
    });

    test('không giảm chuyển động: câu trả lời tiếng Đức đổi sau vài giây', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.goto('/');
        const dap = page.locator('[data-dap]');
        const dau = await dap.textContent();
        await expect.poll(() => dap.textContent(), { timeout: 6000 }).not.toBe(dau);
    });

    // Làm lại 27/12/2026 (docs/viec-trang-cong-khai.md). Database thử chỉ có chương A1 nên máy chủ in một bậc: nhân bậc đó và phần chữ
    // của nó thành đủ sáu chặng ngay trong HTML trả về, để kiểm script và CSS như trên web thật.
    test('lộ trình: bậc thang sáu chặng chọn bằng chuột, bấm, phím mũi tên; mỗi lúc một chặng hiện chữ; không còn mã chương', async ({ page, isMobile }) => {
        await page.route(
            (u) => u.pathname === '/',
            async (r) => {
                const res = await r.fetch();
                const html = await res.text();
                const nhan = (mau: RegExp, doi: (x: string, n: number) => string) => (h: string) => h.replace(mau, (x) => [1, 2, 3, 4, 5, 6].map((n) => doi(x, n)).join(''));
                const bac = nhan(/<label class="lb-bac-mot"[\s\S]*?<\/label>/, (x, n) => {
                    const y = x.replace('--i: 0', `--i: ${n - 1}`).replace('value="1"', `value="${n}"`).replace('chang-1', `chang-${n}`).replace('A1', ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'][n - 1]);
                    return n === 1 ? y : y.replace(/ checked/, '').replace(/<small>.*?<\/small>/, '');
                });
                const chu = nhan(/<div class="lb-tc-o"[\s\S]*?<\/div>\s*<\/div>/, (x, n) => x.replace('data-o="1"', `data-o="${n}"`).replace('chang-1', `chang-${n}`).replace('<h3>', `<h3>${n}. `));
                await r.fulfill({ response: res, body: chu(bac(html)) });
            },
        );
        await page.goto('/');
        const nhom = page.getByRole('group', { name: 'Các chặng' });
        await expect(nhom.getByRole('radio')).toHaveCount(6);
        await expect(page.locator('.lb-tc-leo')).not.toContainText(/K\d{2}/);
        const hien = () => page.locator('.lb-tc-o').evaluateAll((ds) => ds.filter((d) => getComputedStyle(d).visibility === 'visible').map((d) => (d as HTMLElement).dataset.o));
        const bac = (n: number) => page.locator('.lb-bac-mot').nth(n - 1);
        await nhom.scrollIntoViewIfNeeded();
        expect(await hien()).toEqual(['1']);

        // Bấm hay chạm vào bậc
        await bac(4).click();
        await expect(nhom.getByRole('radio').nth(3)).toBeChecked();
        await expect.poll(hien).toEqual(['4']);
        // Phím mũi tên đi từng bậc, chữ của bậc là phần mô tả của ô chọn
        await nhom.getByRole('radio').nth(3).focus();
        await page.keyboard.press('ArrowRight');
        await expect(nhom.getByRole('radio').nth(4)).toBeChecked();
        await expect(nhom.getByRole('radio').nth(4)).toHaveAccessibleDescription(/^5\. /);
        await expect.poll(hien).toEqual(['5']);
        // Người dùng 30/12: một dãy núi đi lên qua sáu bậc. Mọi bậc nhìn vào cùng một ảnh đặt cùng một chỗ nên sườn núi nối liền,
        // bậc sau cao hơn bậc trước đúng một nấc, bậc nào cũng rộng như nhau và ảnh phủ kín bậc
        const nui = await page.locator('.lb-tc-bac .lb-bac-anh').evaluateAll((os) =>
            os.map((o) => {
                const a = o.getBoundingClientRect();
                const h = o.querySelector('img')!.getBoundingClientRect();
                return { rong: a.width, cao: a.height, x: h.left, y: h.top, kin: h.left <= a.left + 1 && h.right >= a.right - 1 && h.top <= a.top && h.bottom >= a.bottom - 1 };
            }),
        );
        for (const n of nui) {
            expect(Math.abs(n.x - nui[0].x)).toBeLessThan(1);
            expect(Math.abs(n.y - nui[0].y)).toBeLessThan(1);
            expect(Math.abs(n.rong - nui[0].rong)).toBeLessThan(1);
            expect(n.kin).toBe(true);
        }
        const nac = nui.slice(1).map((n, i) => n.cao - nui[i].cao);
        expect(Math.min(...nac)).toBeGreaterThan(10);
        expect(Math.max(...nac) - Math.min(...nac)).toBeLessThan(1);
        // Rê chuột: đi qua bậc nào thì chọn bậc đó
        if (!isMobile) {
            for (const n of [6, 3, 1, 2]) {
                await bac(n).hover({ position: { x: 8, y: 60 } });
                await expect.poll(hien).toEqual([String(n)]);
                await page.waitForTimeout(900);
                expect(await hien()).toEqual([String(n)]);
            }
        }
        // Chữ không đè lên ảnh của bậc ở mọi chặng
        for (const n of [1, 2, 3, 4, 5, 6]) {
            // Phím cách: bậc C2 cao gần chạm thanh menu nổi, bấm chuột vào ô chọn ẩn thì trúng thanh menu
            await nhom.getByRole('radio').nth(n - 1).press('Space');
            await expect.poll(hien).toEqual([String(n)]);
            const cach = await page.evaluate((cap) => {
                const o = document.querySelector(`.lb-tc-o[data-o="${cap}"]`)!;
                const chu = [...o.children].map((c) => {
                    const v = document.createRange();
                    v.selectNodeContents(c);
                    return v.getBoundingClientRect();
                });
                const bacs = [...document.querySelectorAll('.lb-tc-bac .lb-bac-mot')].map((b) => b.getBoundingClientRect());
                return chu.some((c) => bacs.some((b) => c.left < b.right && b.left < c.right && c.top < b.bottom && b.top < c.bottom));
            }, n);
            expect(cach, `chữ của chặng ${n} đè lên bậc thang`).toBe(false);
        }
        // Người dùng 28/12: máy tính thì cả khối vừa một màn hình, chân các bậc cách đáy khối và cùng một mép; rê chuột không phóng ảnh
        if (!isMobile) {
            const khoi = await page.evaluate(() => {
                const k = document.querySelector('.lb-tc-leo')!.getBoundingClientRect();
                const day = [...document.querySelectorAll('.lb-tc-bac .lb-bac-anh')].map((a) => Math.round(k.bottom - a.getBoundingClientRect().bottom));
                return { cao: k.height, man: innerHeight, day: [...new Set(day)] };
            });
            expect(khoi.cao).toBeLessThanOrEqual(khoi.man);
            expect(khoi.day).toHaveLength(1);
            expect(khoi.day[0]).toBeGreaterThanOrEqual(24);
            await bac(6).hover({ position: { x: 8, y: 60 } });
            expect(await bac(6).locator('img').evaluate((e) => getComputedStyle(e).scale)).toBe('none');
        }
        await kiemMan(page, 'lo-trinh-6-chang');
        await page.setViewportSize({ width: 320, height: 640 });
        await kiemMan(page, 'lo-trinh-6-chang-320');
    });

    test('kỹ năng: một câu, mỗi kỹ năng một việc làm thử; khối không nhảy cao thấp; đạt WCAG ở mọi trạng thái', async ({ page }) => {
        await page.goto('/');
        const san = page.locator('[data-ky-nang]');
        const ky = san.getByRole('group', { name: 'Chọn một kỹ năng' }).getByRole('radio');
        await expect(ky).toHaveCount(6);
        await expect(page.getByRole('heading', { level: 2, name: 'Một câu, sáu cách học' })).toBeAttached();
        await san.scrollIntoViewIfNeeded();
        const cao = new Set<number>();
        const viec = (ma: string) => san.locator(`.lb-tc-viec[data-ky="${ma}"]`);
        const cau = () => san.locator('.lb-tc-t').evaluateAll((ds) => ds.filter((d) => (d as HTMLElement).offsetWidth > 0).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top || a.getBoundingClientRect().left - b.getBoundingClientRect().left).map((d) => [...d.querySelectorAll('b')].filter((x) => x.offsetWidth > 0).map((x) => x.textContent).join('')));
        const xem = async (ma: string) => {
            await expect(viec(ma)).toBeVisible();
            for (const khac of ['nghe', 'doc', 'ngu-phap', 'bai-tap', 'viet', 'noi'].filter((x) => x !== ma)) await expect(viec(khac)).toBeHidden();
            cao.add(Math.round((await san.boundingBox())!.height));
            await kiemMan(page, `ky-nang-${ma}`);
        };

        await xem('nghe');
        await ky.first().focus();
        await page.keyboard.press('ArrowRight');
        await xem('doc');
        await expect(san.locator('.lb-tc-t small').first()).toBeVisible();

        await page.keyboard.press('ArrowRight');
        await xem('ngu-phap');
        // Câu đổi theo ngày (App\Support\CauKyNang): động từ là từ thứ hai của câu hôm nay
        const dongTu = (await cau())[1];
        expect((await cau())[0]).toBe('Ich');
        await viec('ngu-phap').getByRole('checkbox').check({ force: true });
        expect((await cau()).slice(0, 3)).toEqual(['Heute', dongTu, 'ich']);
        await xem('ngu-phap');

        await ky.nth(3).check({ force: true });
        await xem('bai-tap');
        await viec('bai-tap').getByRole('radio', { name: 'eine', exact: true }).check({ force: true });
        await expect(viec('bai-tap').getByRole('status')).toContainText('Chưa đúng');
        await xem('bai-tap');
        await viec('bai-tap').getByRole('radio', { name: 'einen', exact: true }).check({ force: true });
        await expect(viec('bai-tap').getByRole('status')).toContainText('Đúng rồi');
        await xem('bai-tap');

        await ky.nth(4).check({ force: true });
        await xem('viet');
        await viec('viet').getByRole('checkbox').check({ force: true });
        await expect(viec('viet').getByText(/^\S+ là die, nên „ein“ thành „eine“\.$/)).toBeVisible();
        await xem('viet');

        await ky.nth(5).check({ force: true });
        await xem('noi');
        await expect(san.locator('.t-z i')).toBeVisible();
        expect(Math.max(...cao) - Math.min(...cao), `các chiều cao: ${[...cao].join(', ')}`).toBeLessThanOrEqual(2);
    });

    test('nút nghe: từng từ hiện theo giọng đọc, đọc xong thì cả câu hiện; file có thật', async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.goto('/');
        const nut = page.locator('[data-ky-nang] [data-theo-chu]');
        await nut.scrollIntoViewIfNeeded();
        const file = (await nut.getAttribute('data-nghe'))!;
        const r = await page.request.get(file);
        expect(r.status()).toBe(200);
        expect(r.headers()['content-type']).toContain('audio');
        const tu = page.locator('.lb-tc-t[data-luc]');
        await expect(page.locator('.lb-tc-t[data-hien-chu]')).toHaveCount(0);
        await nut.click();
        await expect(page.locator('.lb-tc-t[data-hien-chu]')).toHaveCount(await tu.count(), { timeout: 15_000 });
        await expect(nut).not.toHaveAttribute('data-dang', '');
    });

    for (const [rong, cao] of [
        [1440, 900],
        [390, 844],
        [320, 640],
    ] as const) {
        test(`ảnh chụp và WCAG ở ${rong}px (giảm chuyển động)`, async ({ page }, info) => {
            await page.emulateMedia({ reducedMotion: 'reduce' });
            await page.setViewportSize({ width: rong, height: cao });
            await page.goto('/');
            await expect(page.locator('.lb-tc-the').first()).toBeVisible();
            await kiemMan(page, `trang-chu-${rong}`);
            await chupDu(page, info, `l-trang-chu-dot-15-${rong}`);
        });
    }
});
