// Đo tải web thật (cổng beta 1.5, việc 15 của người dùng đã đồng ý). Node, không gói ngoài.
//   node tools/cong-beta/do_tai.mjs --goc https://lernbuch.alwaysdata.net [--bac 3x180,6x180,10x120] [--json ra.json]
// Yêu cầu đến đều (không chờ phản hồi trước). Trộn: 40% khung app, 15% trang chủ, còn lại API đọc; API (đọc + ghi) của
// một IP không quá 1,6 yêu cầu mỗi giây vì giới hạn 120 mỗi phút. Cứ 10 giây lập phiên và gửi 5 lượt chấm bằng khách.
// Mọi máy ảo dùng chung một tài khoản khách nên số đo phần ghi xấu hơn thực tế.
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { dauApi, khamPha, moPhien } from './web.mjs';

export const API_TOI_DA = 1.6; // yêu cầu API mỗi giây từ một IP (96 mỗi phút, dưới 120)
export const GHI_MOI_GIAY = 0.6; // 1 lập phiên + 5 lượt chấm mỗi 10 giây
export const NGUONG = { trangP95: 1000, apiP95: 800, loi: 0.01 };

/** Phân vị kiểu thứ hạng gần nhất; mảng rỗng thì null. */
export function phanVi(so, p) {
    if (so.length === 0) return null;
    const xep = [...so].sort((a, b) => a - b);
    const i = Math.min(xep.length - 1, Math.max(0, Math.ceil((p / 100) * xep.length) - 1));
    return xep[i];
}

/** Mốc gửi (ms tính từ đầu bậc) của tocDo yêu cầu mỗi giây trong giay giây, cách đều. */
export function lichDeu(tocDo, giay) {
    const n = Math.round(tocDo * giay);
    return Array.from({ length: n }, (_, i) => Math.round((i * 1000) / tocDo));
}

/** Tỉ lệ yêu cầu chính dành cho API đọc ở một tốc độ: 45% nhưng không vượt phần API còn lại sau phần ghi. */
export function tiLeDoc(tocDo) {
    return Math.min(0.45, Math.max(0, API_TOI_DA - GHI_MOI_GIAY) / tocDo);
}

/** API đọc của G3 (cổng beta) và của G5 (cổng G5: chỉ đọc, không đường ghi, không gọi AI). */
export const DUONG_DOC_G3 = (ids) => ['hom-nay', 'chu-de?bo=vocab', `chu-de/${ids.chuDe}`, `the/${ids.the}`, 'ngu-phap', `ngu-phap/${ids.nguPhap}`, 'so-tay'];
export const DUONG_DOC_G5 = ['lo-trinh', 'nghe', 'doc', 'viet', 'noi', 'de-luyen', 'bo-the'];

/** Chọn loại cho từng mốc theo tỉ lệ, bằng bộ tích luỹ (đều, không ngẫu nhiên). */
export function keHoach(tocDo, soMoc, ids) {
    const doc = tiLeDoc(tocDo);
    const app = (1 - doc) * (40 / 55);
    const duongDoc = [...DUONG_DOC_G3(ids), ...DUONG_DOC_G5];
    const ra = [];
    let tDoc = 0;
    let tApp = 0;
    let iDoc = 0;
    for (let i = 0; i < soMoc; i++) {
        tDoc += doc;
        tApp += app;
        if (tDoc >= 1) {
            tDoc -= 1;
            ra.push({ nhom: 'api-doc', duong: `/api/v1/${duongDoc[iDoc++ % duongDoc.length]}` });
        } else if (tApp >= 1) {
            tApp -= 1;
            ra.push({ nhom: 'trang', duong: '/app/hom-nay' });
        } else {
            ra.push({ nhom: 'trang', duong: '/' });
        }
    }
    return ra;
}

function ulid() {
    const chu = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
    return Array.from({ length: 26 }, (_, i) => (i === 0 ? '0' : chu[Math.floor(Math.random() * 32)])).join('');
}

/**
 * Một bậc. Trả {ten, tocDo, giay, dungSom, ketQua: [{nhom, ms, status}]}.
 * Dừng sớm khi trong cửa sổ cuaSoMs gần nhất có từ 10 kết quả và quá 5% lỗi.
 */
export async function chayBac({ ten, tocDo, giay, goc, hop, ids, layFn = fetch, cuaSoMs = 30000, ghi = true }) {
    const moc = lichDeu(tocDo, giay);
    const viec = keHoach(tocDo, moc.length, ids);
    const ketQua = [];
    const dangCho = new Set();
    const hen = [];
    let dungSom = false;
    const batDau = performance.now();

    const goi = async (nhom, duong, tuyChon = {}) => {
        const t0 = performance.now();
        let status = 0;
        let body = null;
        try {
            const r = await layFn(`${goc}${duong}`, { redirect: 'manual', signal: AbortSignal.timeout(15000), ...tuyChon });
            status = r.status;
            hop.nhan(r.headers);
            body = nhom === 'api-ghi' && r.ok ? await r.json().catch(() => null) : (await r.arrayBuffer().catch(() => null), null);
        } catch {
            status = 0;
        }
        ketQua.push({ nhom, ms: performance.now() - t0, status, luc: performance.now() - batDau });
        return { status, body };
    };

    const theoDoi = (p) => {
        dangCho.add(p);
        p.finally(() => dangCho.delete(p));
    };

    const vongGhi = async () => {
        const phien = await goi('api-ghi', '/api/v1/hoc/phien', { method: 'POST', headers: dauApi(goc, hop, true), body: '{}' });
        const data = phien.body?.data;
        const the = Array.isArray(data?.cards) ? data.cards.map((c) => c.id).filter((x) => typeof x === 'number') : [];
        for (let k = 0; k < 5; k++) {
            const cardId = the[k % Math.max(1, the.length)] ?? ids.the;
            const luot = {
                uid: ulid(),
                card_id: cardId,
                session_id: data?.id ?? null,
                mode: 'flashcard',
                rating: 2,
                reviewed_at_ms: Date.now(),
                duration_ms: 3000,
            };
            await goi('api-ghi', '/api/v1/hoc/luot-cham', { method: 'POST', headers: dauApi(goc, hop, true), body: JSON.stringify({ reviews: [luot] }) });
        }
    };

    await new Promise((xong) => {
        moc.forEach((ms, i) => {
            hen.push(
                setTimeout(() => {
                    if (dungSom) return;
                    const v = viec[i];
                    theoDoi(goi(v.nhom, v.duong, v.nhom === 'api-doc' ? { headers: dauApi(goc, hop) } : {}));
                }, ms),
            );
        });
        if (ghi) {
            for (let ms = 0; ms < giay * 1000; ms += 10000) {
                hen.push(setTimeout(() => !dungSom && theoDoi(vongGhi()), ms + 500));
            }
        }
        const kiem = setInterval(
            () => {
                const bay = performance.now() - batDau;
                const gan = ketQua.filter((k) => k.luc >= bay - cuaSoMs);
                const loi = gan.filter((k) => k.status === 0 || k.status >= 400).length;
                if (gan.length >= 10 && loi / gan.length > 0.05) {
                    dungSom = true;
                    hen.forEach(clearTimeout);
                }
                if (dungSom || bay >= giay * 1000) {
                    clearInterval(kiem);
                    Promise.allSettled([...dangCho]).then(() => xong());
                }
            },
            Math.min(1000, cuaSoMs / 3),
        );
    });

    return { ten, tocDo, giay, dungSom, ketQua };
}

/** Số đo theo nhóm: n, p50, p95, p99 (ms, làm tròn), tỉ lệ lỗi, số 429. */
export function tomTat(ketQua) {
    const nhom = {};
    for (const ten of ['trang', 'api-doc', 'api-ghi']) {
        const ds = ketQua.filter((k) => k.nhom === ten);
        const ms = ds.map((k) => k.ms);
        const loi = ds.filter((k) => k.status === 0 || k.status >= 400).length;
        const tron = (x) => (x === null ? null : Math.round(x));
        nhom[ten] = {
            n: ds.length,
            p50: tron(phanVi(ms, 50)),
            p95: tron(phanVi(ms, 95)),
            p99: tron(phanVi(ms, 99)),
            loi: ds.length ? loi / ds.length : 0,
            so429: ds.filter((k) => k.status === 429).length,
        };
    }
    return nhom;
}

/** Chấm một bậc theo ngưỡng 1.5: trang p95 < 1000, API p95 < 800, lỗi < 1%, không 429. */
export function danhGia(nhom) {
    const tat = Object.values(nhom);
    const n = tat.reduce((s, x) => s + x.n, 0);
    const loi = n ? tat.reduce((s, x) => s + x.loi * x.n, 0) / n : 0;
    const ly = [];
    if (nhom.trang.n && nhom.trang.p95 >= NGUONG.trangP95) ly.push(`trang p95 ${nhom.trang.p95} ms`);
    for (const k of ['api-doc', 'api-ghi']) if (nhom[k].n && nhom[k].p95 >= NGUONG.apiP95) ly.push(`${k} p95 ${nhom[k].p95} ms`);
    if (loi >= NGUONG.loi) ly.push(`lỗi ${(loi * 100).toFixed(1)}%`);
    const so429 = tat.reduce((s, x) => s + x.so429, 0);
    if (so429 > 0) ly.push(`${so429} lần 429`);
    return { dat: ly.length === 0, ly };
}

export function docBac(chuoi) {
    return chuoi.split(',').map((p, i) => {
        const m = /^(\d+(?:\.\d+)?)x(\d+)$/.exec(p.trim());
        if (!m) throw new Error(`bậc không hiểu: ${p} (dạng tốcđộxgiây, vd 3x180)`);
        return { ten: `bậc ${i + 1}`, tocDo: Number(m[1]), giay: Number(m[2]) };
    });
}

function dongNhom(ten, x) {
    return `   ${ten.padEnd(8)} ${String(x.n).padStart(5)} yêu cầu · p50 ${x.p50 ?? '-'} · p95 ${x.p95 ?? '-'} · p99 ${x.p99 ?? '-'} ms · lỗi ${(x.loi * 100).toFixed(1)}% · 429: ${x.so429}`;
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
    const bac = docBac(thamSo.bac ?? '3x180,6x180,10x120');
    const hop = await moPhien(goc);
    const ids = await khamPha(goc, hop);
    console.log(`Đo ${goc}: chủ đề ${ids.chuDe}, thẻ ${ids.the}, bài ${ids.nguPhap}. Ghi chú: mọi lượt ghi vào một tài khoản khách, số ghi xấu hơn thực tế.`);

    const ra = [];
    let datHet = true;
    for (const [i, b] of bac.entries()) {
        const kq = await chayBac({ ...b, goc, hop, ids });
        const nhom = tomTat(kq.ketQua);
        const dg = danhGia(nhom);
        const chiGhiNhan = i >= 2;
        const dat = dg.dat && !kq.dungSom;
        if (!chiGhiNhan && !dat) datHet = false;
        const dau = chiGhiNhan || dat ? '✔' : '✘';
        console.log(
            `${dau} ${b.ten} (${b.tocDo}/giây, ${b.giay} giây)${chiGhiNhan ? ' chỉ ghi nhận' : ''}${kq.dungSom ? ' DỪNG SỚM vì quá 5% lỗi' : ''}${dg.ly.length ? ': ' + dg.ly.join(', ') : ''}`,
        );
        for (const [ten, x] of Object.entries(nhom)) console.log(dongNhom(ten, x));
        ra.push({ ...b, dungSom: kq.dungSom, dat, nhom });
        if (kq.dungSom) break;
    }
    console.log(`KẾT QUẢ đo tải: ${datHet ? 'đạt' : 'chưa đạt'} (bậc 1 và 2)`);
    if (thamSo.json) writeFileSync(thamSo.json, JSON.stringify({ goc, luc: new Date().toISOString(), dat: datHet, bac: ra }, null, 2));
    process.exitCode = datHet ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    main().catch((e) => {
        console.log(`✘ đo tải không chạy được: ${e.message}`);
        process.exitCode = 1;
    });
}
