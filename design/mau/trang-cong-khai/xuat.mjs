// Xuất trang giới thiệu, ngữ pháp công khai, bảng giá và trang Kỹ năng thành một bản bấm thử không cần máy chủ (docs/viec-trang-cong-khai.md).
//
//   node design/mau/trang-cong-khai/xuat.mjs http://127.0.0.1:8001 /tmp/thu-xem
//
// Cần web đang chạy ở địa chỉ đó (database có nội dung, bật trang công khai) và `npx vite build`. Trang lấy đúng HTML, CSS, script của web;
// thu.js (cùng thư mục này) lo phần máy chủ thường làm: chuyển trang, tìm, mở bài. Thư mục ra không commit.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const [goc, ra] = process.argv.slice(2);
if (!goc || !ra) throw new Error('Thiếu địa chỉ web hoặc thư mục ra');
const day = dirname(fileURLToPath(import.meta.url));
const TIENG = ['en', 'vi'];
/** Chữ tìm có sẵn kết quả trong bản thử; web thật tìm được mọi chữ. */
const TIM = `Dativ, Akkusativ, Genitiv, Nominativ, Kasus, weil, dass, obwohl, wenn, als, damit, um, Perfekt, Präteritum, Plusquamperfekt, Futur, Passiv, Konjunktiv, Imperativ, Modalverben,
können, müssen, haben, sein, werden, möchten, Artikel, der die das, der, die, das, Plural, Adjektiv, Komparativ, Relativsatz, Nebensatz, Präposition, mit, zu, in, nicht, kein, Pronomen, reflexiv, trennbar, Zahlen, Fragen,
mạo từ, giống, các cách, trật tự từ, câu phụ, quá khứ, tính từ, đuôi tính từ, giới từ, bị động, so sánh, phủ định, động từ tách, số nhiều, mệnh lệnh, câu điều kiện, câu hỏi, đại từ, từ nối, tương lai, phản thân, số đếm,
word order, past, past tense, passive, article, articles, case, cases, dative, accusative, genitive, preposition, prepositions, adjective, adjective endings, negation, modal, modal verbs, verb, verbs, separable, reflexive, imperative, comparison, conditional, question, questions, pronoun, pronouns, number, numbers, future, gender, alphabet, time, clause, perfect`
    .split(/[,\n]+/).map((x) => x.trim()).filter(Boolean);
const khongDau = (s) => s.toLowerCase().replaceAll('đ', 'd').replaceAll('ß', 'ss').normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ').trim();

await rm(ra, { recursive: true, force: true });
await mkdir(ra, { recursive: true });
const tep = new Map(); // địa chỉ → tên file trong bản thử
const lay = async (duong, tieng = 'en') => {
    const r = await fetch(new URL(duong, goc), { headers: { cookie: `ngon_ngu=${tieng}` } });
    if (!r.ok) throw new Error(`${duong}: ${r.status}`);
    return r;
};
const chep = async (duong) => {
    const u = new URL(duong, goc);
    if (!tep.has(u.pathname)) {
        const ten = u.pathname.slice(1).replaceAll('/', '-');
        tep.set(u.pathname, ten);
        await writeFile(join(ra, ten), Buffer.from(await (await lay(u.pathname)).arrayBuffer()));
    }
    return tep.get(u.pathname);
};
const thayHet = async (chu, mau, lam) => {
    const cho = [];
    for (const m of chu.matchAll(mau)) cho.push([m[0], await lam(m)]);
    let i = 0;
    return chu.replace(mau, () => cho[i++][1]);
};

/** CSS của web, phông Wix Madefor nhúng thẳng, phông khác bỏ (bản thử chỉ có chữ thường và chữ đậm của giao diện L). */
const css = async (duong, ten) => {
    let c = await (await lay(duong)).text();
    c = await thayHet(c, /@font-face\s*\{[^}]*\}/g, async (m) => {
        const f = m[0].match(/url\(["']?([^"')]+\.woff2)["']?\)/)?.[1];
        if (!f || !f.includes('wix-madefor')) return '';
        const b = Buffer.from(await (await lay(f)).arrayBuffer()).toString('base64');
        return m[0].replace(/src:[^;}]+/, `src:url(data:font/woff2;base64,${b}) format("woff2")`);
    });
    c = await thayHet(c, /url\(["']?(\/[^"')]+)["']?\)/g, async (m) => `url(${await chep(m[1])})`);
    await writeFile(join(ra, ten), c);
    return ten;
};

/** Một trang: đổi địa chỉ ảnh, tiếng, CSS, script về file đi kèm; bỏ srcset (mỗi ảnh một cỡ lớn). */
const trang = async (html, cacCss) => {
    html = html.replace(/<link rel="(?:canonical|alternate|modulepreload|preload|icon|manifest|apple-touch-icon)"[^>]*>/g, '').replace(/<meta (?:property|name)="(?:og:|csrf|description|theme-color)[^>]*>/g, '');
    html = await thayHet(html, /<img [^>]*>/g, async (m) => {
        const s = m[0].match(/srcset="([^"]*)"/)?.[1];
        // Ảnh chặng nhỏ trên màn hình nên lấy bản 800px, ảnh khác lấy bản lớn nhất
        const cac = s?.split(',').map((x) => x.trim().split(' ')).sort((a, b) => parseInt(b[1]) - parseInt(a[1]));
        const lon = cac ? (cac.find((x) => x[0].includes('/img/chang/') && x[1] === '800w') ?? cac[0])[0] : m[0].match(/ src="([^"]*)"/)[1];
        return m[0].replace(/ srcset="[^"]*"/, '').replace(/ sizes="[^"]*"/, '').replace(/ src="[^"]*"/, ` src="${await chep(lon.replaceAll('&amp;', '&'))}"`);
    });
    html = await thayHet(html, /url\((&#039;|')(\/[^&']+)\1\)/g, async (m) => `url(${m[1]}${await chep(m[2])}${m[1]})`);
    html = await thayHet(html, /data-nghe="([^"]*)"/g, async (m) => `data-nghe="${await chep(m[1])}"`);
    html = html.replace(/<link rel="stylesheet"[^>]*>/g, '').replace(/<script[\s\S]*?<\/script>/g, '');
    return html.replace('</head>', `${cacCss.map((c) => `<link rel="stylesheet" href="${c}">`).join('')}</head>`);
};

const tatCa = await (await lay('/build/manifest.json')).json();
const file = (nguon, duoi) => Object.values(tatCa).flatMap((x) => (x.src === nguon ? [x.file, ...(x.css ?? [])] : [])).find((f) => f.endsWith(duoi));
const cacCss = {
    app: await css(`/build/${file('resources/css/app.css', '.css')}`, 'app.css'),
    ck: await css(`/build/${file('resources/css/cong-khai.css', '.css')}`, 'cong-khai.css'),
    tc: await css(`/build/${file('resources/js/trang-chu.ts', '.css')}`, 'trang-chu.css'),
};
await writeFile(join(ra, 'trang-chu.js'), await (await lay(`/build/${file('resources/js/trang-chu.ts', '.js')}`)).text());
const than = (html) => html.match(/<main[^>]*>([\s\S]*)<\/main>/)[1];
const thu = '<script type="module" src="thu.js"></script></body>';

for (const t of TIENG) {
    const gt = await trang(await (await lay(`/${t}`, t)).text(), [cacCss.app, cacCss.tc]);
    await writeFile(join(ra, `gt-${t}.html`), gt.replace('</body>', `<script type="module" src="trang-chu.js"></script>${thu}`));
    const np = await (await lay(`/${t}/grammatik`, t)).text();
    await writeFile(join(ra, `np-${t}.html`), (await trang(np, [cacCss.app, cacCss.ck])).replace('</body>', thu));
    await writeFile(join(ra, `gia-${t}.html`), (await trang(await (await lay(`/${t}/preise`, t)).text(), [cacCss.app, cacCss.ck])).replace('</body>', thu));

    // Kết quả tìm và chủ đề, rồi mọi bài: chỉ phần giữa trang, thu.js đặt vào khi cần
    const kq = {};
    for (const m of np.matchAll(/\?thema=([a-z]+)"/g)) kq[`thema=${m[1]}`] = than(await trang(await (await lay(`/${t}/grammatik?thema=${m[1]}`, t)).text(), []));
    for (const q of TIM) kq[`q=${khongDau(q)}`] ??= than(await trang(await (await lay(`/${t}/grammatik?q=${encodeURIComponent(q)}`, t)).text(), []));
    await writeFile(join(ra, `tim-${t}.json`), JSON.stringify(kq));
    const bai = {};
    let vo = '';
    for (const m of np.matchAll(new RegExp(`/${t}/grammatik/([\\w-]+)"`, 'g'))) {
        if (bai[m[1]]) continue;
        const html = await trang(await (await lay(`/${t}/grammatik/${m[1]}`, t)).text(), [cacCss.app, cacCss.ck]);
        bai[m[1]] = than(html);
        vo ||= html;
    }
    await writeFile(join(ra, `bai-${t}.json`), JSON.stringify(bai));
    await writeFile(join(ra, `bai-${t}.html`), vo.replace(/(<main[^>]*>)[\s\S]*(<\/main>)/, '$1$2').replace('</body>', thu));
    console.log(t, Object.keys(kq).length, 'kết quả tìm,', Object.keys(bai).length, 'bài');
}

// Trang Kỹ năng của app: vẽ thật rồi giữ DOM, bỏ script. Tài khoản khách của web thật có AI nên bật AI ở câu trả lời
const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
const ct = await b.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
await ct.addCookies([{ name: 'ngon_ngu', value: 'en', url: goc }]);
const p = await ct.newPage();
await p.route('**/api/v1/toi', async (r) => {
    const res = await r.fetch();
    const j = await res.json();
    j.data.ai = { ...(j.data.ai ?? {}), state: 'ready' };
    await r.fulfill({ response: res, json: j });
});
await p.goto(`${goc}/app/bai-tap`, { waitUntil: 'networkidle' });
await p.locator('[data-luyen-nhanh] li:nth-child(4)').waitFor();
const app = await p.evaluate(() => {
    document.querySelectorAll('[aria-live], [role="status"]').forEach((e) => e.remove());
    return '<!DOCTYPE html>' + document.documentElement.outerHTML;
});
await b.close();
await writeFile(join(ra, 'kn-en.html'), (await trang(app, [cacCss.app])).replace('</body>', thu));
for (const f of ['thu.js', 'index.html']) await writeFile(join(ra, f), await readFile(join(day, f)));
console.log([...tep.values()].map((x) => basename(x)).join(' '));
