// Quét ảnh mỗi ngày bằng trình duyệt thật: mở trang Hôm nay của bản xem thử với từng ảnh của database/data/anh-ngay.json, ở từng bề
// ngang, rồi đọc DOM xem mọi từ của ảnh có nhãn hiện ra, nhãn phủ lên vật của nó, không chồng nhau, không sát mép khung. Test
// tests/js/anhNgayDuTu.test.ts kiểm cùng điều đó bằng bề rộng nhãn ước lượng; script này kiểm lại bằng nhãn thật (dùng khi đổi phông,
// đổi kiểu nhãn, đổi cách đặt ảnh). Một lượt chừng 2 giây, nên 99 ảnh ở sáu bề ngang mất chừng 20 phút.
//
//   node tools/xem-thu/quet-anh.mjs [rộng,rộng,…] [tiếng] [mã,mã,…]     mặc định: 768,980,1280,1536,1920,2560  en  (mọi ảnh)
//
// Cần: bản xem thử đang chạy (npx vite --config tools/xem-thu/vite.config.mjs) và ảnh sạch của workflow soat-anh ở thư mục ANH
// (mặc định /tmp/soat/anh; lấy bằng: git fetch -q origin ci-results && mkdir -p /tmp/soat &&
// git archive origin/ci-results anh-ngay-soat/anh | tar -x -C /tmp/soat --strip-components=1). Môi trường không ra mạng được nên ảnh
// không tải từ nguồn mà lấy ở thư mục đó.
import { chromium } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';

const [rong = '768,980,1280,1536,1920,2560', tieng = 'en', chiMa = ''] = process.argv.slice(2);
const ANH = process.env.ANH ?? '/tmp/soat/anh';
const ds = JSON.parse(readFileSync(new URL('../../database/data/anh-ngay.json', import.meta.url), 'utf8')).filter(
    (a) => a.status !== 'off' && (!chiMa || chiMa.split(',').includes(a.code)),
);
const thieuAnh = ds.filter((a) => !existsSync(`${ANH}/${a.code}.jpg`)).map((a) => a.code);
if (thieuAnh.length > 0) {
    console.log(`Thiếu ảnh sạch trong ${ANH}: ${thieuAnh.join(', ')}`);
    process.exit(1);
}

const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome' });
let loi = 0;
let dem = 0;
for (const r of rong.split(',')) {
    const w = Number(r);
    const ctx = await b.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => console.log('LỖI TRANG', e.message));
    await p.route(/wikimedia\.org|unsplash\.com/, (rt) => {
        const a = ds.find((x) => x.url === rt.request().url());
        return a ? rt.fulfill({ path: `${ANH}/${a.code}.jpg`, contentType: 'image/jpeg' }) : rt.abort();
    });
    for (const a of ds) {
        await p.goto(`http://127.0.0.1:5199/tools/xem-thu/index.html?d=%2F&ai=1&anh=${a.code}${tieng ? `&tieng=${tieng}` : ''}`);
        try {
            // Ảnh đã tải, chỗ cắt đã tính và ít nhất một nhãn đã hiện: khung đã đo xong
            await p.waitForFunction(
                () => {
                    const k = document.querySelector('[data-khung-ngang]');
                    const anh = k?.querySelector('img');
                    return anh && anh.complete && anh.naturalWidth > 0 && anh.style.objectPosition && [...k.querySelectorAll('[data-nhan-tu]')].some((e) => getComputedStyle(e).visibility !== 'hidden');
                },
                undefined,
                { timeout: 8000 },
            );
        } catch {
            console.log(`✘ ${a.code} ở ${w}px: không thấy nhãn nào sau 8 giây`);
            loi++;
            continue;
        }
        await p.waitForTimeout(120);
        const kq = await p.evaluate(() => {
            const k = document.querySelector('[data-khung-ngang]');
            const anh = k.querySelector('img');
            const o = k.getBoundingClientRect();
            return {
                khung: [o.width, o.height],
                tn: [anh.naturalWidth, anh.naturalHeight],
                vt: anh.style.objectPosition.split(' ').map((s) => parseFloat(s)),
                nhan: [...k.querySelectorAll('[data-nhan-tu]')].map((e) => {
                    const n = e.querySelector('span').getBoundingClientRect();
                    const cs = getComputedStyle(e);
                    return { chu: e.querySelector('b').textContent, x: n.left - o.left, y: n.top - o.top, w: n.width, h: n.height, hien: cs.visibility !== 'hidden' && cs.display !== 'none' };
                }),
            };
        });
        dem++;
        const [fw, fh] = kq.khung;
        const [W, H] = kq.tn;
        // Ảnh phủ kín khung (object-fit: cover): chỗ của một điểm của ảnh trong khung
        const s = Math.max(fw / W, fh / H);
        // `label`: nhãn đứng cạnh vật (đứng trên thì che mất vật); không có thì nhãn đứng ngay trên vật
        const diem = (t) => {
            const [x, y] = t.label ?? [t.x, t.y];
            return { x: ((fw - W * s) * kq.vt[0]) / 100 + (x / 100) * W * s, y: ((fh - H * s) * kq.vt[1]) / 100 + (y / 100) * H * s };
        };
        const sai = [];
        a.words.forEach((t, i) => {
            const n = kq.nhan[i];
            if (!n || n.chu !== t.front) return sai.push(`${t.front}: nhãn không khớp (${n?.chu})`);
            if (!n.hien) return sai.push(`${t.front}: ẩn`);
            const d = diem(t);
            if (d.x < n.x - 12 || d.x > n.x + n.w + 12 || d.y < n.y - 12 || d.y > n.y + n.h + 12) {
                sai.push(`${t.front}: lệch chỗ đã đặt (chỗ đặt ${Math.round(d.x)},${Math.round(d.y)}; nhãn ${Math.round(n.x)},${Math.round(n.y)} ${Math.round(n.w)}x${Math.round(n.h)})`);
            }
            if (n.x < 4 || n.y < 4 || n.x + n.w > fw - 4 || n.y + n.h > fh - 4) sai.push(`${t.front}: sát hoặc tràn mép khung`);
            kq.nhan.forEach((m, j) => {
                if (j > i && m.hien && n.x < m.x + m.w + 2 && m.x < n.x + n.w + 2 && n.y < m.y + m.h + 2 && m.y < n.y + n.h + 2) sai.push(`${t.front} chồng ${m.chu}`);
            });
        });
        if (sai.length > 0) {
            loi++;
            console.log(`✘ ${a.code} ở ${w}px (khung ${Math.round(fw)}x${Math.round(fh)}, ảnh ở ${kq.vt.join('% ')}%): ${sai.join('; ')}`);
        }
    }
    console.log(`— ${w}px xong`);
    await ctx.close();
}
await b.close();
console.log(`KẾT QUẢ: ${dem} lượt xem, ${loi} lượt có lỗi`);
process.exit(loi > 0 ? 1 : 0);
