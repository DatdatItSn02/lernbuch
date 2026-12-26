// Danh sách chữ cần tạo file giọng Lernbuch (docs/viec-giong-lernbuch.md): đọc nội dung máy chủ xuất (php artisan app:giong-xuat), đổi thành
// đúng những chữ mà app cho nghe bằng chính các hàm của app (resources/js/app/lib/gomGiong.ts), mỗi chữ mỗi giọng một dòng.
//   node tools/giong/gom.mjs noi-dung.jsonl > can.jsonl          mỗi dòng {"giong": "st3-f4", "chu": "...", "ma": "<sha1>"}
//   node tools/giong/gom.mjs noi-dung.jsonl --da-co=co.txt       bỏ những file đã có (co.txt: mỗi dòng một mã hay một đường dẫn .mp3)
//   … --lam-lai='Toast|Verben'                                   chữ khớp mẫu này thì tạo lại dù đã có (vừa sửa cách đọc của từ đó)
//   … --het=het.jsonl                                            ghi thêm danh sách đủ, kể cả chữ đã có file (để dựng kho từ, tu_ghep.py)
import { createReadStream, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const goc = fileURLToPath(new URL('../../', import.meta.url));
const vao = process.argv.slice(2).filter((x) => !x.startsWith('--'));
const daCo = process.argv.find((x) => x.startsWith('--da-co='))?.slice('--da-co='.length);
const lamLai = process.argv.find((x) => x.startsWith('--lam-lai='))?.slice('--lam-lai='.length);
const het = process.argv.find((x) => x.startsWith('--het='))?.slice('--het='.length);
const mauLamLai = lamLai ? new RegExp(lamLai, 'u') : null;
if (vao.length === 0) {
    console.error('Dùng: node tools/giong/gom.mjs noi-dung.jsonl [--da-co=co.txt] > can.jsonl');
    process.exit(2);
}

const vite = await createServer({ configFile: false, root: goc, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, watch: null, hmr: false, ws: false }, optimizeDeps: { noDiscovery: true } });
try {
    const { gomGiong } = await vite.ssrLoadModule('/resources/js/app/lib/gomGiong.ts');
    const dong = [];
    for (const f of vao) {
        for await (const d of createInterface({ input: createReadStream(f, 'utf8'), crlfDelay: Infinity })) if (d.trim() !== '') dong.push(JSON.parse(d));
    }
    const co = new Set(daCo ? (readFileSync(daCo, 'utf8').match(/[0-9a-f]{40}/g) ?? []) : []);
    const ds = gomGiong(dong);
    if (het) writeFileSync(het, ds.map((x) => JSON.stringify(x) + '\n').join(''));
    const can = ds.filter((x) => !co.has(x.ma) || mauLamLai?.test(x.chu));
    process.stdout.write(can.map((x) => JSON.stringify(x) + '\n').join(''));

    const theo = {};
    for (const x of ds) {
        const g = (theo[x.giong] ??= { chu: 0, kyTu: 0 });
        g.chu++;
        g.kyTu += x.chu.length;
    }
    console.error(`Nội dung ${dong.length} dòng; ${ds.length} chữ cần file, đã có ${ds.length - can.length}, còn phải tạo ${can.length}`);
    for (const [g, x] of Object.entries(theo).sort((a, b) => b[1].chu - a[1].chu)) console.error(`  ${g}: ${x.chu} chữ, ${x.kyTu} ký tự`);
} finally {
    await vite.close();
}
