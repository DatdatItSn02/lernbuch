// Chụp các cảnh của bản mẫu chế độ thi ở cỡ điện thoại (390) và máy tính (1280), bản sáng và tối, vào /tmp/thi.
//   node design/mau/thi/chup.mjs [tên cảnh…] [--toi] [--mt]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const goc = dirname(fileURLToPath(import.meta.url));
const ra = '/tmp/thi';
mkdirSync(ra, { recursive: true });
const CANH = ['bia', 'bia-do', 'bia-xong', 'vao0', 'vao1', 'nghe-cho', 'nghe-dang', 'nghe-xong', 'nghe2', 'doc', 'doc-thu', 'doc2', 'nhieu', 'phieu', 'nop', 'viet1', 'viet2', 'noi', 'noi-ghi', 'noi-xong', 'noi-im', 'dang-cham', 'cham', 'cham2', 'kq', 'kq-rot', 'xem'];
const thamSo = process.argv.slice(2);
const chon = thamSo.filter((t) => !t.startsWith('--'));
const toi = thamSo.includes('--toi');
const co = thamSo.includes('--mt') ? { ten: 'mt', width: 1280, height: 800, dpr: 1 } : { ten: 'dt', width: 390, height: 844, dpr: 2 };
const trinh = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
let loi = 0;
for (const ten of CANH) {
    if (chon.length && !chon.includes(ten)) continue;
    const trang = await trinh.newPage({ viewport: { width: co.width, height: co.height }, deviceScaleFactor: co.dpr, hasTouch: co.ten === 'dt' });
    trang.on('console', (m) => m.type() !== 'log' && console.log(`  [${ten}] ${m.type()}: ${m.text()}`));
    trang.on('pageerror', (e) => (loi++, console.log(`  [${ten}] lỗi: ${e.message}`)));
    // Hai cảnh tự chấm thuộc nhánh tài khoản chưa bật AI
    await trang.goto(`file://${join(goc, 'index.html')}?canh=${ten}&toi=${toi ? 1 : 0}${ten.startsWith('cham') ? '&ai=0' : ''}`);
    await trang.evaluate(() => document.fonts.ready);
    await trang.waitForTimeout(750);
    // Tràn ngang, chữ bị cắt và vùng bấm thấp hơn 44px là lỗi của bản mẫu
    const soat = await trang.evaluate(() => {
        const w = document.documentElement.clientWidth;
        const ds = [];
        if (document.documentElement.scrollWidth > w) ds.push(`trang rộng ${document.documentElement.scrollWidth} > ${w}`);
        for (const e of document.querySelectorAll('#app *, #phieu.mo *')) {
            const r = e.getBoundingClientRect();
            if (r.width > 0 && (r.right > w + 1 || r.left < -1)) ds.push(`${e.tagName}.${e.className} tràn (${Math.round(r.left)}..${Math.round(r.right)})`);
            if (e.matches('button, a') && r.width > 0 && (r.height < 43.5 || r.width < 43.5) && !e.matches('.bo-qua')) ds.push(`${e.tagName}.${e.className} nhỏ ${Math.round(r.width)}×${Math.round(r.height)}`);
        }
        const nhan = [...document.querySelectorAll('#app .nut.chinh, #phieu.mo .nut.chinh')].filter((e) => e.getBoundingClientRect().width > 0).length;
        const phieu = document.querySelector('#phieu.mo') ? [...document.querySelectorAll('#phieu.mo .nut.chinh')].length : null;
        if ((phieu === null && nhan > 1) || (phieu !== null && phieu > 1)) ds.push(`số nút màu mơ: ${nhan}`);
        return ds.slice(0, 8);
    });
    if (soat.length) console.log(`  [${ten}] ${soat.join(' | ')}`);
    loi += soat.length;
    await trang.screenshot({ path: `${ra}/${ten}-${co.ten}${toi ? '-toi' : ''}.png`, fullPage: false });
    await trang.close();
}
await trinh.close();
console.log(loi ? `${loi} chỗ cần xem` : 'không có lỗi');
