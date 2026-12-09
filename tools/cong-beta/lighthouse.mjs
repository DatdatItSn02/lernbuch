// Lighthouse điện thoại cho web thật (cổng beta 1.3). Mỗi trang chạy 3 lần cấu hình mặc định, lấy trung vị từng số.
//   node tools/cong-beta/lighthouse.mjs --goc https://lernbuch.alwaysdata.net [--trang /,/dang-nhap] [--json ra.json]
// Lighthouse chạy bằng `npx --yes lighthouse@PHIEN_BAN` (không thêm vào package.json).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { khamPha, khamPhaG5, moPhien } from './web.mjs';

export const PHIEN_BAN = '13.7.0';
export const NGUONG = { P: 90, A: 95, B: 90 };
export const SO_LAN = 3;
export const MAY_CHU_CHAM_MS = 600;

export function trungVi(so) {
    const xep = so.filter((x) => typeof x === 'number' && Number.isFinite(x)).sort((a, b) => a - b);
    if (xep.length === 0) return null;
    const g = Math.floor(xep.length / 2);
    return xep.length % 2 ? xep[g] : (xep[g - 1] + xep[g]) / 2;
}

/** Số cần dùng từ một báo cáo JSON của Lighthouse (điểm 0–100, thời gian ms). */
export function docBaoCao(bc) {
    const diem = (k) => (typeof bc.categories?.[k]?.score === 'number' ? Math.round(bc.categories[k].score * 100) : null);
    const so = (k) => (typeof bc.audits?.[k]?.numericValue === 'number' ? bc.audits[k].numericValue : null);
    return {
        P: diem('performance'),
        A: diem('accessibility'),
        B: diem('best-practices'),
        lcp: so('largest-contentful-paint'),
        tbt: so('total-blocking-time'),
        cls: so('cumulative-layout-shift'),
        mayChu: so('server-response-time'),
        loi: bc.runtimeError?.code ?? null,
    };
}

/** Trung vị từng số qua các lần; mayChuCham: cả các lần đều có phản hồi máy chủ trên 600 ms. */
export function gop(lan) {
    const ra = {};
    for (const k of ['P', 'A', 'B', 'lcp', 'tbt', 'cls', 'mayChu']) ra[k] = trungVi(lan.map((x) => x[k]));
    ra.mayChuCham = lan.length > 0 && lan.every((x) => typeof x.mayChu === 'number' && x.mayChu > MAY_CHU_CHAM_MS);
    ra.loi = lan.map((x) => x.loi).filter(Boolean);
    return ra;
}

export function cham(d) {
    const ly = [];
    for (const k of ['P', 'A', 'B']) if (d[k] === null || d[k] < NGUONG[k]) ly.push(`${k} ${d[k] ?? '?'} < ${NGUONG[k]}`);
    if (d.P !== null && d.P < NGUONG.P) ly.push(d.mayChuCham ? 'do máy chủ (phản hồi > 600 ms cả ba lần)' : 'do app');
    return { dat: ly.length === 0, ly };
}

const so = (x, chia = 1, le = 0) => (x === null ? '?' : (x / chia).toFixed(le).replace('.', ','));

export function dong(trang, d, kq) {
    return `${kq.dat ? '✔' : '✘'} ${trang}: P ${d.P ?? '?'} · A ${d.A ?? '?'} · B ${d.B ?? '?'} · LCP ${so(d.lcp, 1000, 1)} s · TBT ${so(d.tbt)} ms · CLS ${so(d.cls, 1, 2)} · máy chủ ${so(d.mayChu)} ms${kq.dat ? '' : ' (' + kq.ly.join('; ') + ')'}`;
}

export function trangMacDinh(ids) {
    return [
        '/',
        '/dieu-khoan',
        '/app/hom-nay',
        '/app/chu-de',
        `/app/chu-de/${ids.chuDe}`,
        `/app/tu/${ids.the}`,
        '/app/ngu-phap',
        `/app/ngu-phap/${ids.nguPhap}`,
        '/app/hoc',
        '/app/cai-dat',
    ];
}

/**
 * Cổng G5: mười trang của các chức năng G5. Trang chi tiết mà web thật chưa có nội dung thì là {boQua: tên trang} để in một
 * dòng "chưa có nội dung" và không tính là hỏng.
 * @returns {Array<string | {boQua: string}>}
 */
export function trangG5(ids) {
    const chiTiet = (ten, ma) => (ma === null || ma === undefined ? { boQua: `${ten}/<id>` } : `${ten}/${ma}`);
    return [
        '/app/lo-trinh',
        '/app/bai-tap',
        '/app/nghe',
        chiTiet('/app/nghe', ids.nghe),
        '/app/doc',
        chiTiet('/app/doc', ids.doc),
        '/app/viet',
        '/app/noi',
        '/app/de-luyen',
        '/app/bo-the',
    ];
}

/** Cổng mở bán: bảng giá công khai và màn Gói của app. */
export function trangMoBan() {
    return ['/vi/preise', '/app/goi'];
}

function chayMot(url, thuMuc, i) {
    const ra = join(thuMuc, `bc-${i}.json`);
    try {
        execFileSync(
            'npx',
            [
                '--yes',
                `lighthouse@${PHIEN_BAN}`,
                url,
                '--output=json',
                `--output-path=${ra}`,
                '--quiet',
                '--only-categories=performance,accessibility,best-practices',
                '--chrome-flags=--headless=new --no-sandbox',
            ],
            { stdio: ['ignore', 'ignore', 'inherit'], timeout: 180000 },
        );
        return docBaoCao(JSON.parse(readFileSync(ra, 'utf8')));
    } catch (e) {
        return { P: null, A: null, B: null, lcp: null, tbt: null, cls: null, mayChu: null, loi: String(e.message ?? e).slice(0, 120) };
    }
}

async function main() {
    const thamSo = Object.fromEntries(
        process.argv
            .slice(2)
            .join(' ')
            .split('--')
            .filter(Boolean)
            .map((p) => p.trim().split(/\s+/)),
    );
    const goc = (thamSo.goc ?? 'https://lernbuch.alwaysdata.net').replace(/\/$/, '');
    let trang = thamSo.trang ? thamSo.trang.split(',') : null;
    if (trang === null) {
        const hop = await moPhien(goc);
        trang = [...trangMacDinh(await khamPha(goc, hop)), ...trangG5(await khamPhaG5(goc, hop)), ...trangMoBan()];
    }
    const thuMuc = mkdtempSync(join(tmpdir(), 'lh-'));
    const ra = [];
    let dem = 0;
    try {
        for (const t of trang) {
            if (typeof t === 'object') {
                console.log(`– ${t.boQua}: chưa có nội dung trên web thật`);
                ra.push({ trang: t.boQua, bo_qua: true, dat: false, ly: ['chưa có nội dung trên web thật'] });
                continue;
            }
            const lan = Array.from({ length: SO_LAN }, () => chayMot(goc + t, thuMuc, dem++));
            const d = gop(lan);
            const kq = cham(d);
            console.log(dong(t, d, kq));
            ra.push({ trang: t, ...d, dat: kq.dat, ly: kq.ly });
        }
    } finally {
        rmSync(thuMuc, { recursive: true, force: true });
    }
    const dat = ra.filter((x) => x.dat).length;
    const boQua = ra.filter((x) => x.bo_qua).length;
    console.log(`KẾT QUẢ Lighthouse: ${dat}/${ra.length - boQua} trang đạt${boQua ? `, ${boQua} trang chưa có nội dung` : ''} (P ≥ ${NGUONG.P}, A ≥ ${NGUONG.A}, B ≥ ${NGUONG.B}, trung vị ${SO_LAN} lần)`);
    if (thamSo.json) writeFileSync(thamSo.json, JSON.stringify({ goc, luc: new Date().toISOString(), phienBan: PHIEN_BAN, trang: ra }, null, 2));
    process.exitCode = dat === ra.length - boQua ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    main().catch((e) => {
        console.log(`✘ Lighthouse không chạy được: ${e.message}`);
        process.exitCode = 1;
    });
}
