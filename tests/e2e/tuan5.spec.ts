import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { chupDu, dangNhap, emailHoc } from './phien';

// G3 tuần 5, mục tự kiểm 10 trên trình duyệt thật, hai cỡ màn hình: tương phản cao và giảm chuyển động (kèm luật tương
// phản tăng cường của axe), lịch học, tạm ngưng thẻ trong phiên rồi học lại ở Sổ tay, làm sai một câu rồi thấy ở sổ tay
// câu sai và bấm Đã hiểu. Tài khoản 20 của mỗi cỡ màn hình (NguoiHocThuSeeder xoá cài đặt và tiến độ của nó mỗi lần chạy).

test.use({ storageState: { cookies: [], origins: [] } });
test.describe.configure({ mode: 'serial', timeout: 180_000 });

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function kiem(page: Page, info: TestInfo, ten: string) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    for (const theme of ['light', 'dark'] as const) {
        await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
        const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`), `${ten} (${theme})`).toEqual([]);
        // Tương phản cao: chữ từ 7:1 (luật AAA của axe)
        const cao = await new AxeBuilder({ page }).withRules(['color-contrast-enhanced']).analyze();
        expect(cao.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`), `${ten} (${theme}, 7:1)`).toEqual([]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `tràn ngang ở ${ten} (${theme})`).toBeLessThanOrEqual(0);
    }
    await page.evaluate(() => (document.documentElement.dataset.theme = 'light'));
    await chupDu(page, info, `tuan5-${ten}`);
}

test('trợ năng, lịch học, tạm ngưng, sổ tay câu sai', async ({ page }, info) => {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(e.message));
    await dangNhap(page, emailHoc(info.project.name, 20));
    const html = page.locator('html');

    // (a) Tương phản cao, giảm chuyển động: thuộc tính trên html, tải lại vẫn còn
    await page.goto('/app/cai-dat/hien-thi');
    await page.getByRole('switch', { name: 'Tương phản cao' }).check();
    await page.getByRole('switch', { name: 'Giảm chuyển động' }).check();
    await expect(html).toHaveAttribute('data-contrast', 'high');
    await expect(html).toHaveAttribute('data-motion', 'reduce');
    await expect(page.getByText('Đã lưu.')).toBeVisible();

    // (d) Lịch học: giới hạn 50, bỏ Chủ nhật
    await page.goto('/app/cai-dat/viec-hoc');
    const lich = page.getByRole('region', { name: 'Lịch học' });
    await lich.getByRole('checkbox').nth(6).uncheck();
    await lich.getByRole('group', { name: 'Số thẻ ôn tối đa mỗi ngày' }).getByText('50', { exact: true }).click();
    await expect(page.getByText('Đã lưu.')).toBeVisible();
    await page.waitForTimeout(800);
    await page.reload();
    await expect(html).toHaveAttribute('data-contrast', 'high');
    await expect(html).toHaveAttribute('data-motion', 'reduce');
    await expect(page.getByRole('region', { name: 'Lịch học' }).getByRole('checkbox').nth(6)).not.toBeChecked();
    await expect(page.getByRole('region', { name: 'Lịch học' }).getByRole('group', { name: 'Số thẻ ôn tối đa mỗi ngày' }).getByRole('radio', { name: '50' })).toBeChecked();
    await kiem(page, info, 'cai-dat');

    await page.goto('/app/hom-nay');
    await expect(page.getByRole('heading', { level: 1, name: /^Guten / })).toBeVisible();
    await kiem(page, info, 'hom-nay');

    // (b) Phiên học không còn nút Tạm ngưng (30/12): mũi tên bỏ qua thẻ rồi quay lại. Tạm ngưng ở trang thẻ: Sổ tay có thẻ đó; Học lại thì hết
    const traPhien = page.waitForResponse((r) => r.url().endsWith('/api/v1/hoc/phien'));
    await page.goto('/app/hoc');
    const maThe = ((await (await traPhien).json()) as { data: { cards: { id: number }[] } }).data.cards[0].id;
    const tieuDe = page.getByRole('heading', { level: 1 });
    await expect(tieuDe).not.toHaveText('');
    const dau = (await tieuDe.textContent())!.trim();
    await page.getByRole('button', { name: 'Lật thẻ' }).click();
    await kiem(page, info, 'the-da-lat');
    await expect(page.getByRole('button', { name: 'Tạm ngưng' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Thẻ sau' }).click();
    await expect(tieuDe).not.toHaveText(dau);
    await page.getByRole('button', { name: 'Thẻ trước' }).click();
    await expect(tieuDe).toHaveText(dau);
    await page.goto(`/app/tu/${maThe}`);
    await page.getByRole('button', { name: 'Thêm lựa chọn' }).click();
    await page.getByRole('button', { name: /^Tạm ngưng thẻ này/ }).click();
    await expect(page.getByText('Đang tạm ngưng')).toBeVisible();
    await page.goto('/app/so-tay?loc=tam-ngung');
    const ds = page.getByRole('region', { name: 'Thẻ trong sổ tay' });
    await expect(ds.getByRole('listitem')).toHaveCount(1);
    await expect(ds).toContainText(dau.replace(/^(der|die|das) /, ''));
    await ds.getByRole('button', { name: 'Học lại' }).click();
    await expect(page.getByText(/trở lại lịch ôn/)).toBeVisible();
    await expect(page.getByText('Chưa có thẻ nào tạm ngưng.')).toBeVisible();

    // (c) Làm sai một câu bài tập: sổ tay câu sai có câu đó; Hôm nay có dòng câu sai; Đã hiểu thì hết
    // Phiên có ít nhất 3 câu (BaiTap::N_TOI_THIEU): câu 1 sai, câu 2 và 3 đúng; câu 1 quay lại thì trả lời đúng
    await page.goto('/app/bai-tap/lam?bo=dx-g1-1A&n=3&thu-tu=1');
    const o = page.getByRole('textbox', { name: 'Câu trả lời' });
    const bao = page.locator('main [role="status"]');
    await expect(page.getByText('Điền vào chỗ trống', { exact: true })).toBeVisible();
    await o.fill('die');
    await o.press('Enter');
    await expect(bao).toContainText('Chưa đúng');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Tìm và sửa lỗi', { exact: true })).toBeVisible();
    await o.fill('Die Frau heißt Anna.');
    await o.press('Enter');
    await expect(bao).toContainText('Đúng');
    await page.keyboard.press('Enter');
    const cacTu = page.getByRole('group', { name: 'Các từ' });
    for (const tu of ['Das Kind', 'spielt', 'im Garten']) await cacTu.getByRole('button', { name: `Thêm “${tu}” vào câu` }).click();
    await page.getByRole('button', { name: /^Kiểm tra/ }).click();
    await expect(bao).toContainText('Đúng');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Ôn lại')).toBeVisible();
    await o.fill('der');
    await o.press('Enter');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bạn làm đúng ngay lần đầu 2/3 câu.');

    // Giao diện L: dòng câu sai nằm ở màn Tiến độ
    await page.goto('/app/thanh-tich');
    await expect(page.getByRole('link', { name: '1 câu sai cần ôn' })).toBeVisible();
    await page.getByRole('link', { name: '1 câu sai cần ôn' }).click();
    const sai = page.getByRole('region', { name: 'Câu sai trong sổ tay' });
    await expect(sai).toContainText('Hier ist ____ Lehrer.');
    await expect(sai).toContainText('die');
    await expect(sai).toContainText('der');
    await kiem(page, info, 'cau-sai');
    await sai.getByRole('button', { name: 'Đã hiểu' }).click();
    await expect(page.getByText('Đã bỏ câu này khỏi sổ tay.')).toBeVisible();
    await expect(sai).not.toContainText('Hier ist ____ Lehrer.');
    await page.goto('/app/hom-nay');
    await expect(page.getByRole('heading', { level: 1, name: /^Guten / })).toBeVisible();
    await expect(page.getByRole('link', { name: /câu sai cần ôn/ })).toHaveCount(0);

    expect(loi).toEqual([]);
});
