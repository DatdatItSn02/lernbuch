// Quét ảnh mỗi ngày bằng trình duyệt thật: mở trang Hôm nay (hoặc màn Ảnh hôm nay) của bản xem thử với từng ảnh của
// database/data/anh-ngay.json, ở từng bề ngang, rồi đọc DOM xem mọi từ của ảnh có nhãn hiện ra, nhãn ở ngay vật của nó, không che nhân
// vật của ảnh (từ có `label`), không chồng nhau, không sát mép khung. Test tests/js/anhNgayDuTu.test.ts kiểm cùng điều đó bằng bề rộng
// nhãn ước lượng; script này kiểm lại bằng nhãn thật (dùng khi đổi phông, đổi kiểu nhãn, đổi cách đặt ảnh). Cả bộ 91 ảnh ở chín bề ngang mất chừng sáu phút.
//
//   node tools/xem-thu/quet-anh.mjs [rộng,rộng,…] [tiếng] [mã,mã,…] [trang]
//   mặc định: 768,980,1280,1536,1920,2560  en  (mọi ảnh)  hom-nay
//   trang: hom-nay (dưới 768px chỉ có nhãn của từ chính) hoặc anh (màn Ảnh hôm nay, ví dụ bề ngang 360,390,1280)
//
// Cần: bản xem thử đang chạy (npx vite --config tools/xem-thu/vite.config.mjs) và ảnh sạch của workflow soat-anh ở thư mục ANH
// (mặc định /tmp/soat/anh; lấy bằng: git fetch -q origin ci-results && mkdir -p /tmp/soat &&
// git archive origin/ci-results anh-ngay-soat/anh | tar -x -C /tmp/soat --strip-components=1). Môi trường không ra mạng được nên ảnh
// không tải từ nguồn mà lấy ở thư mục đó.
import { chromium } from '@playwright/test';
import { existsSync, readFileSync } from 'node:fs';

const [rong = '768,980,1280,1536,1920,2560', tieng = 'en', chiMa = '', trang = 'hom-nay'] = process.argv.slice(2);
const TRANG = { 'hom-nay': ['/', '[data-khung-ngang]'], anh: ['/anh-hom-nay', '[data-khung-lon]'] }[trang];
if (!TRANG) {
    console.log(`Không có trang ${trang}: dùng hom-nay hoặc anh`);
    process.exit(1);
}
const [duong, khung] = TRANG;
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
const beNgang = rong.split(',').map(Number);
let loi = 0;
let dem = 0;
const ctx = await b.newContext({ viewport: { width: beNgang[0], height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
ctx.on('weberror', (e) => console.log('LỖI TRANG', e.error().message));
await ctx.route(/wikimedia\.org|unsplash\.com/, (rt) => {
    const a = ds.find((x) => x.url === rt.request().url());
    return a ? rt.fulfill({ path: `${ANH}/${a.code}.jpg`, contentType: 'image/jpeg' }) : rt.abort();
});
let p = null;
for (const [so, a] of ds.entries()) {
    // Một tab xem liền cả trăm ảnh thì phình quá 1,5 GB và bị hệ điều hành tắt (26/12): thay tab mới sau mỗi 15 ảnh
    if (so % 15 === 0) {
        await p?.close();
        p = await ctx.newPage();
    }
    await p.goto(`http://127.0.0.1:5199/tools/xem-thu/index.html?d=${encodeURIComponent(duong)}&ai=1&anh=${a.code}${tieng ? `&tieng=${tieng}` : ''}`);
    // Mở một lần rồi đổi bề ngang cửa sổ: app tự đo lại khung, như người học xoay máy hay kéo cửa sổ
    for (const w of beNgang) {
        await p.setViewportSize({ width: w, height: 900 });
        try {
            // Ảnh đã tải và ít nhất một nhãn đã hiện: khung đã đo xong
            await p.waitForFunction(
                (chon) => {
                    const k = document.querySelector(chon);
                    const anh = k?.querySelector('img');
                    return anh && anh.complete && anh.naturalWidth > 0 && [...k.querySelectorAll('[data-nhan-tu]')].some((e) => getComputedStyle(e).visibility !== 'hidden');
                },
                khung,
                { timeout: 8000 },
            );
        } catch {
            console.log(`✘ ${a.code} ở ${w}px: không thấy nhãn nào sau 8 giây`);
            loi++;
            continue;
        }
        await p.waitForTimeout(120);
        const kq = await p.evaluate((chon) => {
            const k = document.querySelector(chon);
            const anh = k.querySelector('img');
            const o = k.getBoundingClientRect();
            return {
                khung: [o.width, o.height],
                tn: [anh.naturalWidth, anh.naturalHeight],
                vt: (anh.style.objectPosition || '50% 50%').split(' ').map((s) => parseFloat(s)),
                nhan: [...k.querySelectorAll('[data-nhan-tu]')].map((e) => {
                    const n = e.querySelector('span').getBoundingClientRect();
                    const cs = getComputedStyle(e);
                    return { chu: e.querySelector('b').textContent, x: n.left - o.left, y: n.top - o.top, w: n.width, h: n.height, hien: cs.visibility !== 'hidden' && cs.display !== 'none' };
                }),
            };
        }, khung);
        dem++;
        const [fw, fh] = kq.khung;
        const [W, H] = kq.tn;
        // Ảnh phủ kín khung (object-fit: cover): chỗ của một điểm của ảnh trong khung
        const s = Math.max(fw / W, fh / H);
        // Tâm của vật trong khung; `cach`: từ có `label` (nhân vật của ảnh) thì nhãn đứng cạnh vật, mép gần vật cách tâm vật chừng này
        const vat = a.words.map((t) => ({
            x: ((fw - W * s) * kq.vt[0]) / 100 + (t.x / 100) * W * s,
            y: ((fh - H * s) * kq.vt[1]) / 100 + (t.y / 100) * H * s,
            cach: t.label ? Math.max((Math.abs(t.label[0] - t.x) / 100) * W * s, (Math.abs(t.label[1] - t.y) / 100) * H * s) : 0,
        }));
        const sai = [];
        a.words.forEach((t, i) => {
            const n = kq.nhan[i];
            if (!n || n.chu !== t.front) return sai.push(`${t.front}: nhãn không khớp (${n?.chu})`);
            // Đầu màn Hôm nay trên điện thoại chỉ có nhãn của từ chính
            if (trang === 'hom-nay' && w < 768 && !t.main) return n.hien && sai.push(`${t.front}: đáng ra ẩn trên điện thoại`);
            if (!n.hien) return sai.push(`${t.front}: ẩn`);
            // Khoảng hở giữa nhãn và một điểm theo từng chiều (âm: điểm nằm trong bề của nhãn)
            const ho = (v) => [Math.max(n.x - v.x, v.x - n.x - n.w), Math.max(n.y - v.y, v.y - n.y - n.h)];
            const toiDa = t.label ? vat[i].cach + 24 : trang === 'anh' ? 72 : 12;
            if (Math.max(...ho(vat[i])) > toiDa) {
                sai.push(`${t.front}: xa vật (vật ${Math.round(vat[i].x)},${Math.round(vat[i].y)}; nhãn ${Math.round(n.x)},${Math.round(n.y)} ${Math.round(n.w)}x${Math.round(n.h)})`);
            }
            vat.forEach((v, j) => {
                if (v.cach > 0 && Math.max(...ho(v)) < v.cach / 2) sai.push(`${t.front} che ${a.words[j].front}`);
            });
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
    if ((so + 1) % 15 === 0 || so + 1 === ds.length) console.log(`— ${so + 1}/${ds.length} ảnh`);
}
await b.close();
console.log(`KẾT QUẢ: ${dem} lượt xem, ${loi} lượt có lỗi`);
process.exit(loi > 0 ? 1 : 0);
