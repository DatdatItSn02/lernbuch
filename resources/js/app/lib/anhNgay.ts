import type { TheTomTat } from './noiDung';
import { useApi } from './useApi';

type Diem = { x: number; y: number };

/**
 * Ảnh mỗi ngày (GET /api/v1/anh-hom-nay, giao diện L đợt 3, 4): ảnh chung của ngày theo múi giờ người học. Từ: `x`, `y` là tâm của
 * vật (phần trăm của ảnh). `label` có khi vật là nhân vật của ảnh (mặt trời, con thuyền, một người), không nhãn nào được che nó: nhãn
 * của từ đứng cạnh vật, mép gần vật nằm ở `label` (dữ liệu cũ không có khoá này). Không có `label` thì nhãn đứng ngay trên vật.
 */
export type TuAnh = { front: string; meaning: string; x: number; y: number; label?: Diem | null; main: boolean; card: TheTomTat | null };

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

/**
 * Khung của dải ảnh ở đầu màn Hôm nay, dùng chung cho ảnh và khung xương lúc đang tải (khỏi nhảy trang). Điện thoại: tỉ lệ 16:10.
 * Từ md: cao 31% bề ngang, ít nhất 280px; dừng ở 420px từ 1355px tới 1680px cho nút chính còn nằm gần màn đầu; rộng hơn nữa thì lại
 * cao theo bề ngang (25vw), không quá 60% chiều cao cửa sổ. Nhờ vậy khung không bao giờ dẹt hơn 4:1 trên màn thường: ảnh 3:2 luôn hiện
 * từ 37,5% chiều cao trở lên, đủ cho phần chính của ảnh (người dùng 26/12: khung quá dẹt so với ảnh thì phần chính bị cắt mất). Đổi
 * công thức này thì đổi cả `caoDai` của tests/js/anhNgayDuTu.test.ts (test đó kiểm phần chính và mọi từ của mọi ảnh đều hiện được).
 */
export const LOP_KHUNG_NGANG =
    'relative left-1/2 aspect-[16/10] w-screen -translate-x-1/2 md:aspect-auto md:h-[clamp(17.5rem,31vw,max(26.25rem,min(25vw,60vh)))]';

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
 * Lề nhỏ nhất quanh một vật có nhãn (px), dùng khi lề đầy đủ không chứa nổi mọi vật của ảnh: nửa nhãn (22), khoảng hở với mép
 * khung (10) và chút dư để `biMepCat` (32px) không coi vật là bị mép khung cắt.
 */
const LE_NHO = 36;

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
    const leDay = px.map((_, i) => (i === 0 ? Math.min(1.5 * le, khung * 0.3) : m));
    // Khoảng của s để một nhóm vật nằm trọn trong khung kèm lề; null khi khung không chứa nổi nhóm đó
    const khoangCua = (nhom: number, lePx: number[]): [number, number] | null => {
        const trong = px.map((v, i) => ({ v, le: lePx[i] })).filter((_, i) => nhom & (1 << i));
        const thap = kepGiua(Math.max(...trong.map((x) => x.v + x.le)) - khung, 0, du);
        const cao = kepGiua(Math.min(...trong.map((x) => x.v - x.le)), 0, du);
        return thap > cao + 0.5 ? null : [thap, cao];
    };
    // Việc đầu tiên là hiện đủ mọi từ của ảnh (người dùng 26/12): lề đầy đủ không chứa nổi mọi vật thì co lề về phía LE_NHO, lấy lề
    // lớn nhất còn chứa được cả. Co hết cỡ vẫn không nổi mới chịu bỏ bớt vật, khi đó các vật còn lại giữ lề đầy đủ
    const tatCa = (1 << px.length) - 1;
    const leNho = leDay.map((d) => Math.min(d, LE_NHO));
    const leO = (t: number) => leDay.map((d, i) => leNho[i] + t * (d - leNho[i]));
    let lePx = leDay;
    if (khoangCua(tatCa, leDay) === null && khoangCua(tatCa, leNho) !== null) {
        let [a, b] = [0, 1];
        for (let i = 0; i < 12; i++) {
            const t = (a + b) / 2;
            if (khoangCua(tatCa, leO(t)) === null) b = t;
            else a = t;
        }
        lePx = leO(a);
    }
    let tot: { n: number; lech: number; nhom: number; thap: number; cao: number } | null = null;
    // Mọi nhóm vật (ảnh có nhiều nhất vài từ): nhóm chứa được trong khung kèm lề, có từ chính, đông nhất; hoà thì gần điểm giữ nhất
    for (let nhom = 1; nhom < 1 << px.length; nhom += 2) {
        const kh = khoangCua(nhom, lePx);
        if (kh === null) continue;
        const [thap, cao] = kh;
        const n = px.filter((_, i) => nhom & (1 << i)).length;
        const ung = { n, lech: Math.abs(kepGiua(muon, thap, cao) - muon), nhom, thap, cao };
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
 * chỉ là gợi ý: phần nhìn thấy dời ít nhất khỏi chỗ điểm giữ muốn, sao cho mọi vật có nhãn nằm trọn trong khung, cách mép khung
 * `le` px (vật của từ chính: gấp rưỡi), chật thì co lề về LE_NHO (người dùng 26/12: ảnh phải hiện đủ các từ). Khung vẫn không chứa
 * nổi mọi vật (dữ liệu đặt các từ quá xa nhau) thì giữ vật của từ chính cùng nhiều vật khác nhất, vật còn lại nằm hẳn ngoài khung
 * nếu được: vật có nhãn không bị mép khung cắt ngang và nhãn không bị đẩy lệch khỏi vật (người dùng 25/12: ảnh ở Hôm nay bị lệch
 * trên máy tính, nơi khung dẹt chỉ thấy một phần ba tới một nửa chiều cao ảnh). Ảnh không có từ: theo điểm giữ.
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

/** Nhân vật của ảnh: tâm (px trong khung) và khoảng từ tâm tới mép nhãn đứng cạnh nó (px). */
type Vat = Diem & { cach: number };

/** Một nhãn: tâm chỗ nó muốn đứng, cỡ; `vat` khi nhãn phải đứng cạnh vật thay vì trên vật. */
type Nhan = Diem & { w: number; h: number; vat?: Vat };

/**
 * Nhãn có thể có chỗ: có bề rộng, khung đủ chỗ cho nó, và vật của nó nằm trong khung (nhân vật của ảnh thì chỉ cần còn ló vào khung:
 * tâm ở ngoài mép chưa quá `cach`; màn siêu rộng chỉ thấy ngọn cây mà nhãn đứng ngay trên ngọn).
 */
function datDuoc(k: KhungAnh, n: Nhan, le: number): boolean {
    const { x, y } = n.vat ?? n;
    const lo = n.vat?.cach ?? 0;
    return n.w > 0 && x >= -lo && x <= k.rong + lo && y >= -lo && y <= k.cao + lo && n.h + 2 * le <= k.cao && n.w + 2 * le <= k.rong + 0.5;
}

/** Khoảng tâm nhãn được đứng để nằm trọn trong khung: [trái, phải, trên, dưới]. */
function khoangDung(k: KhungAnh, n: Nhan, le: number): [number, number, number, number] {
    const trai = n.w / 2 + le;
    return [trai, Math.max(trai, k.rong - n.w / 2 - le), n.h / 2 + le, k.cao - n.h / 2 - le];
}

/** Chỗ nhãn muốn đứng (ngay trên vật, hoặc cạnh vật), đẩy vào trong khung cho đủ chữ. */
function choMuon(k: KhungAnh, n: Nhan, le: number): Diem {
    const [trai, phai, tren, duoi] = khoangDung(k, n, le);
    return { x: kepGiua(n.x, trai, phai), y: kepGiua(n.y, tren, duoi) };
}

const chongNhau = (a: Diem & { w: number; h: number }, b: Diem & { w: number; h: number }, ho: number) =>
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 + ho - 0.5 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + ho - 0.5;

/** Phần của nhân vật không được che: ô vuông quanh tâm, chừng hai phần ba khoảng từ tâm tới mép nhãn đứng cạnh nó. */
const oVat = (v: Vat) => ({ x: v.x, y: v.y, w: v.cach * 1.3, h: v.cach * 1.3 });

/**
 * Các chỗ quanh một nhân vật mà nhãn của nó đứng được: bên phải, bên trái, phía trên, phía dưới, mép nhãn cách tâm vật `cach` hay
 * xa hơn vài px (ảnh nhỏ: né nhân vật bên cạnh); mỗi phía cho trượt dọc theo cạnh vật (tránh nhãn khác, tránh mép khung) nhưng
 * không rời khỏi cạnh đó.
 */
function quanhVat(k: KhungAnh, n: Nhan, v: Vat, le: number): Diem[] {
    const [trai, phai, tren, duoi] = khoangDung(k, n, le);
    const truotX = [0, -1, 1].map((d) => kepGiua(v.x + d * (n.w / 2 - 8), trai, phai)).filter((x) => Math.abs(x - v.x) <= n.w / 2 + 1);
    const truotY = [n.y, v.y, v.y - n.h / 2, v.y + n.h / 2].map((y) => kepGiua(y, tren, duoi)).filter((y) => Math.abs(y - v.y) <= n.h / 2 + v.cach);
    return [v.cach, v.cach + 8, v.cach + 16].flatMap((c) =>
        [1, -1].flatMap((d) => [
            ...truotY.map((y) => ({ x: v.x + d * (c + n.w / 2), y })),
            ...truotX.map((x) => ({ x, y: v.y - d * (c + n.h / 2) })),
        ]),
    );
}

type OChan = { x: number; y: number; w: number; h: number; ho: number };

/**
 * Các chỗ một nhãn đứng được khi đã có các ô chắn (nhãn đặt trước, nhân vật của ảnh), gần chỗ nó muốn nhất đứng đầu. Nhãn đứng trên
 * vật nhích tới sát cạnh các ô chắn, không quá XA_NHAT (`them`: thêm vài quãng nhích lên xuống, để nhường chỗ cho nhãn đặt sau);
 * nhãn của nhân vật (`canhVat`) đứng chỗ nó muốn hoặc quanh vật.
 */
function cacCho(k: KhungAnh, n: Nhan, chan: OChan[], le: number, canhVat: Diem[] | null, them: number[] = []): (Diem & { xa: number })[] {
    const [trai, phai, tren, duoi] = khoangDung(k, n, le);
    const muon = choMuon(k, n, le);
    const xs = [muon.x, ...chan.flatMap((o) => [o.x - (o.w + n.w) / 2 - o.ho, o.x + (o.w + n.w) / 2 + o.ho])];
    const ys = [muon.y, ...them.map((v) => muon.y + v), ...chan.flatMap((o) => [o.y - (o.h + n.h) / 2 - o.ho, o.y + (o.h + n.h) / 2 + o.ho])];
    const goc = canhVat ? n : muon;
    return (canhVat ? [muon, ...canhVat] : xs.flatMap((x) => ys.map((y) => ({ x, y }))))
        .filter((c) => c.x >= trai - 0.01 && c.x <= phai + 0.01 && c.y >= tren - 0.01 && c.y <= duoi + 0.01)
        .map((c) => ({ ...c, xa: Math.hypot(c.x - goc.x, c.y - goc.y) }))
        .filter((c) => (canhVat !== null || c.xa <= XA_NHAT) && !chan.some((o) => chongNhau(o, { x: c.x, y: c.y, w: n.w, h: n.h }, o.ho)))
        .sort((x, y) => x.xa - y.xa);
}

/** Đặt lần lượt: nhãn đứng trước giữ chỗ nó muốn, nhãn sau chồng lên thì nhích sang chỗ trống gần nhất, xa quá thì ẩn. */
function xepLanLuot(k: KhungAnh, ds: Nhan[], le: number, ho: number): (Diem | null)[] {
    const chan: OChan[] = [];
    return ds.map((n) => {
        const cho = datDuoc(k, n, le) ? cacCho(k, n, chan, le, null)[0] : undefined;
        if (!cho) return null;
        chan.push({ x: cho.x, y: cho.y, w: n.w, h: n.h, ho });
        return { x: cho.x, y: cho.y };
    });
}

/** Nhãn đứng bên phải, bên trái vật (true) hay bên trên, bên dưới (false). */
const benCanh = (n: Nhan, v: Vat, c: Diem) => Math.abs(c.x - v.x) - n.w / 2 >= Math.abs(c.y - v.y) - n.h / 2;

/**
 * Giá của một chỗ đứng: quãng nhích (px) khỏi chỗ nhãn muốn đứng. Nhãn cạnh nhân vật đứng phía nào cũng vẫn là nhãn của nhân vật nên
 * chỉ tính một phần tư; đổi từ bên cạnh sang trên dưới (hay ngược lại) thì tính thêm nửa `cach`, vì `cach` đo theo chiều kia: ngôi
 * nhà rộng mà thấp, nhãn lên trên đúng `cach` là lơ lửng giữa trời. Nhãn đứng trên vật mà bị đẩy hẳn khỏi vật thì người học tưởng là
 * của vật khác: phần rời khỏi vật tính thêm ba lần.
 */
function giaCho(k: KhungAnh, n: Nhan, c: Diem & { xa: number }, le: number): number {
    if (n.vat) return c.xa / 4 + (benCanh(n, n.vat, c) === benCanh(n, n.vat, n) ? 0 : n.vat.cach / 2);
    const m = choMuon(k, n, le);
    return c.xa + 3 * Math.max(0, Math.abs(c.x - m.x) - n.w / 2, Math.abs(c.y - m.y) - n.h / 2);
}

/**
 * Đặt mọi nhãn mà không nhãn nào che nhân vật của ảnh; nhãn của chính nhân vật đứng ở phía còn trống gần chỗ nó muốn nhất. Thử các
 * cách (ảnh có nhiều nhất vài từ), lấy cách rẻ nhất (`giaCho`; từ chính, đứng đầu `ds`, tính gấp đôi). Nhãn cạnh nhân vật chọn chỗ
 * trước vì chỉ đứng được quanh vật của nó, nhãn đứng trên vật nhích theo cho vừa. Null: không có cách nào.
 */
function xepNeVat(k: KhungAnh, ds: Nhan[], le: number, ho: number): (Diem | null)[] | null {
    const vat: OChan[] = ds.flatMap((n) => (n.vat ? [{ ...oVat(n.vat), ho: 2 }] : []));
    const thuTu = ds.map((_, i) => i).sort((a, b) => Number(Boolean(ds[b].vat)) - Number(Boolean(ds[a].vat)));
    let tot: { tong: number; cho: (Diem | null)[] } | null = null;
    let luot = 0;
    const thu = (buoc: number, cho: (Diem | null)[], chan: OChan[], tong: number) => {
        if (tot !== null && tong >= tot.tong) return;
        if (buoc === thuTu.length) {
            tot = { tong, cho };
            return;
        }
        const i = thuTu[buoc];
        const n = ds[i];
        if (!datDuoc(k, n, le)) return thu(buoc + 1, cho, chan, tong);
        for (const c of cacCho(k, n, chan, le, n.vat ? quanhVat(k, n, n.vat, le) : null, [-26, 26, -52, 52])) {
            if (++luot > 4000) return;
            const dat = { x: c.x, y: c.y };
            thu(buoc + 1, cho.map((cu, j) => (j === i ? dat : cu)), [...chan, { ...dat, w: n.w, h: n.h, ho }], tong + giaCho(k, n, c, le) * (i === 0 ? 2 : 1));
        }
    };
    thu(0, ds.map(() => null), vat, 0);
    return (tot as { cho: (Diem | null)[] } | null)?.cho ?? null;
}

/**
 * Dàn các nhãn theo chiều dọc cho hết chồng nhau: cặp nào chồng thì nhích ra hai phía, nhãn đứng trước (ưu tiên hơn) nhích một phần
 * ba, nhãn sau hai phần ba; đụng mép khung thì nhãn kia nhích nốt. Trả null khi không dàn được hoặc có nhãn phải rời vật quá XA_NHAT.
 */
function xepDanDoc(k: KhungAnh, ds: Nhan[], le: number, ho: number): (Diem | null)[] | null {
    const muon = ds.map((n) => (datDuoc(k, n, le) ? choMuon(k, n, le) : null));
    const cho = muon.map((m) => (m ? { ...m } : null));
    const gioiHan = (i: number, y: number) => kepGiua(y, ds[i].h / 2 + le, k.cao - ds[i].h / 2 - le);
    // Thứ tự trên dưới cố định theo chỗ nhãn muốn đứng (bằng nhau thì theo vật của nó), để các lần nhích không đổi chiều qua lại
    const oTren = (i: number, j: number) => {
        const [a, b] = [muon[i]?.y ?? 0, muon[j]?.y ?? 0];
        return a !== b ? a < b : ds[i].y !== ds[j].y ? ds[i].y < ds[j].y : i < j;
    };
    for (let vong = 0; vong < 80; vong++) {
        let conChong = false;
        for (let i = 0; i < ds.length; i++) {
            for (let j = i + 1; j < ds.length; j++) {
                const a = cho[i];
                const b = cho[j];
                if (!a || !b || !chongNhau({ ...a, w: ds[i].w, h: ds[i].h }, { ...b, w: ds[j].w, h: ds[j].h }, ho)) continue;
                conChong = true;
                const cach = (ds[i].h + ds[j].h) / 2 + ho;
                const d = oTren(i, j) ? -1 : 1; // chiều nhích của nhãn i; nhãn j nhích ngược lại
                // Khoảng cách tính theo thứ tự đã định (nhãn dưới trừ nhãn trên): hai nhãn lỡ vượt nhau vẫn tách về đúng phía
                const dangCach = () => d * (a.y - b.y);
                const can = cach - dangCach();
                a.y = gioiHan(i, a.y + (d * can) / 3);
                b.y = gioiHan(j, b.y - (d * can * 2) / 3);
                // Mép khung chặn một nhãn: nhãn kia nhích nốt phần còn thiếu
                let thieu = cach - dangCach();
                if (thieu > 0.01) b.y = gioiHan(j, b.y - d * thieu);
                thieu = cach - dangCach();
                if (thieu > 0.01) a.y = gioiHan(i, a.y + d * thieu);
            }
        }
        if (!conChong) {
            const xaQua = cho.some((c, i) => {
                const m = muon[i];
                return c !== null && m !== null && Math.hypot(c.x - m.x, c.y - m.y) > XA_NHAT;
            });
            return xaQua ? null : cho;
        }
    }
    return null;
}

/**
 * Chỗ đặt từng nhãn (tâm nhãn, px). Vật nằm ngoài khung thì ẩn nhãn (null); vật sát mép thì đẩy nhãn vào cho đủ chữ; hai nhãn chồng
 * nhau thì nhãn sau nhích sang chỗ trống gần nhất (lên, xuống, trái, phải). Nhãn đứng trước trong danh sách được ưu tiên. Không nhãn
 * nào che nhân vật của ảnh (`vat`); chỗ quá chật cho điều đó thì thôi, miễn mọi nhãn đều hiện. Cách đó mà còn nhãn không có chỗ (ba
 * nhãn chen nhau trên ảnh nhỏ) thì dàn cả ba theo chiều dọc, mỗi nhãn nhích một ít; vẫn không được thì nhãn nào phải rời vật quá
 * XA_NHAT sẽ ẩn. Nhãn rộng 0 là nhãn không hiện (nhân vật của nó thì vẫn không bị nhãn khác che).
 */
export function xepNhan(k: KhungAnh, ds: Nhan[], le = 10, ho = 6): (Diem | null)[] {
    const ne = ds.some((n) => n.vat) ? xepNeVat(k, ds, le, ho) : null;
    if (ne) return ne;
    const lanLuot = xepLanLuot(k, ds, le, ho);
    if (lanLuot.every((c, i) => c !== null || !datDuoc(k, ds[i], le))) return lanLuot;
    return xepDanDoc(k, ds, le, ho) ?? lanLuot;
}

/** Một từ của ảnh để đặt nhãn: tâm của vật và mép nhãn đứng cạnh vật (`label`), phần trăm của ảnh. */
export type TuDat = Diem & { label?: Diem | null; main?: boolean };

/**
 * Chỗ đặt ảnh trong khung và chỗ của mọi nhãn, cho một khung đã đo. co: cỡ từng nhãn (px; rộng 0 là nhãn không hiện). cat: ảnh phủ
 * khung và bị cắt bớt (đầu màn Hôm nay), khi đó chọn luôn chỗ cắt theo các nhãn; không thì ảnh nguyên khung.
 */
export function datNhan(k: KhungAnh, tiLe: number, focus: Diem, tu: TuDat[], co: { w: number; h: number }[], cat: boolean): { anh: Diem; cho: (Diem | null)[] } {
    const { w: W, h: H } = coPhu(k, tiLe);
    // Nhãn đứng cạnh vật: về phía `label` của vật, theo chiều lệch nhiều hơn; mép gần vật ở đúng `label`, phần còn lại toả ra xa vật
    const nhan = tu.map((t, i) => {
        if (!t.label) return { x: t.x, y: t.y, cach: 0 };
        const dx = ((t.label.x - t.x) * W) / 100;
        const dy = ((t.label.y - t.y) * H) / 100;
        return Math.abs(dx) >= Math.abs(dy)
            ? { x: t.label.x + (Math.sign(dx) * co[i].w * 50) / W, y: t.label.y, cach: Math.abs(dx) }
            : { x: t.label.x, y: t.label.y + (Math.sign(dy) * co[i].h * 50) / H, cach: Math.abs(dy) };
    });
    // Chiều ngang giữ vật trong khung (nhãn tự tìm phía trống), chiều dọc giữ cả nhãn
    const anh = cat ? chonChoCat(k, tiLe, focus, tu.map((t, i) => ({ x: t.x, y: nhan[i].y, main: t.main }))) : focus;
    // Từ chính được đặt trước, các từ khác tránh nó
    const chinh = tu.find((t) => t.main) ?? tu[0];
    const thuTu = tu.map((_, i) => i).sort((a, b) => Number(tu[b] === chinh) - Number(tu[a] === chinh));
    const xep = xepNhan(
        k,
        thuTu.map((i) => {
            const p = diemTrongKhung(k, tiLe, anh, nhan[i]);
            const biCat = cat && biMepCat(k, tiLe, anh, { x: diemTrongKhung(k, tiLe, anh, tu[i]).x, y: p.y });
            return { ...p, w: biCat ? 0 : co[i].w, h: co[i].h, vat: tu[i].label ? { ...diemTrongKhung(k, tiLe, anh, tu[i]), cach: nhan[i].cach } : undefined };
        }),
    );
    return { anh, cho: tu.map((_, i) => xep[thuTu.indexOf(i)]) };
}

/** srcset ba cỡ của ảnh. */
export const srcSetAnh = (a: AnhNgay) => `${a.src['480']} 480w, ${a.src['960']} 960w, ${a.src['1920']} 1920w`;
