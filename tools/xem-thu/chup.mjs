import { chromium, devices } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const CO = {
    'dien-thoai': devices['Pixel 7'],
    'may-tinh-bang': { viewport: { width: 820, height: 1180 }, hasTouch: true },
    'may-tinh': { viewport: { width: 1280, height: 800 } },
};

// Mỗi cảnh: tên ảnh, cỡ máy, đường dẫn trong app (d), các bước làm trước khi chụp.
const mo = (p) => p.getByRole('button', { name: /Mở câu hỏi/ }).tap();
const CANH = [
    { ten: '1-doc', co: 'dien-thoai', d: '/doc/7' },
    { ten: '2-mo', co: 'dien-thoai', d: '/doc/7', buoc: async (p) => { await mo(p); await p.getByText('Đúng', { exact: true }).tap(); } },
    { ten: '3-dan-chung', co: 'dien-thoai', d: '/doc/7', buoc: async (p) => { await mo(p); await p.getByText('Đúng', { exact: true }).tap(); await p.getByRole('button', { name: 'Kiểm tra' }).tap(); await p.getByRole('button', { name: 'Câu tiếp' }).tap(); await p.getByText('ein Buch').tap(); await p.getByRole('button', { name: 'Kiểm tra' }).tap(); await p.getByRole('button', { name: 'Xem trong bài' }).tap(); await p.waitForTimeout(1200); } },
    { ten: '4-gap', co: 'dien-thoai', d: '/doc/7', toi: true, buoc: async (p) => { await mo(p); for (const x of ['Sai', 'einen Ball']) { await p.getByText(x, { exact: true }).tap(); await p.getByRole('button', { name: 'Kiểm tra' }).tap(); await p.getByRole('button', { name: 'Câu tiếp' }).tap(); } await p.getByRole('textbox').tap(); await p.getByRole('textbox').fill('Fahr'); } },
    { ten: '5-bang', co: 'may-tinh-bang', d: '/doc/7', buoc: async (p) => { await p.getByText('Đúng', { exact: true }).click(); await p.getByRole('button', { name: 'Kiểm tra' }).click(); } },
    { ten: '6-may-tinh', co: 'may-tinh', d: '/doc/7', buoc: async (p) => { for (const x of ['Sai', 'einen Ball']) { await p.getByText(x, { exact: true }).click(); await p.getByRole('button', { name: 'Kiểm tra' }).click(); await p.getByRole('button', { name: 'Câu tiếp' }).click(); } await p.getByRole('textbox').fill('Rad'); await p.keyboard.press('Enter'); await p.getByRole('button', { name: 'Câu tiếp' }).click(); await p.getByRole('combobox').first().selectOption('hat einen Ball'); await p.getByRole('combobox').last().selectOption('wohnt in der Stadt'); await p.getByRole('button', { name: 'Kiểm tra' }).click(); await p.getByRole('button', { name: 'Xem kết quả' }).click(); } },
];

const RA = '/tmp/xem-thu';
mkdirSync(RA, { recursive: true });
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
for (const c of CANH) {
    const p = await (await b.newContext(CO[c.co])).newPage();
    p.on('pageerror', (e) => console.log(`LỖI ${c.ten}: ${e.message}`));
    await p.goto(`http://127.0.0.1:5199/tools/xem-thu/index.html?d=${encodeURIComponent(c.d)}${c.toi ? '&toi=1' : ''}`);
    await p.locator('#root > *').first().waitFor({ timeout: 60000 });
    await p.waitForTimeout(1200);
    await c.buoc?.(p);
    await p.waitForTimeout(700);
    await p.screenshot({ path: `${RA}/${c.ten}.png`, fullPage: !!c.caTrang });
}
await b.close();
// Ghép các ảnh cao 840px thành một tấm để xem một lần
execFileSync('python3', ['-c', `
from PIL import Image
import glob
im=[Image.open(f).convert('RGB') for f in sorted(glob.glob('${RA}/[0-9]*.png'))]
im=[x.resize((max(1,int(x.width*840/x.height)),840)) for x in im]
c=Image.new('RGB',(sum(x.width+10 for x in im),840),'red');p=0
for x in im:
    c.paste(x,(p,0));p+=x.width+10
c.save('${RA}/tat.png')`]);
console.log(`${CANH.length} ảnh ở ${RA}, ghép: ${RA}/tat.png`);
