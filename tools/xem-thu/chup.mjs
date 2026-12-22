import { chromium, devices } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const CO = {
    'dien-thoai': devices['Pixel 7'],
    'may-tinh-bang': { viewport: { width: 820, height: 1180 }, hasTouch: true },
    'may-tinh': { viewport: { width: 1280, height: 800 } },
};

// Mỗi cảnh: tên ảnh, cỡ máy, đường dẫn trong app (d), các bước làm trước khi chụp.
const CANH = [
    { ten: '1-loi', co: 'dien-thoai', d: '/nghe/5/loi-thoai' },
    { ten: '2-dang', co: 'dien-thoai', d: '/nghe/5/loi-thoai', buoc: async (p) => { await p.getByRole('button', { name: 'Nghe từ câu 2' }).tap(); await p.waitForTimeout(1300); } },
    { ten: '3-hieu', co: 'dien-thoai', d: '/nghe/5/cau-hoi', buoc: async (p) => { await p.getByRole('button', { name: 'Phát' }).tap(); } },
    { ten: '4-chep', co: 'dien-thoai', d: '/nghe/5', buoc: async (p) => { await p.getByRole('button', { name: /^Nghe/ }).first().tap(); await p.waitForTimeout(600); } },
    { ten: '5-bang', co: 'may-tinh-bang', d: '/nghe/5/cau-hoi' },
    { ten: '6-may-tinh', co: 'may-tinh', d: '/nghe/5/loi-thoai', buoc: async (p) => { await p.getByRole('button', { name: 'Nghe từ câu 3' }).click(); await p.waitForTimeout(900); } },
];

const RA = '/tmp/xem-thu';
mkdirSync(RA, { recursive: true });
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
for (const c of CANH) {
    const p = await (await b.newContext(CO[c.co])).newPage();
    // Chromium ở đây không có giọng Đức: giả một giọng, mỗi câu đọc 4 giây
    await p.addInitScript(() => {
        let hen;
        const synth = { getVoices: () => [{ lang: 'de-DE', name: 'Anna', localService: true }], addEventListener() {}, cancel() { clearTimeout(hen); }, speak(u) { hen = setTimeout(() => u.onend?.(), 4000); } };
        Object.defineProperty(window, 'speechSynthesis', { value: synth });
        window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
    });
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
