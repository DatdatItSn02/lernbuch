import AxeBuilder from '@axe-core/playwright';
import { chromium, devices } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const CO = {
    hep: { viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true },
    'dien-thoai': devices['Pixel 7'],
    'may-tinh-bang': { viewport: { width: 820, height: 1180 }, hasTouch: true },
    'may-tinh': { viewport: { width: 1280, height: 800 } },
};

// Mỗi cảnh: tên ảnh, cỡ máy, đường dẫn trong app (d), các bước làm trước khi chụp.
const NOI = '/noi/bo-de/lw-sp-goe-b1-01';
const tra = async (p) => { const mo = p.getByRole('button', { name: /Mở câu hỏi/ }); if (await mo.isVisible()) await mo.click(); await p.getByText('Đúng', { exact: true }).click(); await p.getByRole('button', { name: 'Kiểm tra' }).click(); await p.getByRole('button', { name: 'Câu tiếp' }).click(); const thu = p.getByRole('button', { name: /Thu câu hỏi/ }); if (await thu.isVisible()) await thu.click(); await p.getByRole('button', { name: 'Tom', exact: true }).last().click(); };
const CANH = [
    { ten: '1-hep-bai-tap', co: 'hep', d: '/bai-tap/lam?bo=x&thu-tu=1&n=20', buoc: async (p) => { await p.getByRole('textbox').tap(); await p.getByRole('textbox').fill('null eins'); } },
    { ten: '2-hep-doc', co: 'hep', d: '/doc/7', buoc: async (p) => { await p.getByRole('button', { name: /Mở câu hỏi/ }).click(); } },
    { ten: '3-hep-nghe', co: 'hep', d: '/nghe/5/loi-thoai', buoc: async (p) => { await p.getByRole('button', { name: 'Nghe từ câu 2' }).click(); await p.waitForTimeout(800); } },
    { ten: '4-hep-noi', co: 'hep', d: NOI, caTrang: true },
    { ten: '5-bang-bai-tap', co: 'may-tinh-bang', d: '/bai-tap/lam?bo=x&thu-tu=1&n=20', buoc: async (p) => { await p.getByRole('textbox').click(); await p.getByRole('textbox').fill('null eins'); } },
    { ten: '6-bang-doc', co: 'may-tinh-bang', d: '/doc/7', buoc: tra },
    { ten: '7-bang-nghe', co: 'may-tinh-bang', d: '/nghe/5/loi-thoai', buoc: async (p) => { await p.getByRole('button', { name: 'Nghe từ câu 2' }).click(); await p.waitForTimeout(800); } },
    { ten: '8-bang-chep', co: 'may-tinh-bang', d: '/nghe/5' },
    { ten: '9-toi-nghe', co: 'dien-thoai', d: '/nghe/5/loi-thoai', toi: true, buoc: async (p) => { await p.getByRole('button', { name: 'Nghe từ câu 2' }).click(); await p.waitForTimeout(800); } },
    // Đợt 19: màn Kỹ năng
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true]].map(([co, toi], i) => ({ ten: `k${i + 1}-ky-nang-${co}`, co, toi, ai: true, d: '/bai-tap', caTrang: true })),
    // Đề thi thử đợt 21: danh sách, đang làm, tự chấm, vừa ghi, kết quả
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true]].flatMap(([co, toi], i) => [
        { ten: `t${i}a-ds-${co}`, co, toi, d: '/de-luyen', caTrang: true },
        { ten: `t${i}b-lam-${co}`, co, toi, d: '/de-luyen/3', caTrang: true },
        { ten: `t${i}c-cham-${co}`, co, toi, d: '/viet/90?de=3&luot=40&phan=2', caTrang: true, buoc: async (p) => { await p.getByRole('textbox').fill('Liebe Lena ich komme gern zu deiner Party am Samstag um acht'); await p.getByRole('button', { name: /tự chấm/ }).click(); await p.getByText('Wann?', { exact: true }).last().click(); await p.getByText('Hiểu được, còn nhiều lỗi').click(); } },
        { ten: `t${i}d-doc-${co}`, co, toi, d: '/doc/7?de=3&luot=40&phan=1', buoc: async (p) => { await p.mouse.wheel(0, 250); } },
        { ten: `t${i}e-kq-${co}`, co, toi, d: '/de-luyen/4', caTrang: true, buoc: async (p) => { await p.getByRole('button', { name: /^Lượt 1/ }).click(); } },
    ]),
    { ten: 'k6-khong-ai', co: 'may-tinh', d: '/bai-tap', caTrang: true },
    // Giao diện L, đợt 27: h = Hôm nay
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) => [
        { ten: `h${i}-${co}`, co, toi, ai: true, d: '/hom-nay', caTrang: true },
    ]),
    // l = Lộ trình, m = trang chương
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) => [
        { ten: `l${i}-${co}`, co, toi, ai: true, d: '/khoa-hoc', caTrang: true },
        { ten: `m${i}-${co}`, co, toi, ai: true, d: '/khoa-hoc/K13', caTrang: true },
    ]),
    // g = bài ngữ pháp (cần lay_that.py), u = bước Ngữ pháp của trình học, v = trang cả bài
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) => [
        { ten: `g${i}-${co}`, co, toi, ai: true, d: '/ngu-phap/lw-k09a-grammatik', caTrang: true },
    ]),
    ...['k01a', 'k01c', 'k05b', 'k05c', 'k30b', 'k55b'].map((b, i) => ({ ten: `gx${i}-${b}`, co: 'dien-thoai', ai: true, d: `/ngu-phap/lw-${b}-grammatik`, caTrang: true })),
    { ten: 'u0-hoc', co: 'dien-thoai', ai: true, d: '/khoa-hoc/K05/S02/hoc?b=4', caTrang: true },
    { ten: 'u1-hoc', co: 'may-tinh', ai: true, d: '/khoa-hoc/K05/S02/hoc?b=4', caTrang: true },
    ...[1, 2, 3, 5].map((b) => ({ ten: `uu-buoc-${b}`, co: 'dien-thoai', ai: true, d: `/khoa-hoc/K05/S02/hoc?b=${b}` })),
    // n = nghe: lời thoại, chép chính tả, nghe hiểu, bước Hội thoại của trình học (đợt 27e)
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) => {
        const cau2 = async (p) => { await p.getByRole('button', { name: 'Nghe từ câu 2' }).click(); await p.waitForTimeout(800); };
        const ve = encodeURIComponent('/khoa-hoc/K05/S02/hoc?b=3');
        return [
            { ten: `n${i}a-loi-thoai-${co}`, co, toi, ai: true, d: `/nghe/5/loi-thoai?ve=${ve}`, buoc: cau2 },
            { ten: `n${i}b-chep-${co}`, co, toi, ai: true, d: `/nghe/5?ve=${ve}`, caTrang: true },
            { ten: `n${i}c-hieu-${co}`, co, toi, ai: true, d: `/nghe/5/cau-hoi?ve=${ve}` },
            { ten: `n${i}e-hieu-de-${co}`, co, toi, ai: true, d: '/nghe/5/cau-hoi?de=3&luot=40&phan=1' },
            { ten: `n${i}d-hoi-thoai-${co}`, co, toi, ai: true, d: '/khoa-hoc/K05/S02/hoc?b=3', buoc: cau2 },
        ];
    }),
    { ten: 'nx1-k03', co: 'dien-thoai', ai: true, bt: 'nghe-k03', d: '/nghe/5' },
    { ten: 'nx2-k03', co: 'may-tinh', ai: true, bt: 'nghe-k03', d: '/nghe/5/loi-thoai' },
    { ten: 'nx3-them', co: 'dien-thoai', ai: true, d: '/nghe/5', buoc: async (p) => { await p.getByRole('button', { name: 'Thêm lựa chọn' }).click(); await p.waitForTimeout(600); } },
    // c = Chủ đề (đợt 27g): đang học, chưa có bìa, theo chủ đề, Giao tiếp, trình độ khoá
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) => [
        { ten: `c${i}a-dang-hoc-${co}`, co, toi, ai: true, d: '/chu-de' },
        { ten: `c${i}b-a2-${co}`, co, toi, ai: true, d: '/chu-de?nhom=lw-a2' },
        { ten: `c${i}c-themen-${co}`, co, toi, ai: true, d: '/chu-de?nhom=lw-wortschatz-nach-themen&muc=lw-t07-essen-und-trinken' },
        { ten: `c${i}d-giao-tiep-${co}`, co, toi, ai: true, d: '/giao-tiep' },
        { ten: `c${i}e-khoa-${co}`, co, toi, ai: true, d: '/chu-de?nhom=lw-b1' },
    ]),
    { ten: 'cx1-trinh-do', co: 'dien-thoai', ai: true, d: '/chu-de', buoc: async (p) => { await p.getByRole('button', { name: /đổi trình độ/ }).click(); await p.waitForTimeout(600); } },
    { ten: 'cx2-tat-ca', co: 'dien-thoai', ai: true, d: '/chu-de', buoc: async (p) => { await p.getByRole('button', { name: 'Tất cả chương' }).click(); await p.waitForTimeout(600); } },
    { ten: 'cx3-sau', co: 'dien-thoai', ai: true, d: '/chu-de', buoc: async (p) => { await p.getByRole('button', { name: 'Chương sau' }).click(); await p.waitForTimeout(1200); } },
    { ten: 'cx4-them', co: 'dien-thoai', ai: true, d: '/chu-de?muc=lw-x-a1' },
    { ten: 'cx5-trinh-do', co: 'may-tinh', ai: true, d: '/chu-de', buoc: async (p) => { await p.getByRole('button', { name: /đổi trình độ/ }).click(); await p.waitForTimeout(600); } },
    // s = Cài đặt (đợt 27h): danh sách và sáu nhóm
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) =>
        [['a-ds', ''], ['b-hien-thi', '/hien-thi'], ['c-viec-hoc', '/viec-hoc'], ['d-nhac-hoc', '/nhac-hoc'], ['e-tai-khoan', '/tai-khoan'], ['f-app', '/app'], ['g-tro-giup', '/tro-giup']].map(([ten, duong]) => ({
            ten: `s${i}${ten}-${co}`, co, toi, ai: true, bt: 'cd-ai', d: `/cai-dat${duong}`, caTrang: true,
        })),
    ),
    { ten: 'sx1-khach', co: 'dien-thoai', ai: true, bt: 'cd-khach', d: '/cai-dat' },
    { ten: 'sx2-trinh-do', co: 'dien-thoai', ai: true, bt: 'cd-ai', d: '/cai-dat/viec-hoc', buoc: async (p) => { await p.getByRole('button', { name: 'Đổi trình độ' }).click(); await p.waitForTimeout(500); } },
    // p = danh sách của từng kỹ năng (đợt 27i): đọc, viết, nói, nghe, ngữ pháp, bộ đề nói, đọc theo
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) =>
        [['a-doc', '/doc'], ['b-viet', '/viet'], ['c-noi', '/noi'], ['d-nghe', '/nghe'], ['e-ngu-phap', '/ngu-phap'], ['f-bo-de', '/noi/bo-de'], ['g-doc-theo', '/noi/doc-theo']].map(([ten, d]) => ({ ten: `p${i}${ten}-${co}`, co, toi, ai: true, d, caTrang: true })),
    ),
    // y: bảng động từ (đợt 27i): danh sách, một động từ đang mở, đang tìm
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) => [
        { ten: `y${i}a-dong-tu-${co}`, co, toi, ai: true, d: '/dong-tu', caTrang: true },
        { ten: `y${i}b-mo-${co}`, co, toi, ai: true, d: '/dong-tu', buoc: async (p) => { await p.getByRole('button', { name: /^anfangen/ }).click(); await p.waitForTimeout(400); } },
    ]),
    { ten: 'yx-tim', co: 'dien-thoai', ai: true, d: '/dong-tu?q=to&tach=1' },
    ...['doc-het', 'doc-khoa', 'doc-kieu'].map((bt) => ({ ten: `px-${bt}`, co: 'dien-thoai', ai: true, bt, d: '/doc' })),
    { ten: 'px-cap', co: 'dien-thoai', ai: true, d: '/doc', buoc: async (p) => { await p.getByRole('button', { name: 'A1, đổi trình độ' }).click(); await p.waitForTimeout(600); } },
    { ten: 'px-moi-cap', co: 'may-tinh', ai: true, d: '/doc?cap=tat-ca' },
    // d = trang một chủ đề (đợt 27g)
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) => [
        { ten: `d${i}a-tu-${co}`, co, toi, ai: true, d: '/chu-de/lw-k03b-x', caTrang: true },
        { ten: `d${i}b-on-${co}`, co, toi, ai: true, d: '/chu-de/lw-k03a-x' },
        { ten: `d${i}c-cau-${co}`, co, toi, ai: true, d: '/chu-de/lw-p-0' },
        { ten: `d${i}d-loc-${co}`, co, toi, ai: true, d: '/chu-de/lw-k03b-x', buoc: async (p) => { await p.getByRole('button', { name: 'Tìm và lọc' }).click(); await p.waitForTimeout(400); } },
        { ten: `d${i}e-che-${co}`, co, toi, ai: true, d: '/chu-de/lw-k03b-x', buoc: async (p) => { await p.getByRole('button', { name: 'Che nghĩa để tự kiểm' }).click(); await p.waitForTimeout(200); await p.getByRole('button', { name: /^Xem nghĩa/ }).nth(1).click(); await p.waitForTimeout(400); } },
    ]),
    { ten: 'dx1-dinh', co: 'dien-thoai', ai: true, d: '/chu-de/lw-k03b-x', buoc: async (p) => { await p.mouse.wheel(0, 520); await p.waitForTimeout(700); } },
    { ten: 'dx2-che-do', co: 'dien-thoai', ai: true, d: '/chu-de/lw-k03b-x', buoc: async (p) => { await p.getByRole('button', { name: /^Đổi chế độ/ }).click(); await p.waitForTimeout(500); } },
    // w = thẻ từ (đợt 27f)
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) =>
        [1, 2, 3, 4, 5, 6].map((id) => ({ ten: `w${i}-the${id}-${co}`, co, toi, ai: true, d: `/tu/${id}`, caTrang: true })),
    ),
    { ten: 'wx1-ghi', co: 'dien-thoai', ai: true, d: '/tu/2', buoc: async (p) => { await p.getByRole('button', { name: 'Ghi âm và nghe lại' }).click(); await p.waitForTimeout(1500); } },
    { ten: 'wx2-ghi-xong', co: 'dien-thoai', ai: true, d: '/tu/2', buoc: async (p) => { await p.getByRole('button', { name: 'Ghi âm và nghe lại' }).click(); await p.waitForTimeout(1600); await p.getByRole('button', { name: 'Dừng', exact: true }).click(); await p.waitForTimeout(600); } },
    ...[['dien-thoai'], ['may-tinh'], ['dien-thoai', true]].flatMap(([co, toi]) => [
        { ten: `wx7-cham-ghi-${co}${toi ? '-toi' : ''}`, co, toi, ai: true, bt: 'cham', d: '/tu/2', buoc: async (p) => { await p.getByRole('button', { name: 'Đọc và chấm phát âm' }).click(); await p.waitForTimeout(1500); } },
        { ten: `wx8-cham-xong-${co}${toi ? '-toi' : ''}`, co, toi, ai: true, bt: 'cham', d: '/tu/2', caTrang: true, buoc: async (p) => { await p.getByRole('button', { name: 'Đọc và chấm phát âm' }).click(); await p.waitForTimeout(1500); await p.getByRole('button', { name: 'Dừng', exact: true }).click(); await p.waitForTimeout(1200); await p.getByRole('button', { name: /^Điểm từng âm/ }).click(); await p.waitForTimeout(200); } },
    ]),
    { ten: 'wx3-them', co: 'dien-thoai', ai: true, d: '/tu/1', buoc: async (p) => { await p.getByRole('button', { name: 'Thêm lựa chọn' }).click(); await p.waitForTimeout(500); } },
    { ten: 'wx4-bao-loi', co: 'dien-thoai', ai: true, d: '/tu/1', buoc: async (p) => { await p.getByRole('button', { name: 'Thêm lựa chọn' }).click(); await p.getByRole('button', { name: 'Báo lỗi' }).click(); await p.waitForTimeout(500); } },
    { ten: 'wx5-ngu-phap', co: 'dien-thoai', ai: true, d: '/tu/3', caTrang: true, buoc: async (p) => { await p.getByRole('tab', { name: 'Ngữ pháp' }).click(); await p.waitForTimeout(400); } },
    { ten: 'wx6-ghi-chu', co: 'dien-thoai', ai: true, d: '/tu/3', buoc: async (p) => { await p.getByRole('tab', { name: 'Ghi chú' }).click(); await p.waitForTimeout(400); } },
    { ten: 'v0-ca-bai', co: 'dien-thoai', ai: true, d: '/khoa-hoc/K01/S01', caTrang: true },
    { ten: 'v1-ca-bai', co: 'may-tinh', ai: true, d: '/khoa-hoc/K01/S01', caTrang: true },
    { ten: 'l6-phieu', co: 'dien-thoai', ai: true, d: '/khoa-hoc', buoc: async (p) => { await p.getByRole('button', { name: 'Đổi chặng đang xem' }).click(); await p.waitForTimeout(500); } },
    { ten: 'l7-xem-a2', co: 'dien-thoai', ai: true, d: '/khoa-hoc?cap=A2' },
    { ten: 'l8-nguoi-moi', co: 'dien-thoai', ai: true, bt: 'nguoi-moi', d: '/khoa-hoc', caTrang: true },
    { ten: 'l9-nguoi-moi', co: 'may-tinh', ai: true, bt: 'nguoi-moi', d: '/khoa-hoc' },
    { ten: 'm6-dang', co: 'dien-thoai', ai: true, d: '/khoa-hoc/K03', caTrang: true },
    { ten: 'm7-xong', co: 'dien-thoai', ai: true, bt: 'chuong-xong', d: '/khoa-hoc/K03' },
    { ten: 'm9-nut-dinh', co: 'dien-thoai', ai: true, d: '/khoa-hoc/K03', buoc: async (p) => { await p.mouse.wheel(0, 520); await p.waitForTimeout(700); } },
    { ten: 'm8-dang', co: 'may-tinh', ai: true, d: '/khoa-hoc/K03', caTrang: true },
    ...['chua-hoc', 'chuoi-0', 'het-the', 'khong-anh'].map((bt) => ({ ten: `i-${bt}`, co: 'dien-thoai', ai: true, bt, d: '/hom-nay' })),
    ...['het-the', 'khong-anh'].map((bt) => ({ ten: `j-${bt}`, co: 'may-tinh', ai: true, bt, d: '/hom-nay' })),
    { ten: 'k-lua-sang', co: 'dien-thoai', ai: true, d: '/hom-nay', buoc: async (p) => { await p.getByRole('button', { name: /^Chuỗi/ }).click(); await p.waitForTimeout(500); } },
    { ten: 'k-lua-chua', co: 'dien-thoai', ai: true, bt: 'chua-hoc', d: '/chu-de', buoc: async (p) => { await p.getByRole('button', { name: /^Chuỗi/ }).click(); await p.waitForTimeout(500); } },
    { ten: 'k-lua-0', co: 'dien-thoai', ai: true, bt: 'chuoi-0', toi: true, d: '/hom-nay', buoc: async (p) => { await p.getByRole('button', { name: /^Chuỗi/ }).click(); await p.waitForTimeout(500); } },
    { ten: 'k-che-do', co: 'dien-thoai', ai: true, d: '/hom-nay', buoc: async (p) => { await p.getByRole('button', { name: /^Chế độ học/ }).click(); await p.waitForTimeout(500); } },
    { ten: 'k-lua-may-tinh', co: 'may-tinh', ai: true, d: '/hom-nay', buoc: async (p) => { await p.getByRole('button', { name: /^Chuỗi/ }).click(); await p.waitForTimeout(500); } },
];

const RA = '/tmp/xem-thu';
mkdirSync(RA, { recursive: true });
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
const LOC = process.argv[2] ?? '';
const CHON = CANH.filter((c) => c.ten.startsWith(LOC));
for (const c of CHON) {
    const p = await (await b.newContext(CO[c.co])).newPage();
    // Chromium ở đây không có giọng Đức: giả một giọng, mỗi câu đọc 4 giây
    await p.addInitScript(() => {
        let hen;
        const synth = { getVoices: () => [{ lang: 'de-DE', name: 'Anna', localService: true }], addEventListener() {}, cancel() { clearTimeout(hen); }, speak(u) { hen = setTimeout(() => u.onend?.(), 4000); } };
        Object.defineProperty(window, 'speechSynthesis', { value: synth });
        window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
    });
    p.on('pageerror', (e) => console.log(`LỖI ${c.ten}: ${e.message}`));
    await p.goto(`http://127.0.0.1:5199/tools/xem-thu/index.html?d=${encodeURIComponent(c.d)}${c.toi ? '&toi=1' : ''}${c.ai ? '&ai=1' : ''}${c.bt ? `&bt=${c.bt}` : ''}`);
    await p.locator('#root > *').first().waitFor({ timeout: 60000 });
    await p.waitForTimeout(1200);
    await c.buoc?.(p);
    if (c.toi) await p.evaluate(() => (document.documentElement.dataset.theme = 'dark'));
    await p.waitForTimeout(700);
    // Như test e2e: axe WCAG 2.2 AA ở nền đang xem
    const { violations } = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    for (const v of violations) console.log(`AXE ${c.ten}: ${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
    const tran = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (tran > 0) console.log(`TRÀN NGANG ${c.ten}: ${tran}px`);
    await p.screenshot({ path: `${RA}/${c.ten}.png`, fullPage: !!c.caTrang });
}
await b.close();
// Ghép các ảnh cao 840px thành một tấm để xem một lần
execFileSync('python3', ['-c', `
from PIL import Image
import glob
im=[Image.open(f).convert('RGB') for f in sorted(glob.glob('${RA}/[a-z0-9]*-*.png'))]
im=[x.resize((max(1,int(x.width*840/x.height)),840)) for x in im]
c=Image.new('RGB',(sum(x.width+10 for x in im),840),'red');p=0
for x in im:
    c.paste(x,(p,0));p+=x.width+10
c.save('${RA}/tat.png')`]);
console.log(`${CHON.length} ảnh ở ${RA}, ghép: ${RA}/tat.png`);
