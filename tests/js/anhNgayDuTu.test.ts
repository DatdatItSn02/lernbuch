// @vitest-environment node
// Ảnh mỗi ngày phải hợp với khung của nó. Ở đầu màn Hôm nay trên máy tính, ảnh phủ hết bề ngang và chỉ thấy một dải ngang (37% tới một
// nửa chiều cao ảnh). Ba điều phải giữ (người dùng 26/12/2026):
// 1. "ảnh không phù hợp với tỉ lệ của khung, những yếu tố chính trong bức ảnh bị cắt mất": ảnh nào cũng ghi `keep`, dải [y trên, y
//    dưới] (phần trăm chiều cao ảnh) chứa trọn phần chính của ảnh, và dải đó không bao giờ bị cắt. Ảnh có phần chính cao hơn khung thì
//    không dùng được: chọn ảnh khác, không phải nới số;
// 2. "ảnh vẫn không hiển thị đủ 3 từ trong hình": mọi từ của ảnh đều có nhãn, nhãn đứng ở vật của nó;
// 3. nhãn không che nhân vật của ảnh (mặt trời, con thuyền, một người: từ có `label`), kể cả khi ảnh thu nhỏ trên điện thoại.
// Test này chạy đúng hàm đặt ảnh và đặt nhãn của app (`datNhan`) trên file dữ liệu thật: thêm hay sửa ảnh mà hỏng một trong ba điều ở
// một bề ngang nào đó thì test đỏ, kèm tên ảnh, bề ngang và chỗ hỏng.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOP_KHUNG_NGANG, datNhan, diemTrongKhung } from '../../resources/js/app/lib/anhNgay';

/** x, y: tâm của vật; label: khi vật là nhân vật của ảnh, chỗ đứng của mép nhãn gần vật (không có: nhãn đứng ngay trên vật). */
type Tu = { front: string; vi: string; en: string; x: number; y: number; label?: [number, number]; main?: boolean };
type Anh = { code: string; focus: [number, number]; keep?: [number, number]; words: Tu[]; status?: string };
type Khung = { rong: number; cao: number };

const doc = (p: string) => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8'));
const DS = (doc('database/data/anh-ngay.json') as Anh[]).filter((a) => a.status !== 'off');
/** Cỡ ảnh (rộng, cao) lấy từ kich-co.json của workflow soat-anh: cỡ của bản tải về rộng 960px, ở đây chỉ cần tỉ lệ. */
const KICH_CO = doc('database/data/anh-ngay-kich-co.json') as Record<string, [number, number]>;
/** Ảnh đã có cỡ thật: ảnh thiếu cỡ do ca đầu tiên báo, các ca sau bỏ qua nó để lỗi không lặp lại ba lần. */
const CO_CO = DS.filter((a) => KICH_CO[a.code]);

/** Chiều cao dải ảnh ở đầu màn Hôm nay, đúng công thức của `LOP_KHUNG_NGANG` (từ md): clamp(17.5rem, 31vw, max(26.25rem, min(25vw, 60vh))). */
const caoDai = (vw: number, vh: number) => Math.min(Math.max(420, Math.min(0.25 * vw, 0.6 * vh)), Math.max(280, 0.31 * vw));

/** Mọi bề ngang máy tính cách nhau 32px, thêm các cỡ màn hay gặp và các cỡ đó trừ thanh cuộn 15px; cửa sổ cao một nửa bề ngang. */
const KHUNG_MAY_TINH: Khung[] = (() => {
    const rong = new Set<number>([903, 980, 1280, 1355, 1366, 1440, 1512, 1536, 1680, 1920, 2560]);
    for (let w = 768; w <= 2560; w += 32) rong.add(w);
    for (const w of [...rong]) rong.add(w - 15);
    return [...rong].map((w) => ({ rong: w, cao: caoDai(w, w / 2) }));
})();
/** Màn siêu rộng 21:9 (cửa sổ thấp nên khung dẹt hơn 4:1): chỉ đòi đủ nhãn, phần chính có thể hụt mép. */
const KHUNG_SIEU_RONG: Khung[] = [
    [2560, 950],
    [3440, 1300],
].map(([w, h]) => ({ rong: w, cao: caoDai(w, h) }));
/** Dưới md: khung 16:10. */
const KHUNG_DIEN_THOAI: Khung[] = [320, 360, 390, 430, 600, 767].map((w) => ({ rong: w, cao: w / 1.6 }));

/** Bề rộng nhãn (px), ước lượng dư một chút so với nhãn thật: chấm và lề 46, chữ Đức đậm 8,2 mỗi ký tự, nghĩa 7 mỗi ký tự. */
const rongNhan = (front: string, nghia: string) => 46 + 8.2 * front.length + 7 * nghia.length;
/** Nhãn chỉ có chữ Đức (màn Ảnh hôm nay trên điện thoại). */
const rongNhanGon = (front: string) => 34 + 8.2 * front.length;

/** Đặt ảnh và nhãn như app. cat: ảnh phủ khung và bị cắt (đầu màn Hôm nay); rong: bề rộng nhãn của từng từ, 0 là không hiện. */
const dat = (a: Anh, k: Khung, cat: boolean, rong: (t: Tu) => number) =>
    datNhan(
        k,
        KICH_CO[a.code][0] / KICH_CO[a.code][1],
        { x: a.focus[0], y: a.focus[1] },
        a.words.map((t) => ({ x: t.x, y: t.y, label: t.label ? { x: t.label[0], y: t.label[1] } : null, main: t.main === true })),
        a.words.map((t) => ({ w: Math.min(rong(t), k.rong - 20), h: 44 })),
        cat,
    );

/** Phần nhìn thấy của ảnh ở đầu màn Hôm nay: [y trên, y dưới], phần trăm chiều cao ảnh. */
function dayThay(a: Anh, k: Khung): [number, number] {
    const cao = Math.max(k.cao, (k.rong * KICH_CO[a.code][1]) / KICH_CO[a.code][0]);
    const tren = ((cao - k.cao) * dat(a, k, true, (t) => rongNhan(t.front, t.vi)).anh.y) / 100;
    return [(tren / cao) * 100, ((tren + k.cao) / cao) * 100];
}

/**
 * Chỗ hỏng của các nhãn trong một khung: nhãn thiếu, nhãn xa vật của nó, nhãn che nhân vật của ảnh (phần trong nửa khoảng từ tâm nhân
 * vật tới mép nhãn của nó). Ảnh nguyên khung trên điện thoại (`cat` là false) thì nhãn đứng trên vật được nhích tới 72px: ba nhãn chen
 * nhau trên ảnh rộng 320px, danh sách từ nằm ngay dưới ảnh.
 */
function loiNhan(a: Anh, k: Khung, cat: boolean, rong: (t: Tu) => number): string[] {
    const tiLe = KICH_CO[a.code][0] / KICH_CO[a.code][1];
    const kq = dat(a, k, cat, rong);
    const W = Math.max(k.rong, k.cao * tiLe);
    const vat = a.words.map((t) => {
        const cach = t.label ? Math.max((Math.abs(t.label[0] - t.x) * W) / 100, (Math.abs(t.label[1] - t.y) * W) / tiLe / 100) : 0;
        return { ...diemTrongKhung(k, tiLe, kq.anh, t), cach, co: t.label !== undefined };
    });
    return a.words.flatMap((t, i) => {
        const w = Math.min(rong(t), k.rong - 20);
        if (w === 0) return [];
        const c = kq.cho[i];
        if (c === null) return [`thiếu ${t.front}`];
        // Khoảng hở giữa nhãn và một điểm, theo từng chiều (âm: điểm nằm trong bề của nhãn)
        const ho = (p: { x: number; y: number }) => [Math.abs(c.x - p.x) - w / 2, Math.abs(c.y - p.y) - 22];
        const loi: string[] = [];
        const [hx, hy] = ho(vat[i]);
        // Cạnh vật: mép nhãn cách tâm vật như đã đặt, thêm tối đa 16px; trên vật: phủ lên tâm vật, lệch tối đa 12px
        const toiDa = vat[i].co ? vat[i].cach + 17 : cat ? 12 : 72;
        if (hx > toiDa || hy > toiDa) loi.push(`${t.front} xa vật`);
        for (const [j, v] of vat.entries()) {
            const [x, y] = ho(v);
            if (v.co && x < v.cach / 2 && y < v.cach / 2) loi.push(`${t.front} che ${a.words[j].front}`);
        }
        return loi;
    });
}

describe('ảnh mỗi ngày: phần chính của ảnh không bị cắt, mọi từ đều hiện được', () => {
    it('ảnh nào cũng có cỡ thật trong database/data/anh-ngay-kich-co.json (chép từ kich-co.json của workflow soat-anh)', () => {
        expect(DS.filter((a) => !KICH_CO[a.code]).map((a) => a.code)).toEqual([]);
    });

    it('dữ liệu hợp lệ: mã không trùng, 1 tới 3 từ, đúng một từ chính, vật và nhãn không sát mép ảnh (dễ bị cắt), có dải phần chính chứa mọi vật', () => {
        expect(new Set(DS.map((a) => a.code)).size).toBe(DS.length);
        expect(DS.filter((a) => !(a.keep && a.keep.length === 2 && a.keep[0] >= 0 && a.keep[0] < a.keep[1] && a.keep[1] <= 100)).map((a) => a.code)).toEqual([]);
        expect(DS.filter((a) => a.words.length < 1 || a.words.length > 3 || a.words.filter((t) => t.main === true).length !== 1).map((a) => a.code)).toEqual([]);
        const sai = CO_CO.flatMap((a) => {
            const [tren, duoi] = a.keep ?? [0, 100];
            const tiLe = KICH_CO[a.code][0] / KICH_CO[a.code][1];
            const nguyen = (v: number, nho: number, lon: number) => Number.isInteger(v) && v >= nho && v <= lon;
            return a.words
                .filter((t) => {
                    if (!nguyen(t.x, 5, 95) || t.y < tren - 0.5 || t.y > duoi + 0.5) return true;
                    if (!t.label) return !nguyen(t.x, 10, 90) || !nguyen(t.y, 10, 90);
                    // Mép nhãn cách tâm nhân vật từ 1% tới 20% bề ngang ảnh (gần hơn thì nhãn che vật, xa hơn thì không biết là nhãn của vật nào)
                    const cach = Math.max(Math.abs(t.label[0] - t.x), Math.abs(t.label[1] - t.y) / tiLe);
                    return !nguyen(t.label[0], 5, 95) || !nguyen(t.label[1], 5, 95) || cach < 1 || cach > 20;
                })
                .map((t) => `${a.code}: ${t.front}`);
        });
        expect(sai).toEqual([]);
    });

    it('đầu màn Hôm nay: dải phần chính (keep) của mọi ảnh nằm trọn trong khung, máy tính từ 753px tới 2560px và điện thoại', () => {
        // `caoDai` ở trên chép công thức này: đổi chiều cao khung thì đổi cả hai
        expect(LOP_KHUNG_NGANG).toContain('md:h-[clamp(17.5rem,31vw,max(26.25rem,min(25vw,60vh)))]');
        const loi: string[] = [];
        for (const a of CO_CO) {
            for (const k of [...KHUNG_MAY_TINH, ...KHUNG_DIEN_THOAI]) {
                const [tren, duoi] = dayThay(a, k);
                const [t, d] = a.keep ?? [0, 100];
                // Lệch chưa tới nửa phần trăm chiều cao ảnh (chừng 5px) thì mắt không thấy
                if (t < tren - 0.5 || d > duoi + 0.5) loi.push(`${a.code} ở ${k.rong}px: phần chính ${t} tới ${d}%, khung thấy ${tren.toFixed(1)} tới ${duoi.toFixed(1)}%`);
            }
        }
        // Sửa: dời focus y (thường là giữa dải chính) hoặc dời từ đang kéo khung lệch đi; phần chính cao hơn 37% ảnh 3:2 thì đổi ảnh
        expect(loi.slice(0, 12)).toEqual([]);
    });

    it('đầu màn Hôm nay (ảnh phủ ngang, bị cắt trên dưới): máy tính từ 753px tới 3440px đủ mọi nhãn, điện thoại có nhãn của từ chính, không nhãn nào che nhân vật của ảnh', () => {
        const loi: string[] = [];
        for (const a of CO_CO) {
            for (const k of [...KHUNG_MAY_TINH, ...KHUNG_SIEU_RONG]) {
                for (const tieng of ['vi', 'en'] as const) {
                    const hong = loiNhan(a, k, true, (t) => rongNhan(t.front, t[tieng]));
                    if (hong.length > 0) loi.push(`${a.code} ở ${k.rong}px (${tieng}): ${hong.join(', ')}`);
                }
            }
            for (const k of KHUNG_DIEN_THOAI) {
                for (const tieng of ['vi', 'en'] as const) {
                    const hong = loiNhan(a, k, true, (t) => (t.main ? rongNhan(t.front, t[tieng]) : 0));
                    if (hong.length > 0) loi.push(`${a.code} ở ${k.rong}px (${tieng}): ${hong.join(', ')}`);
                }
            }
        }
        // Sửa: đặt các nhãn của ảnh gọn trong một dải ngang (ảnh 3:2: cao nhất 27% chiều cao ảnh, ảnh 4:3: 24%), hai nhãn gần nhau theo
        // bề ngang thì lệch nhau theo chiều dọc ít nhất 11%; nhãn che nhân vật thì đổi phía của `label` hoặc đổi từ chính (điện thoại
        // chỉ hiện nhãn của từ chính). Xem tờ soát của workflow soat-anh
        expect(loi.slice(0, 12)).toEqual([]);
    });

    it('màn Ảnh hôm nay (ảnh nguyên khung): điện thoại từ 360px (ảnh rộng 320px) và máy tính (620px) đủ mọi nhãn, không nhãn nào che nhân vật của ảnh', () => {
        const loi: string[] = [];
        for (const a of CO_CO) {
            const tiLe = KICH_CO[a.code][0] / KICH_CO[a.code][1];
            for (const w of [320, 335, 350, 372, 390, 580, 620]) {
                for (const tieng of ['vi', 'en'] as const) {
                    const hong = loiNhan(a, { rong: w, cao: w / tiLe }, false, (t) => (w < 580 ? rongNhanGon(t.front) : rongNhan(t.front, t[tieng])));
                    if (hong.length > 0) loi.push(`${a.code} ở ${w}px (${tieng}): ${hong.join(', ')}`);
                }
            }
        }
        expect(loi.slice(0, 12)).toEqual([]);
    });
});
