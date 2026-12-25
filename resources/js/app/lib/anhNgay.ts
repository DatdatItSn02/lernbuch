import type { TheTomTat } from './noiDung';
import { useApi } from './useApi';

/** Ảnh mỗi ngày (GET /api/v1/anh-hom-nay, giao diện L đợt 3, 4): ảnh chung của ngày theo múi giờ người học. */
export type TuAnh = { front: string; meaning: string; x: number; y: number; main: boolean; card: TheTomTat | null };

export type AnhNgay = {
    day: number;
    title: string;
    place: string | null;
    alt: string;
    src: Record<'480' | '960' | '1920', string>;
    width: number;
    height: number;
    focus: { x: number; y: number };
    words: TuAnh[];
};

export const useAnhHomNay = () => useApi<{ data: AnhNgay | null }>('/anh-hom-nay');

/** Các từ có thẻ của ảnh (để học, lưu Sổ tay). */
export const tuCoThe = (a: AnhNgay) => a.words.filter((w): w is TuAnh & { card: TheTomTat } => w.card !== null);

/** Link học các từ có thẻ của ảnh (POST /hoc/phien với cards); null khi không từ nào có thẻ. */
export function duongHocCacTu(a: AnhNgay): string | null {
    const ids = tuCoThe(a).map((w) => w.card.id).slice(0, 3);
    return ids.length === 0 ? null : `/hoc?the=${ids.join(',')}`;
}

export const tuChinh = (a: AnhNgay): TuAnh | undefined => a.words.find((w) => w.main) ?? a.words[0];

/** Khung nhìn thấy của ảnh phủ ngang (px). */
export type KhungAnh = { rong: number; cao: number };
type Diem = { x: number; y: number };

/** Cỡ của ảnh khi phủ kín khung (object-fit: cover): một chiều vừa khít khung, chiều kia dài hơn và bị cắt. */
const coPhu = (k: KhungAnh, tiLe: number) => ({ w: Math.max(k.rong, k.cao * tiLe), h: Math.max(k.cao, k.rong / tiLe) });

/**
 * Điểm (phần trăm trên ảnh gốc) nằm ở đâu trong khung, khi ảnh phủ kín khung (object-fit: cover) và đặt theo `focus`
 * (object-position, phần trăm). Ra ngoài khung thì toạ độ âm hoặc quá cỡ khung.
 */
export function diemTrongKhung(k: KhungAnh, tiLe: number, focus: Diem, diem: Diem): Diem {
    const { w, h } = coPhu(k, tiLe);
    return { x: ((k.rong - w) * focus.x + w * diem.x) / 100, y: ((k.cao - h) * focus.y + h * diem.y) / 100 };
}

const kepGiua = (v: number, nho: number, lon: number) => Math.min(lon, Math.max(nho, v));

/**
 * Lề quanh một vật có nhãn (px trong khung): nửa nhãn (22), khoảng hở với mép khung (10) và một phần của chính vật đó. Soát trên
 * 99 ảnh thật ở khung 980 × 304 (26/12): lề 48 giữ được 181 trên 262 nhãn, lề 64 chỉ 166, mà vật sát mép vẫn không bị che nhãn.
 */
const LE_VAT = 48;

/**
 * Vật có nhãn mà khung không chứa nổi: tâm của nó được đẩy ra ngoài khung, cách mép tới chừng này của chiều dài ảnh (theo chiều bị
 * cắt). Khoảng cố định 72px đủ ở khung 980px, nhưng ở 1280px ảnh hiện to hơn nên lưng ghế của ảnh sương sớm vẫn ló ở mép dưới
 * (26/12). Soát trên 99 ảnh thật: vật bị loại mà tâm còn gần mép hơn mức này giảm từ 29 xuống 9 ở khung 1280, số nhãn hiện không đổi.
 */
const XA_MEP = 0.11;

/**
 * Một chiều của việc cắt ảnh. dai: chiều dài ảnh sau khi phủ (px); khung: chiều dài khung (px); tam: điểm giữ (phần trăm);
 * diem: các vật có nhãn (phần trăm), vật của từ chính đứng đầu. Trả về object-position (phần trăm) của chiều đó.
 */
function catMotChieu(dai: number, khung: number, tam: number, diem: number[], le: number): number {
    const du = dai - khung;
    if (du < 0.5 || diem.length === 0) return tam;
    const px = diem.map((d) => (dai * d) / 100);
    // Cửa sổ nhìn thấy bắt đầu ở s (px tính từ mép ảnh); điểm giữ muốn s = muon
    const muon = (du * tam) / 100;
    const m = Math.min(le, khung * 0.3);
    // Vật của từ chính là nhân vật của ảnh, thường to: lề gấp rưỡi, để mép khung không cắt mất nửa nó chỉ vì muốn chứa thêm một vật phụ
    const lePx = px.map((_, i) => (i === 0 ? Math.min(1.5 * le, khung * 0.3) : m));
    let tot: { n: number; lech: number; nhom: number; thap: number; cao: number } | null = null;
    // Mọi nhóm vật (ảnh có nhiều nhất vài từ): nhóm chứa được trong khung kèm lề, có từ chính, đông nhất; hoà thì gần điểm giữ nhất
    for (let nhom = 1; nhom < 1 << px.length; nhom += 2) {
        const trong = px.map((v, i) => ({ v, le: lePx[i] })).filter((_, i) => nhom & (1 << i));
        const thap = kepGiua(Math.max(...trong.map((x) => x.v + x.le)) - khung, 0, du);
        const cao = kepGiua(Math.min(...trong.map((x) => x.v - x.le)), 0, du);
        if (thap > cao + 0.5) continue;
        const ung = { n: trong.length, lech: Math.abs(kepGiua(muon, thap, cao) - muon), nhom, thap, cao };
        if (tot === null || ung.n > tot.n || (ung.n === tot.n && ung.lech < tot.lech - 0.01)) tot = ung;
    }
    // Khung thấp hơn hai lần lề: không nhóm nào vừa, đưa từ chính vào giữa khung
    if (tot === null) return (kepGiua(px[0] - khung / 2, 0, du) / du) * 100;
    // Vật không chứa nổi: nếu được thì đẩy hẳn ra ngoài khung, để mép khung không cắt ngang nó. Chỉ biết tâm của vật, nên đẩy tâm ra
    // xa mép hết mức còn dời được: tới XA_MEP của chiều dài ảnh (nửa bề cao của một vật cỡ vừa như ghế, tách, giỏ; ảnh hiện càng to
    // thì vật càng to) nhưng không quá một phần tư khung (màn rất rộng: vật nào cũng to, dời thêm chỉ làm lệch bố cục), ít nhất một
    // lề rưỡi; không được một lề rưỡi thì để yên
    const nhom = tot.nhom;
    const xaNhat = Math.max(1.5 * m, Math.min(XA_MEP * dai, khung / 4));
    let khoang: [number, number][] = [[tot.thap, tot.cao]];
    for (const v of px.filter((_, i) => !(nhom & (1 << i)))) {
        const duoc = Math.max(...khoang.map(([a, b]) => Math.max(v - khung - a, b - v)));
        if (duoc < 1.5 * m) continue;
        const xa = Math.min(xaNhat, duoc);
        khoang = khoang.flatMap(([a, b]): [number, number][] => [[a, Math.min(b, v - khung - xa)], [Math.max(a, v + xa), b]]).filter(([a, b]) => a <= b + 1e-6);
    }
    const s = khoang.map(([a, b]) => kepGiua(muon, a, b)).sort((a, b) => Math.abs(a - muon) - Math.abs(b - muon))[0];
    return (s / du) * 100;
}

/**
 * Chỗ đặt ảnh trong khung (object-position, phần trăm) khi ảnh phủ kín khung và bị cắt bớt một chiều. Điểm giữ (`focus`) của ảnh
 * chỉ là gợi ý: phần nhìn thấy dời ít nhất khỏi chỗ điểm giữ muốn, sao cho vật của từ chính và nhiều vật khác nhất nằm trọn trong
 * khung, cách mép khung ít nhất `le` px (vật của từ chính: gấp rưỡi); vật nào không chứa nổi thì, nếu được, nằm hẳn ngoài khung.
 * Nhờ vậy vật có nhãn không bị mép khung cắt ngang và nhãn không bị đẩy lệch khỏi vật (người dùng 25/12: ảnh ở Hôm nay bị lệch
 * trên máy tính, nơi khung dẹt chỉ thấy chừng nửa chiều cao ảnh). Ảnh không có từ: theo điểm giữ.
 */
export function chonChoCat(k: KhungAnh, tiLe: number, focus: Diem, tu: (Diem & { main?: boolean })[], le = LE_VAT): Diem {
    const { w, h } = coPhu(k, tiLe);
    const chinh = tu.find((x) => x.main) ?? tu[0];
    // Từ chính đứng đầu (nhóm nào cũng phải có nó); ảnh thường có ba từ, quá tám thì chỉ xét tám từ đầu
    const ds = chinh ? [chinh, ...tu.filter((x) => x !== chinh)].slice(0, 8) : [];
    return {
        x: catMotChieu(w, k.rong, focus.x, ds.map((x) => x.x), le),
        y: catMotChieu(h, k.cao, focus.y, ds.map((x) => x.y), le),
    };
}

/**
 * Vật (toạ độ px trong khung) nằm sát một mép khung mà ảnh còn tiếp ở ngoài mép đó: mép khung cắt ngang vật, nhãn có đặt cũng phải
 * đẩy khỏi vật. Mép khung trùng mép ảnh thì không tính (vật vốn nằm sát mép ảnh).
 */
export function biMepCat(k: KhungAnh, tiLe: number, viTri: Diem, p: Diem, mep = 32): boolean {
    const { w, h } = coPhu(k, tiLe);
    const x0 = ((k.rong - w) * viTri.x) / 100;
    const y0 = ((k.cao - h) * viTri.y) / 100;
    return (
        (x0 < -0.5 && p.x < mep) || (x0 + w > k.rong + 0.5 && p.x > k.rong - mep) || (y0 < -0.5 && p.y < mep) || (y0 + h > k.cao + 0.5 && p.y > k.cao - mep)
    );
}

/** Nhãn xa vật của nó hơn chừng này (px) thì người học tưởng là của vật khác: ẩn thay vì đặt xa. */
const XA_NHAT = 72;

/**
 * Chỗ đặt từng nhãn (tâm nhãn, px). Vật nằm ngoài khung thì ẩn nhãn (null); vật sát mép thì đẩy nhãn vào cho đủ chữ; hai nhãn chồng
 * nhau thì nhãn sau nhích sang chỗ trống gần nhất (lên, xuống, trái, phải), xa quá thì ẩn. Nhãn đứng trước trong danh sách được ưu
 * tiên. Nhãn rộng 0 là nhãn không hiện.
 */
export function xepNhan(k: KhungAnh, ds: (Diem & { w: number; h: number })[], le = 10, ho = 6): (Diem | null)[] {
    const daDat: (Diem & { w: number; h: number })[] = [];
    return ds.map((n) => {
        if (n.w === 0 || n.x < 0 || n.x > k.rong || n.y < 0 || n.y > k.cao) return null;
        const tren = n.h / 2 + le;
        const duoi = k.cao - n.h / 2 - le;
        if (tren > duoi || n.w + 2 * le > k.rong + 0.5) return null;
        const trai = n.w / 2 + le;
        const phai = Math.max(trai, k.rong - n.w / 2 - le);
        const x0 = kepGiua(n.x, trai, phai);
        const y0 = kepGiua(n.y, tren, duoi);
        const chong = (x: number, y: number) => daDat.some((o) => Math.abs(o.x - x) < (o.w + n.w) / 2 + ho - 0.5 && Math.abs(o.y - y) < (o.h + n.h) / 2 + ho - 0.5);
        const xs = [x0, ...daDat.flatMap((o) => [o.x - (o.w + n.w) / 2 - ho, o.x + (o.w + n.w) / 2 + ho])].filter((x) => x >= trai && x <= phai);
        const ys = [y0, ...daDat.flatMap((o) => [o.y - (o.h + n.h) / 2 - ho, o.y + (o.h + n.h) / 2 + ho])].filter((y) => y >= tren && y <= duoi);
        const cho = xs
            .flatMap((x) => ys.map((y) => ({ x, y, xa: Math.hypot(x - x0, y - y0) })))
            .filter((c) => c.xa <= XA_NHAT && !chong(c.x, c.y))
            .sort((a, b) => a.xa - b.xa)[0];
        if (!cho) return null;
        daDat.push({ x: cho.x, y: cho.y, w: n.w, h: n.h });
        return { x: cho.x, y: cho.y };
    });
}

/** srcset ba cỡ của ảnh. */
export const srcSetAnh = (a: AnhNgay) => `${a.src['480']} 480w, ${a.src['960']} 960w, ${a.src['1920']} 1920w`;
