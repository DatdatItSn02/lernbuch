import type { BaiNguPhap } from './baiTap';
import { uocCao } from './hocBai';

export type Phan = { khoi: BaiNguPhap['blocks']; tu: number; /** Có bảng rộng: cần hết bề ngang. */ rong: boolean; /** Ước chiều cao (px) khi đứng nửa màn và khi chiếm cả bề ngang. */ nua: number; ca: number };

const VO_THE = 96;

function caoKhoi(k: BaiNguPhap['blocks'][number]): number {
    if ('x' in k && typeof k.x === 'string') return k.t === 'md' ? uocCao(k.x) : k.t === 'tip' || k.t === 'recap' || k.t === 'note' ? 70 + uocCao(k.x) : uocCao(k.x);
    if (k.t === 'tbl') return 30 + k.rows.length * 46;
    // Ví dụ có bản dịch, cặp khoá, công thức
    return 60 + 27 * Math.ceil(JSON.stringify(k).length / 160);
}

/** Chia các khối của bài theo tiêu đề phần, kèm ước chiều cao. */
export function tachPhan(khoi: BaiNguPhap['blocks']): Phan[] {
    const ra: { khoi: BaiNguPhap['blocks']; tu: number }[] = [];
    let so = 0;
    for (const k of khoi) {
        if (k.t === 'h2' || ra.length === 0) {
            ra.push({ khoi: [], tu: so });
            if (k.t === 'h2') so++;
        }
        ra[ra.length - 1].khoi.push(k);
    }
    return ra.map((g) => {
        const rong = g.khoi.some((k) => (k.t === 'tbl' && k.rows.some((r) => r.length > 4)) || (k.t === 'md' && /^\s*\|(?:[^|\n]*\|){4,}\s*$/m.test(k.x)));
        const cao = g.khoi.filter((k) => k.t !== 'h2').reduce((n, k) => n + caoKhoi(k), 0);
        return { ...g, rong, nua: VO_THE + cao, ca: VO_THE + Math.round(cao * 0.72) };
    });
}

/**
 * Các màn của bài trên máy tính (29/12: "vừa màn hình, không để không gian dư"): mỗi màn nhận nhiều phần liền nhau nhất còn vừa chiều cao `tran`,
 * xếp hai cột cân nhau, hay chồng một cột khi có bảng rộng. Đọc hết cột trái rồi tới cột phải, đúng thứ tự của bài. Phần cao hơn cả màn thì đứng riêng.
 */
export function xepMan(ds: Pick<Phan, 'rong' | 'nua' | 'ca'>[], tran: number): number[][][] {
    const ra: number[][][] = [];
    const day = (a: number, b: number) => Array.from({ length: b - a }, (_, i) => a + i);
    const tong = (a: number, b: number, k: 'nua' | 'ca') => ds.slice(a, b).reduce((n, x) => n + x[k] + 16, -16);
    let i = 0;
    while (i < ds.length) {
        let mot = i + 1;
        while (mot < ds.length && tong(i, mot + 1, 'ca') <= tran) mot++;
        let hai: { den: number; cat: number } | null = null;
        for (let den = i + 2; den <= ds.length && !ds.slice(i, den).some((x) => x.rong); den++) {
            let tot = { cat: i + 1, cao: Infinity };
            for (let cat = i + 1; cat < den; cat++) {
                const cao = Math.max(tong(i, cat, 'nua'), tong(cat, den, 'nua'));
                if (cao < tot.cao) tot = { cat, cao };
            }
            if (tot.cao > tran) break;
            hai = { den, cat: tot.cat };
        }
        if (hai && hai.den >= mot) {
            ra.push([day(i, hai.cat), day(hai.cat, hai.den)]);
            i = hai.den;
        } else {
            ra.push([day(i, mot)]);
            i = mot;
        }
    }
    return ra;
}

/**
 * Bài đọc trên máy tính (30/12): gom các đoạn liền nhau thành trang không cao hơn `tran` (px); đoạn cao hơn cả trang thì đứng riêng. Tiêu đề phụ
 * không nằm trơ ở cuối trang; trang cuối chỉ còn một mẩu ngắn thì nhập vào trang trước khi quá không đáng kể.
 */
export function chiaTrang(cao: number[], tran: number, laDe: boolean[] = [], cach = 16): number[][] {
    const ra: number[][] = [];
    let tong = 0;
    cao.forEach((c, i) => {
        const cuoi = ra[ra.length - 1];
        // Tiêu đề phụ đi cùng đoạn kế
        const can = c + (laDe[i] && i + 1 < cao.length ? cach + Math.min(cao[i + 1], tran / 3) : 0);
        if (cuoi && tong + cach + can <= tran) {
            cuoi.push(i);
            tong += cach + c;
        } else {
            ra.push([i]);
            tong = c;
        }
    });
    if (ra.length > 1) {
        const [a, b] = ra.slice(-2);
        const t = (g: number[]) => g.reduce((n, i) => n + cao[i] + cach, -cach);
        if (t(a) + cach + t(b) <= tran * 1.12) ra.splice(-2, 2, [...a, ...b]);
    }
    return ra;
}
