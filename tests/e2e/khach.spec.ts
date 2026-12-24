import { expect, test } from '@playwright/test';
import { chupDu } from './phien';

// Vai khách xem thử, trên máy chủ thứ hai của playwright.config.ts (đăng nhập tắt như web thật; dự án "khach", cỡ điện thoại).
// 24/12/2026: khách dùng đủ tính năng (config app.khach_day_du mặc định bật). Hai lần người dùng báo "vào đề không làm được gì"
// đều là lỗi chỉ có ở vai khách: kịch bản này đi đúng đường đó.

test.describe.configure({ mode: 'serial', timeout: 120_000 });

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

test('khách vào đề thi thử A1: có nút Bắt đầu, vào phần đầu có đồng hồ, nộp biểu mẫu được ghi vào đề', async ({ page }, info) => {
    const loi: string[] = [];
    page.on('pageerror', (e) => loi.push(String(e)));

    await page.goto('/app/de-luyen');
    await page.getByRole('region', { name: 'Goethe-Format A1' }).getByRole('link', { name: /Übungstest 1/ }).click();
    // Chờ bìa đề tải xong rồi mới chụp (lần đầu ảnh chỉ có chữ "Đang tải…")
    const batDau = page.getByRole('button', { name: 'Bắt đầu làm' });
    await expect(batDau).toBeVisible();
    await chupDu(page, info, 'khach-de-bia');
    await batDau.click();

    await expect(page.getByText('Phần 1/11')).toBeVisible();
    await expect(page.getByRole('timer')).toHaveText(/^(80:00|79:\d\d)$/);
    await chupDu(page, info, 'khach-de-phan-1');
    await page.getByRole('link', { name: 'Quay lại đề' }).click();
    await expect(page.getByRole('link', { name: /^Làm tiếp: Hören, Teil 1/ })).toBeVisible();

    await page.getByRole('listitem').filter({ hasText: 'Schreiben, Teil 1' }).getByRole('link', { name: 'Làm phần này' }).click();
    const o = { Familienname: 'Rossi', 'Straße, Hausnummer': 'Gartenstraße 8', Wohnort: 'Freiburg', Beruf: 'Köchin', 'Kurs am Vormittag, am Nachmittag oder am Abend?': 'am Abend' };
    for (const [ten, chu] of Object.entries(o)) await page.getByRole('textbox', { name: ten }).fill(chu);
    await page.getByRole('button', { name: 'Nộp biểu mẫu' }).click();
    await expect(page.getByText('Đã ghi kết quả phần này vào đề.')).toBeVisible({ timeout: 15_000 });

    await page.getByRole('link', { name: 'Quay lại đề' }).click();
    await expect(page.getByText('1/11 phần đã nộp')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 'tràn ngang ở trang đề').toBeLessThanOrEqual(0);
    expect(loi).toEqual([]);
});

test('khách ở Cài đặt: lời dặn dữ liệu dùng chung, không có đăng xuất, không có nhắc học', async ({ page }, info) => {
    await page.goto('/app/cai-dat/tai-khoan');
    await expect(page.getByText(/Bạn đang xem thử với đủ tính năng, không cần đăng nhập/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Lưu tên' })).toHaveCount(0);
    await chupDu(page, info, 'khach-cai-dat-tai-khoan');

    await page.goto('/app/cai-dat');
    await expect(page.getByRole('navigation', { name: 'Các nhóm cài đặt' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đăng xuất' })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /^Nhắc học/ })).toHaveCount(0);
});
