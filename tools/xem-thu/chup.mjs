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
const tra = async (p) => { const mo = p.getByRole('button', { name: /Mở câu hỏi/ }); if (await mo.isVisible()) await mo.click(); await p.getByText('Đúng', { exact: true }).click(); await p.getByRole('button', { name: 'Kiểm tra' }).click(); await p.getByRole('button', { name: 'Câu tiếp' }).click(); const thu = p.getByRole('button', { name: /Thu gọn câu hỏi/ }); if (await thu.isVisible()) await thu.click(); await p.getByRole('button', { name: 'Tom', exact: true }).last().click(); };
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
    // Danh sách đề (các màn của một đề: cảnh thi-* ở dưới, chế độ thi của đợt 26)
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true]].map(([co, toi], i) => ({ ten: `t${i}a-ds-${co}`, co, toi, d: '/de-luyen', caTrang: true })),
    { ten: 'k6-khong-ai', co: 'may-tinh', d: '/bai-tap', caTrang: true },
    // Màn Bài nói: khối ghi âm có dải sóng và chữ app nghe được (dùng chung với chế độ thi)
    ...[['hep'], ['dien-thoai'], ['dien-thoai', true], ['may-tinh']].map(([co, toi], i) => ({ ten: `de25-${i}c-ghi-${co}`, co, toi, ai: true, d: '/noi/13', buoc: async (p) => { await p.getByRole('button', { name: 'Bắt đầu nói' }).click(); await p.waitForTimeout(2600); } })),
    // Đề thi thử đợt 26, chế độ thi (đề 30 của de-thi.ts). bai: bài đang làm dở đặt sẵn vào máy, vào bằng nút "Làm tiếp" ở bìa.
    ...[['hep'], ['dien-thoai'], ['dien-thoai', true], ['may-tinh'], ['may-tinh', true]].flatMap(([co, toi], i) => {
        const c = (ten, them = {}) => ({ ten: `thi-${i}${ten}-${co}`, co, toi, ai: true, d: '/de-luyen/30', ...them });
        const vao = async (p) => { await p.getByRole('button', { name: /^(Bắt đầu thi|Làm tiếp)/ }).click(); await p.waitForTimeout(900); };
        const phut = (n) => Date.now() + n * 60000;
        const daNghe = { 3001: { tt: 'xong', i: 6, l: 1 }, 3002: { tt: 'xong', i: 4, l: 1 }, 3003: { tt: 'xong', i: 5, l: 1 } };
        const tlNghe = { 3001: { 300101: 'Im zweiten Stock.', 300102: 'Äpfel.', 300103: 'Um halb acht.' } };
        const tlDoc = { 3004: { 300401: 'Richtig', 300402: 'Falsch' }, 3005: { 300501: 'Abendschule Nord', 300503: 'Halle 2' } };
        const baiViet = 'Sehr geehrte Damen und Herren,\n\nich bin neu hier und möchte Volleyball spielen. Ich habe am Montag und Mittwoch Zeit. Was kostet der Verein?\n\nViele Grüße\nLinh Tran';
        const song = Array.from({ length: 44 }, (_, k) => Math.round((0.2 + 0.6 * Math.abs(Math.sin(k * 0.83))) * 100) / 100);
        // Đang ở Teil cuối của phần Nói, AI đã chấm bài viết và Teil nói đầu: nộp là ra kết quả
        const chuNoi = 'Guten Tag, ich heiße Linh Tran. Ich bin 26 Jahre alt und komme aus Vietnam. Ich wohne jetzt in Leipzig.';
        const baiCuoi = () => bai({ man: 'lam', mo: 3, pi: 10, nop: [0, 1, 2], het: { 3: phut(9) }, tl: { ...tlNghe, ...tlDoc, 3007: { 1: 'Rossi', 2: 'Gartenstraße 8', 3: 'Freiburg' }, 3008: { text: baiViet } }, ghi: { 3009: 17 }, chu: { 3009: chuNoi }, song: { 3009: song }, ai: { 3008: 'xong', 3009: 'xong' } });
        const congAi = async (p) => { await p.getByRole('button', { name: 'Bật AI chấm' }).click(); for (const [o, gt] of [['Ngày', '15'], ['Tháng', '6'], ['Năm', '1990']]) await p.getByLabel(o, { exact: true }).selectOption(gt); await p.getByRole('button', { name: 'Tiếp tục' }).click(); };
        const nopHet = async (p) => {
            await p.evaluate(async (text) => { await fetch('/api/v1/viet/3008/nop', { method: 'POST', body: JSON.stringify({ text }) }); await fetch('/api/v1/noi/3009/nop', { method: 'POST', body: '{}' }); }, baiViet);
            await vao(p);
            await p.getByRole('button', { name: /^Nộp phần/ }).click();
            await p.getByRole('button', { name: 'Nộp', exact: true }).click();
            await p.getByRole('heading', { name: 'Kết quả' }).waitFor({ timeout: 20000 });
        };
        return [
            c('a-bia', { caTrang: true }),
            c('b-vao', { buoc: vao }),
            c('c-nghe-cho', { bai: () => bai({ het: { 0: phut(20) } }), buoc: vao }),
            c('d-nghe-dang', { bai: () => bai({ het: { 0: phut(18.2) }, tl: tlNghe }), buoc: async (p) => { await vao(p); await p.getByRole('button', { name: 'Nghe', exact: true }).click(); await p.waitForTimeout(1500); } }),
            c('e-nghe-xong', { bai: () => bai({ het: { 0: phut(12.3) }, tl: tlNghe, nghe: daNghe }), buoc: vao }),
            c('f-vao1', { bai: () => bai({ man: 'vao', mo: 1, pi: 3, nop: [0], nghe: daNghe, tl: tlNghe }), buoc: vao }),
            c('g-doc', { bai: () => bai({ mo: 1, pi: 3, nop: [0], het: { 1: phut(23.4) }, tl: tlDoc }), buoc: vao }),
            c('h-doc-thu', { bai: () => bai({ mo: 1, pi: 4, nop: [0], het: { 1: phut(4.8) }, tl: tlDoc }), buoc: async (p) => { await vao(p); if (await p.locator('[data-ngan-cau] > button').isEnabled()) await p.locator('[data-ngan-cau] > button').click({ trial: false }).catch(() => {}); await p.waitForTimeout(500); } }),
            c('i-phieu', { bai: () => bai({ mo: 1, pi: 3, nop: [0], het: { 1: phut(20) }, tl: tlDoc }), buoc: async (p) => { await vao(p); await p.getByRole('button', { name: /^Phiếu trả lời/ }).click(); await p.waitForTimeout(500); } }),
            c('j-nop', { bai: () => bai({ mo: 1, pi: 5, nop: [0], het: { 1: phut(20) }, tl: tlDoc }), buoc: async (p) => { await vao(p); await p.getByRole('button', { name: /^Nộp phần/ }).click(); await p.waitForTimeout(500); } }),
            c('k-viet1', { bai: () => bai({ mo: 2, pi: 6, nop: [0, 1], het: { 2: phut(19) }, tl: { 3007: { 1: 'Rossi', 2: 'Gartenstraße 8' } } }), buoc: vao }),
            c('l-viet2', { bai: () => bai({ mo: 2, pi: 7, nop: [0, 1], het: { 2: phut(10.9) }, tl: { 3008: { text: baiViet } } }), buoc: vao }),
            c('m-noi', { bai: () => bai({ mo: 3, pi: 8, nop: [0, 1, 2], het: { 3: phut(15) } }), buoc: vao }),
            c('n-noi-ghi', { bai: () => bai({ mo: 3, pi: 8, nop: [0, 1, 2], het: { 3: phut(15) } }), buoc: async (p) => { await vao(p); await p.getByRole('button', { name: 'Ghi âm' }).click(); await p.waitForTimeout(7000); } }),
            c('n2-noi-dung', { bai: () => bai({ mo: 3, pi: 8, nop: [0, 1, 2], het: { 3: phut(15) } }), buoc: async (p) => { await vao(p); await p.getByRole('button', { name: 'Ghi âm' }).click(); await p.waitForTimeout(5200); await p.getByRole('button', { name: 'Dừng', exact: true }).click(); await p.waitForTimeout(2500); } }),
            c('o-noi-xong', { bai: () => bai({ mo: 3, pi: 8, nop: [0, 1, 2], het: { 3: phut(11.7) }, ghi: { 3009: 17 }, chu: { 3009: 'Guten Tag, ich heiße Linh Tran. Ich bin 26 Jahre alt und komme aus Vietnam. Ich wohne jetzt in Leipzig.' }, song: { 3009: song }, ai: { 3009: 'xong' } }), buoc: vao }),
            c('p-noi-im', { bai: () => bai({ mo: 3, pi: 8, nop: [0, 1, 2], het: { 3: phut(11.7) }, ghi: { 3009: 2 }, chu: { 3009: '' }, song: { 3009: song.map((x) => x / 8) }, im: [3009] }), buoc: vao }),
            // Chờ AI: máy chủ chưa trả lời câu hỏi "lượt này đã có điểm chưa", nên màn chờ đứng yên để chụp
            c('p2-cho-ai', { bai: () => bai({ man: 'ai', mo: 3, pi: 10, nop: [0, 1, 2, 3], tl: { 3008: { text: baiViet } }, ghi: { 3009: 14, 3010: 21 }, ai: { 3008: 'xong', 3009: 'xong', 3010: 'cho' } }), buoc: async (p) => { await p.evaluate(() => { const goc = window.fetch; window.fetch = (u, i) => (String(u).includes('/de-luyen/luot/300') && window.__treo ? new Promise(() => {}) : goc(u, i)); }); await p.getByRole('button', { name: /^(Bắt đầu thi|Làm tiếp)/ }).waitFor(); await p.evaluate(() => { window.__treo = true; }); await vao(p); } }),
            c('q-cham', { ai: undefined, bai: () => bai({ man: 'cham', mo: 3, pi: 10, nop: [0, 1, 2, 3], tl: { 3008: { text: baiViet } }, ghi: { 3009: 14 }, ai: { 3008: 'loi', 3009: 'loi' }, tc: { 3008: { y: [true, true, false], nn: 1 } } }), buoc: vao }),
            c('r-kq', { bai: baiCuoi, caTrang: true, buoc: async (p) => { await nopHet(p); await p.waitForTimeout(600); } }),
            c('s-xem', { bai: baiCuoi, caTrang: true, buoc: async (p) => { await nopHet(p); await p.getByRole('button', { name: 'Xem lại bài làm' }).click(); await p.waitForTimeout(1500); } }),
            // Khách đủ tính năng chưa qua cổng AI (như web thật): dòng luật mời bật AI chấm; phiếu khai ngày sinh, đồng ý, đã bật
            c('x-khach-bia', { bt: 'khach-ai', buoc: async (p) => { await p.getByRole('button', { name: 'Bật AI chấm' }).scrollIntoViewIfNeeded(); await p.mouse.wheel(0, 160); await p.waitForTimeout(400); } }),
            c('x2-cong-ai', { bt: 'khach-ai', buoc: async (p) => { await p.getByRole('button', { name: 'Bật AI chấm' }).click(); await p.waitForTimeout(500); } }),
            c('x3-dong-y', { bt: 'khach-ai', buoc: async (p) => { await congAi(p); await p.waitForTimeout(500); } }),
            c('x4-da-bat', { bt: 'khach-ai', buoc: async (p) => { await congAi(p); await p.getByRole('button', { name: 'Tôi đồng ý' }).click(); await p.waitForTimeout(500); } }),
        ];
    }),
    // Đề 32 (de-thi.ts): đề luyện Viết có viết lại câu với từ bắt buộc: Teil đang làm, bước tự kiểm, xem lại
    ...[['hep'], ['dien-thoai'], ['dien-thoai', true], ['may-tinh'], ['may-tinh', true]].flatMap(([co, toi], i) => {
        const c = (ten, them = {}) => ({ ten: `thi-${i}${ten}-${co}`, co, toi, ai: true, d: '/de-luyen/32', ...them });
        const vao = async (p) => { await p.getByRole('button', { name: /^(Bắt đầu thi|Làm tiếp)/ }).click(); await p.waitForTimeout(900); };
        const b32 = (them) => bai({ de: 32, luot: 320, mo: 0, pi: 0, ...them });
        const tl = { 3201: { 1: 'Obwohl es stark regnete, fand das Spiel trotzdem statt.', 2: 'Der Bericht muss am Freitag fertig sein.', 3: 'Sie kommt nicht zur Besprechung, weil sie keine Zeit hat.' } };
        const baiTuDo = 'Viele Beschäftigte lesen abends noch dienstliche Nachrichten. Ich halte das für ein Problem, weil niemand mehr richtig abschalten kann.';
        return [
            c('t-bia-vl', { caTrang: true }),
            c('u-viet-lai', { bai: () => b32({ het: { 0: Date.now() + 71.5 * 60000 }, tl }), buoc: vao }),
            c('u2-viet-lai-ca', { bai: () => b32({ het: { 0: Date.now() + 71.5 * 60000 }, tl }), caTrang: true, buoc: vao }),
            c('v-tu-kiem', { ai: undefined, bai: () => b32({ man: 'cham', nop: [0], tl: { ...tl, 3202: { text: baiTuDo } }, vl: { 3201: { 1: ['meaning', 'form'], 3: ['meaning'] } } }), caTrang: true, buoc: vao }),
            c('w-xem-vl', { ai: undefined, bai: () => b32({ man: 'cham', nop: [0], tl, vl: { 3201: { 1: ['meaning', 'form'], 3: ['meaning'] } } }), caTrang: true, buoc: async (p) => { await vao(p); await p.getByRole('button', { name: /^Xem kết quả/ }).click(); await p.getByRole('heading', { name: 'Kết quả' }).waitFor({ timeout: 20000 }); await p.getByRole('button', { name: 'Xem lại bài làm' }).click(); await p.waitForTimeout(1500); } }),
        ];
    }),
    // Đề 33 (bốn phần thi chung một đồng hồ, bài nghe một đoạn) và đề 34 (đề luyện Viết A1, không có ngưỡng đạt): trang bìa và tấm đầu phần thi
    ...[['hep'], ['dien-thoai'], ['dien-thoai', true], ['may-tinh'], ['may-tinh', true]].flatMap(([co, toi], i) => {
        const vao = async (p) => { await p.getByRole('button', { name: /^(Bắt đầu thi|Làm tiếp)/ }).click(); await p.waitForTimeout(900); };
        return [
            { ten: `thi-${i}y-bia-chung-${co}`, co, toi, ai: true, d: '/de-luyen/33', caTrang: true },
            { ten: `thi-${i}y2-vao-chung-${co}`, co, toi, ai: true, d: '/de-luyen/33', buoc: vao },
            { ten: `thi-${i}z-bia-viet-${co}`, co, toi, ai: true, d: '/de-luyen/34', caTrang: true },
        ];
    }),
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
    // ub = bước Bài tập: đang làm, đã trả lời sai; z = làm bài riêng, câu chọn đáp án sau khi trả lời
    ...[['hep'], ['dien-thoai'], ['may-tinh'], ['dien-thoai', true]].flatMap(([co, toi], i) => [
        { ten: `ub${i}a-lam-${co}`, co, toi, ai: true, bt: 'co-bo', d: '/khoa-hoc/K05/S02/hoc?b=5&lam=1' },
        { ten: `ub${i}b-buoc-${co}`, co, toi, ai: true, bt: 'co-bo', d: '/khoa-hoc/K05/S02/hoc?b=5' },
        { ten: `z${i}-chon-${co}`, co, toi, d: '/bai-tap/lam?bo=x&thu-tu=1&n=20', buoc: async (p) => { for (const x of [1, 2]) { await p.getByRole('textbox').fill('x'); await p.getByRole('textbox').press('Enter'); await p.waitForTimeout(300); await p.keyboard.press('Enter'); await p.waitForTimeout(400); } await p.getByRole('button', { name: /Die$/ }).click(); await p.waitForTimeout(500); } },
    ]),
    ...[1, 2, 3, 5].map((b) => ({ ten: `uu-buoc-${b}`, co: 'dien-thoai', ai: true, d: `/khoa-hoc/K05/S02/hoc?b=${b}` })),
    // n = nghe: lời thoại, chép chính tả, nghe hiểu, bước Hội thoại của trình học (đợt 27e)
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) => {
        const cau2 = async (p) => { await p.getByRole('button', { name: 'Nghe từ câu 2' }).click(); await p.waitForTimeout(800); };
        const ve = encodeURIComponent('/khoa-hoc/K05/S02/hoc?b=3');
        return [
            { ten: `n${i}a-loi-thoai-${co}`, co, toi, ai: true, d: `/nghe/5/loi-thoai?ve=${ve}`, buoc: cau2 },
            { ten: `n${i}b-chep-${co}`, co, toi, ai: true, d: `/nghe/5?ve=${ve}`, caTrang: true },
            { ten: `n${i}c-hieu-${co}`, co, toi, ai: true, d: `/nghe/5/cau-hoi?ve=${ve}` },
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
    // r = Tra từ, q = Sổ tay và Bộ thẻ, f = phiên học thẻ (đợt 27i)
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) => [
        { ten: `r${i}a-lich-su-${co}`, co, toi, ai: true, d: '/tra-tu' },
        { ten: `r${i}b-ket-qua-${co}`, co, toi, ai: true, d: '/tra-tu?q=tisch', caTrang: true },
        { ten: `r${i}c-khong-co-${co}`, co, toi, ai: true, d: '/tra-tu?q=tihsc' },
        { ten: `q${i}a-so-tay-${co}`, co, toi, ai: true, d: '/so-tay', caTrang: true },
        { ten: `q${i}b-cau-sai-${co}`, co, toi, ai: true, d: '/so-tay?loc=cau-sai', caTrang: true },
        { ten: `q${i}c-bo-the-${co}`, co, toi, ai: true, d: '/bo-the' },
        { ten: `q${i}d-mot-bo-${co}`, co, toi, ai: true, d: '/bo-the/7', caTrang: true },
        { ten: `f${i}a-truoc-${co}`, co, toi, ai: true, d: '/hoc' },
        { ten: `f${i}b-sau-${co}`, co, toi, ai: true, d: '/hoc', buoc: async (p) => { await p.keyboard.press('Space'); await p.waitForTimeout(600); } },
        { ten: `f${i}c-anh-${co}`, co, toi, ai: true, d: '/hoc', buoc: async (p) => { await p.keyboard.press('Space'); await p.keyboard.press('3'); await p.waitForTimeout(400); await p.keyboard.press('Space'); await p.waitForTimeout(600); } },
        { ten: `f${i}d-tu-dai-${co}`, co, toi, ai: true, d: '/hoc', buoc: async (p) => { for (const _ of [1, 2]) { await p.keyboard.press('Space'); await p.waitForTimeout(150); await p.keyboard.press('3'); await p.waitForTimeout(400); } } },
        { ten: `f${i}f-xong-${co}`, co, toi, ai: true, d: '/hoc', buoc: async (p) => { for (let n = 0; n < 8 && !(await p.getByRole('button', { name: 'Học thêm' }).isVisible()); n++) { await p.keyboard.press('Space'); await p.waitForTimeout(150); await p.keyboard.press('4'); await p.waitForTimeout(400); } await p.waitForTimeout(900); } },
        { ten: `f${i}e-cau-${co}`, co, toi, ai: true, d: '/hoc', buoc: async (p) => { for (const _ of [1, 2, 3]) { await p.keyboard.press('Space'); await p.waitForTimeout(150); await p.keyboard.press('3'); await p.waitForTimeout(400); } await p.keyboard.press('Space'); await p.waitForTimeout(500); } },
    ]),
    // a = màn Ảnh hôm nay, b = phiếu chặng
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) => [
        { ten: `a${i}-anh-${co}`, co, toi, ai: true, d: '/anh-hom-nay', caTrang: true },
        { ten: `a${i}b-anh-6-tu-${co}`, co, toi, ai: true, bt: 'anh-6-tu', d: '/anh-hom-nay', caTrang: true },
        { ten: `b${i}-chang-${co}`, co, toi, ai: true, d: '/hom-nay', buoc: async (p) => { await p.getByRole('button', { name: /^Rừng thông/ }).click(); await p.waitForTimeout(900); } },
    ]),
    // o: các màn chưa có cảnh riêng: viết, nói, chép chính tả, hỏi AI, góp ý, trợ giúp, viết câu, chia động từ, số nhiều
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) =>
        [['a-viet', '/viet/90'], ['b-noi', '/noi/12'], ['c-chep', '/nghe/5'], ['d-hoi-ai', '/hoi-ai'], ['e-tro-chuyen', '/hoi-ai?tab=tro-chuyen'], ['f-gop-y', '/lien-he'], ['g-tro-giup', '/tro-giup'], ['h-viet-cau', '/bai-tap/viet-cau'], ['i-chia', '/bai-tap/chia-dong-tu'], ['k-so-nhieu', '/so-nhieu']].map(([ten, d]) => ({
            ten: `o${i}${ten}-${co}`, co, toi, ai: true, d,
        })),
    ),
    // e: các chế độ luyện khác Flashcard, trước và sau khi trả lời
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) => [
        { ten: `e${i}a-quiz-${co}`, co, toi, ai: true, d: '/hoc?che-do=quiz' },
        { ten: `e${i}b-quiz-sai-${co}`, co, toi, ai: true, d: '/hoc?che-do=quiz', caTrang: true, buoc: async (p) => { await p.getByRole('group', { name: 'Các đáp án' }).getByText('cuộc họp', { exact: true }).click(); await p.waitForTimeout(500); } },
        { ten: `e${i}c-go-${co}`, co, toi, ai: true, d: '/hoc?che-do=typing' },
        { ten: `e${i}d-go-xong-${co}`, co, toi, ai: true, d: '/hoc?che-do=typing', caTrang: true, buoc: async (p) => { await p.getByRole('textbox').fill('das Papier'); await p.getByRole('textbox').press('Enter'); await p.waitForTimeout(500); } },
        { ten: `e${i}e-nghe-${co}`, co, toi, ai: true, d: '/hoc?che-do=listening' },
        { ten: `e${i}f-ghep-${co}`, co, toi, ai: true, d: '/hoc?che-do=match', buoc: async (p) => { await p.getByRole('group').first().getByRole('button').first().click(); await p.waitForTimeout(300); } },
        { ten: `e${i}g-dat-cau-${co}`, co, toi, ai: true, d: '/hoc?che-do=sentence', buoc: async (p) => { await p.getByRole('button', { name: /^Thêm “Das”/ }).click(); await p.waitForTimeout(300); } },
    ]),
    // mg = nghĩa Việt và mẹo giống từ của gói tu-vi (hoàn thiện A1, A2 chặng 3)
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) => {
        const c = (ten, d, them = {}) => ({ ten: `mg${i}${ten}-${co}`, co, toi, ai: true, bt: 'meo-giong', d, ...them });
        const lat = async (p) => { await p.keyboard.press('Space'); await p.waitForTimeout(500); };
        const ke = async (p, n) => { for (let k = 0; k < n; k++) { await p.keyboard.press('Space'); await p.waitForTimeout(150); await p.keyboard.press('3'); await p.waitForTimeout(400); } };
        const latBuoc = async (p) => { await p.getByRole('button', { pressed: false }).first().click(); await p.waitForTimeout(500); };
        return [
            c('a-the', '/hoc', { buoc: lat }), c('b-ngoai-le', '/hoc', { buoc: async (p) => { await ke(p, 1); await lat(p); } }), c('c-tu-dai', '/hoc', { buoc: async (p) => { await ke(p, 2); await lat(p); } }),
            c('d-dong-tu', '/hoc', { buoc: async (p) => { await ke(p, 4); await lat(p); } }), c('e-chi-anh', '/hoc', { buoc: async (p) => { await ke(p, 5); await lat(p); } }),
            c('f-go-sai', '/hoc?che-do=typing', { caTrang: true, buoc: async (p) => { await p.getByRole('textbox').fill('das Hausnummer'); await p.getByRole('textbox').press('Enter'); await p.waitForTimeout(500); } }),
            c('g-quiz', '/hoc?che-do=quiz', { caTrang: true, buoc: async (p) => { await p.getByRole('group', { name: 'Các đáp án' }).getByText('số nhà', { exact: true }).click(); await p.waitForTimeout(500); } }),
            c('h-tu', '/tu/1', { caTrang: true }), c('i-buoc', '/khoa-hoc/K05/S02/hoc?b=2', { buoc: latBuoc }),
        ];
    }),
    { ten: 'qx1-tam-ngung', co: 'dien-thoai', ai: true, d: '/so-tay?loc=tam-ngung' },
    { ten: 'qx2-da-hieu', co: 'dien-thoai', ai: true, d: '/so-tay?loc=cau-sai', buoc: async (p) => { await p.getByRole('button', { name: 'Đã hiểu' }).first().click(); await p.waitForTimeout(500); } },
    { ten: 'qx3-so-tay-trong', co: 'dien-thoai', ai: true, bt: 'trong', d: '/so-tay' },
    { ten: 'qx4-bo-trong', co: 'dien-thoai', ai: true, bt: 'trong', d: '/bo-the' },
    { ten: 'qx5-tao-bo', co: 'dien-thoai', ai: true, d: '/bo-the', buoc: async (p) => { await p.getByRole('button', { name: 'Tạo bộ' }).click(); await p.waitForTimeout(600); } },
    { ten: 'qx6-viet-the', co: 'dien-thoai', ai: true, d: '/bo-the/7', buoc: async (p) => { await p.getByRole('button', { name: 'Viết thẻ mới' }).click(); await p.waitForTimeout(600); } },
    { ten: 'qx6b-viet-the-du', co: 'hep', ai: true, d: '/bo-the/7', buoc: async (p) => { await p.getByRole('button', { name: 'Viết thẻ mới' }).click(); await p.getByRole('button', { name: /^Thêm dạng từ/ }).click(); await p.waitForTimeout(600); } },
    { ten: 'qx6c-viet-the', co: 'may-tinh', toi: true, ai: true, d: '/bo-the/7', buoc: async (p) => { await p.getByRole('button', { name: 'Viết thẻ mới' }).click(); await p.waitForTimeout(600); } },
    { ten: 'qx7-viec', co: 'dien-thoai', ai: true, d: '/bo-the/7', buoc: async (p) => { await p.getByRole('button', { name: 'Thêm lựa chọn' }).click(); await p.waitForTimeout(600); } },
    { ten: 'qx8-xoa-bo', co: 'dien-thoai', ai: true, d: '/bo-the/7', buoc: async (p) => { await p.getByRole('button', { name: 'Thêm lựa chọn' }).click(); await p.getByRole('button', { name: 'Xoá bộ' }).click(); await p.waitForTimeout(600); } },
    { ten: 'qx9-hoi-the', co: 'dien-thoai', ai: true, d: '/bo-the/7', caTrang: true, buoc: async (p) => { await p.getByRole('button', { name: 'Bỏ “die Brezel” khỏi bộ' }).click(); await p.waitForTimeout(400); } },
    { ten: 'rx1-trong', co: 'dien-thoai', ai: true, bt: 'trong', d: '/tra-tu' },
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
    // ga = lời giải thích AI trong tab Nghĩa và ví dụ (26/12): a mời bấm, b đang viết, c vừa viết xong, d đã có sẵn, e có sẵn (cả trang)
    ...[['hep'], ['dien-thoai'], ['may-tinh-bang'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) => {
        const bam = async (p) => { await p.getByRole('button', { name: /^(Giải thích từ này|Explain this word)/ }).click(); };
        const treo = async (p) => { await p.evaluate(() => { const goc = window.fetch; window.fetch = (u, x) => (String(u).includes('/ai/giai-thich-tu') ? new Promise(() => {}) : goc(u, x)); }); await bam(p); await p.waitForTimeout(700); };
        const c = (ten, them = {}) => ({ ten: `ga${i}${ten}-${co}${toi ? '-toi' : ''}`, co, toi, ai: true, bt: 'moi-giai-thich', d: '/tu/2', ...them });
        return [
            c('a-moi', { caTrang: true }), c('b-dang', { buoc: treo }), c('c-xong', { buoc: async (p) => { await bam(p); await p.waitForTimeout(900); } }),
            c('d-san', { bt: 'da-giai-thich' }), c('e-san-ca', { bt: 'da-giai-thich', caTrang: true }),
            c('f-cuon', { bt: 'da-giai-thich', buoc: async (p) => { await p.evaluate(() => window.scrollTo(0, 1e6)); await p.waitForTimeout(300); } }),
        ];
    }),
    // gc = thẻ die Eltern của ảnh người dùng gửi 26/12, giao diện tiếng Anh: a chưa bấm, b vừa bấm xong, c đã có sẵn (cả trang), d đã có sẵn, cuộn xuống cuối
    ...[['dien-thoai'], ['may-tinh'], ['dien-thoai', true], ['may-tinh', true]].flatMap(([co, toi], i) => {
        const bam = async (p) => { await p.getByRole('button', { name: /^Explain this word/ }).click(); await p.waitForTimeout(900); };
        const cuoi = async (p) => { await p.evaluate(() => window.scrollTo(0, 1e6)); await p.waitForTimeout(300); };
        const c = (ten, them = {}) => ({ ten: `gc${i}${ten}-${co}${toi ? '-toi' : ''}`, co, toi, ai: true, tieng: 'en', bt: 'eltern', d: '/tu/1', ...them });
        return [
            c('a-moi', { buoc: cuoi }), c('b-xong', { buoc: bam }), c('c-san', { bt: 'eltern-co', caTrang: true }), c('d-cuon', { bt: 'eltern-co', buoc: cuoi }),
        ];
    }),
    // gb = các trạng thái khác của lời giải thích: sắp hết lượt, hết lượt (bấm thì báo), cổng AI trong phiếu, báo lỗi, bản đã duyệt, ít nội dung, phiên học
    ...[['dien-thoai'], ['may-tinh'], ['hep', true]].flatMap(([co, toi], i) => {
        const bam = async (p) => { await p.getByRole('button', { name: /^Giải thích từ này/ }).click(); await p.waitForTimeout(700); };
        const cuon = async (p) => { await p.getByRole('button', { name: /^Giải thích từ này/ }).scrollIntoViewIfNeeded(); await p.mouse.wheel(0, 400); await p.waitForTimeout(400); };
        const c = (ten, them = {}) => ({ ten: `gb${i}${ten}-${co}${toi ? '-toi' : ''}`, co, toi, ai: true, d: '/tu/1', ...them });
        return [
            c('a-sap-het', { bt: 'sap-het', buoc: cuon }), c('b-het', { bt: 'het-luot-ai', buoc: async (p) => { await p.evaluate(() => { const goc = window.fetch; window.fetch = (u, x) => (String(u).includes('/ai/giai-thich-tu') ? Promise.resolve(new Response(JSON.stringify({ code: 'ai_het_luot', message: 'Bạn đã dùng hết lượt AI hôm nay.', reset_at: 1764262800, limit: 5 }), { status: 429 })) : goc(u, x)); }); await bam(p); await p.mouse.wheel(0, 400); } }),
            c('c-cong', { bt: 'khach-ai', buoc: bam }), c('d-bao-loi', { bt: 'da-giai-thich', buoc: async (p) => { await p.getByRole('button', { name: 'Báo lỗi' }).click(); await p.waitForTimeout(500); } }),
            c('e-duyet', { bt: 'da-duyet', caTrang: true }), c('f-it', { bt: 'da-giai-thich', d: '/tu/5', caTrang: true }), c('g-tu-viet', { d: '/tu/6', caTrang: true }),
            c('h-phien', { bt: 'phien-giai-thich', d: '/hoc?che-do=flashcard', buoc: async (p) => { await p.getByRole('button', { name: /Lật thẻ/ }).click(); await p.waitForTimeout(500); await bam(p); }, caTrang: true }),
            c('i-phien-chua', { bt: 'phien-giai-thich', d: '/hoc?che-do=flashcard', buoc: async (p) => { await p.getByRole('button', { name: /Lật thẻ/ }).click(); await p.waitForTimeout(500); }, caTrang: true }),
        ];
    }),
    { ten: 'k-lua-sang', co: 'dien-thoai', ai: true, d: '/hom-nay', buoc: async (p) => { await p.getByRole('button', { name: /^Chuỗi/ }).click(); await p.waitForTimeout(500); } },
    { ten: 'k-lua-chua', co: 'dien-thoai', ai: true, bt: 'chua-hoc', d: '/chu-de', buoc: async (p) => { await p.getByRole('button', { name: /^Chuỗi/ }).click(); await p.waitForTimeout(500); } },
    { ten: 'k-lua-0', co: 'dien-thoai', ai: true, bt: 'chuoi-0', toi: true, d: '/hom-nay', buoc: async (p) => { await p.getByRole('button', { name: /^Chuỗi/ }).click(); await p.waitForTimeout(500); } },
    { ten: 'k-che-do', co: 'dien-thoai', ai: true, d: '/hom-nay', buoc: async (p) => { await p.getByRole('button', { name: /^Chế độ học/ }).click(); await p.waitForTimeout(500); } },
    { ten: 'k-lua-may-tinh', co: 'may-tinh', ai: true, d: '/hom-nay', buoc: async (p) => { await p.getByRole('button', { name: /^Chuỗi/ }).click(); await p.waitForTimeout(500); } },
];

/** Bài thi đang làm dở của đề 30 (hình của lib/thi/trangThai BaiThi). */
function bai(them) {
    return { v: 1, de: 30, luot: 300, man: 'lam', mo: 0, pi: 0, tl: {}, nghe: {}, het: {}, hetDe: null, nop: [], choGui: [], kq: {}, ghi: {}, chu: {}, song: {}, noiXong: [], im: [], ai: {}, tc: {}, vl: {}, ci: 0, boNghe: false, bao5: [], ...them };
}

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
    if (c.bai) await p.addInitScript(([k, v]) => localStorage.setItem(k, v), [`lb.thi.${c.bai().de}`, JSON.stringify(c.bai())]);
    // Tiếng và cỡ chữ: theo cảnh, không có thì theo biến môi trường TIENG=en, CHU=1.125 (chụp lại cả loạt cảnh bằng tiếng Anh, chữ lớn)
    const tieng = (c) => c.tieng ?? process.env.TIENG;
    const coChu = (c) => c.chu ?? process.env.CHU;
    await p.goto(`http://127.0.0.1:5199/tools/xem-thu/index.html?d=${encodeURIComponent(c.d)}${c.toi ? '&toi=1' : ''}${c.ai ? '&ai=1' : ''}${c.bt ? `&bt=${c.bt}` : ''}${tieng(c) ? `&tieng=${tieng(c)}` : ''}${coChu(c) ? `&co=${coChu(c)}` : ''}`);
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
    // Phòng thi: nút dính đáy không làm trang tràn ngang nhưng vẫn có thể bị cắt ở mép máy hẹp
    const cat = await p.evaluate(() => [...document.querySelectorAll('[data-phong-thi] button, [data-phong-thi] [role=timer]')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > window.innerWidth + 0.5 || r.left < -0.5); }).map((e) => (e.textContent ?? '').trim().slice(0, 30)));
    if (cat.length > 0) console.log(`BỊ CẮT ${c.ten}: ${cat.join(' | ')}`);
    await p.screenshot({ path: `${RA}/${c.ten}.png`, fullPage: !!c.caTrang });
    // Đóng từng cảnh: để mở thì vài chục cảnh ăn hết bộ nhớ của máy
    await p.context().close();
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
