// Chụp các bản mẫu đợt 27 ở cỡ điện thoại (390) và máy tính (1280) vào /tmp/dot-27.
//   node design/mau/dot-27/chup.mjs [tên…]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const goc = dirname(fileURLToPath(import.meta.url));
const ra = '/tmp/dot-27';
mkdirSync(ra, { recursive: true });

// [tên ảnh, file, tham số, chỉ cỡ nào]
const CANH = [
    ['hom-nay', 'hom-nay.html', '', ''],
    ['hom-nay-chuoi', 'hom-nay.html', '?mo=chuoi', 'dt'],
    ['lo-trinh', 'lo-trinh.html', '', ''],
    ['chuong', 'chuong.html', '', ''],
    ['ngu-phap', 'ngu-phap.html', '', ''],
    ['nghe', 'nghe.html', '', ''],
    ['the-tu', 'the-tu.html', '', ''],
    ['the-tu-ghi', 'the-tu.html', '?mo=ghi&anh=1', 'dt'],
    ['chu-de', 'chu-de.html', '', ''],
    ['chu-de-cap', 'chu-de.html', '?mo=phieu-cap', 'man'],
    ['chu-de-chuong', 'chu-de.html', '?mo=phieu-chuong', 'man'],
    ['lo-trinh-cap', 'lo-trinh.html', '?mo=phieu-cap-lt', 'man'],
    ['chu-de-bai', 'chu-de-bai.html', '', ''],
    ['cai-dat', 'cai-dat.html', '', ''],
    ['cai-dat-muc', 'cai-dat.html', '?xem=muc', 'dt'],
];
const CO = { dt: { width: 390, height: 844, deviceScaleFactor: 2 }, mt: { width: 1280, height: 800, deviceScaleFactor: 1 } };

const chon = process.argv.slice(2);
const trinh = await chromium.launch({ executablePath: process.env.CHROME ?? '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
let loi = 0;
for (const [ten, file, q, chi] of CANH) {
    if (chon.length && !chon.some((c) => ten.startsWith(c))) continue;
    for (const [co, v] of Object.entries(CO)) {
        // 'man': chỉ điện thoại và chụp đúng một màn hình (phiếu đang mở là phần tử cố định)
        if (chi && chi !== co && !(chi === 'man' && co === 'dt')) continue;
        const trang = await trinh.newPage({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: v.deviceScaleFactor });
        trang.on('console', (m) => m.type() !== 'log' && console.log(`  [${ten} ${co}] ${m.type()}: ${m.text()}`));
        trang.on('pageerror', (e) => console.log(`  [${ten} ${co}] lỗi: ${e.message}`));
        await trang.goto(`file://${join(goc, file)}${q}`);
        await trang.evaluate(() => document.fonts.ready);
        // Ảnh chụp cả trang: thanh dưới của điện thoại nằm cuối trang thay vì đè giữa ảnh
        if (chi !== 'man') await trang.addStyleTag({ content: '.duoi{position:relative!important;margin-top:24px} main{padding-bottom:0!important}' });
        await trang.waitForTimeout(chi === 'man' ? 700 : 150);
        // Tràn ngang và chữ bị cắt là lỗi của bản mẫu
        const tran = await trang.evaluate(() => {
            const w = document.documentElement.clientWidth;
            const ds = [];
            if (document.documentElement.scrollWidth > w) ds.push(`trang rộng ${document.documentElement.scrollWidth} > ${w}`);
            for (const e of document.querySelectorAll('main *')) {
                const r = e.getBoundingClientRect();
                const cuon = e.closest('.gp-bang, .gp-cau, .tab, .cd-cap, .gp-muc-luc, .hn-anh-khung, .cd2-cuon, .phieu');
                if (!cuon && r.width > 0 && (r.right > w + 1 || r.left < -1)) ds.push(`${e.tagName}.${e.className} tràn (${Math.round(r.left)}..${Math.round(r.right)})`);
            }
            return ds.slice(0, 6);
        });
        if (tran.length) {
            loi++;
            console.log(`✘ ${ten} ${co}:`, tran.join(' | '));
        }
        const cao = await trang.evaluate(() => document.documentElement.scrollHeight);
        await trang.screenshot({ path: join(ra, `${ten}-${co}.png`), fullPage: chi !== 'man' });
        console.log(`${ten}-${co}.png cao ${cao}px`);
        await trang.close();
    }
}
await trinh.close();
process.exit(loi ? 1 : 0);
