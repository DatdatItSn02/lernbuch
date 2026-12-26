import type { TheTomTat } from './noiDung';
import { useApi } from './useApi';

type Diem = { x: number; y: number };

/**
 * Ảnh mỗi ngày (GET /api/v1/anh-hom-nay, giao diện L đợt 3, 4): ảnh chung của ngày theo múi giờ người học. Từ: `x`, `y` là tâm của
 * vật (phần trăm của ảnh); `label` là chỗ đặt nhãn khi nhãn đứng ngay trên vật thì che mất vật (dữ liệu cũ không có khoá này).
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

/** Chỗ đặt nhãn của một từ (phần trăm của ảnh): cạnh vật nếu dữ liệu ghi riêng, không thì ngay trên vật. */
export const choNhan = (w: Diem & { label?: Diem | null }): Diem => w.label ?? { x: w.x, y: w.y };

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

type Nhan = Diem & { w: number; h: number };

/** Nhãn có thể có chỗ: có bề rộng, vật của nó nằm trong khung và khung đủ chỗ cho nó. */
const datDuoc = (k: KhungAnh, n: Nhan, le: number) =>
    !(n.w === 0 || n.x < 0 || n.x > k.rong || n.y < 0 || n.y > k.cao) && n.h + 2 * le <= k.cao && n.w + 2 * le <= k.rong + 0.5;

/** Chỗ nhãn muốn đứng: ngay trên vật, đẩy vào trong khung cho đủ chữ. */
function choMuon(k: KhungAnh, n: Nhan, le: number): Diem {
    const trai = n.w / 2 + le;
    return { x: kepGiua(n.x, trai, Math.max(trai, k.rong - n.w / 2 - le)), y: kepGiua(n.y, n.h / 2 + le, k.cao - n.h / 2 - le) };
}

const chongNhau = (a: Diem & { w: number; h: number }, b: Diem & { w: number; h: number }, ho: number) =>
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 + ho - 0.5 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + ho - 0.5;

/** Đặt lần lượt: nhãn đứng trước giữ chỗ nó muốn, nhãn sau chồng lên thì nhích sang chỗ trống gần nhất, xa quá thì ẩn. */
function xepLanLuot(k: KhungAnh, ds: Nhan[], le: number, ho: number): (Diem | null)[] {
    const daDat: Nhan[] = [];
    return ds.map((n) => {
        if (!datDuoc(k, n, le)) return null;
        const tren = n.h / 2 + le;
        const duoi = k.cao - n.h / 2 - le;
        const trai = n.w / 2 + le;
        const phai = Math.max(trai, k.rong - n.w / 2 - le);
        const { x: x0, y: y0 } = choMuon(k, n, le);
        const xs = [x0, ...daDat.flatMap((o) => [o.x - (o.w + n.w) / 2 - ho, o.x + (o.w + n.w) / 2 + ho])].filter((x) => x >= trai && x <= phai);
        const ys = [y0, ...daDat.flatMap((o) => [o.y - (o.h + n.h) / 2 - ho, o.y + (o.h + n.h) / 2 + ho])].filter((y) => y >= tren && y <= duoi);
        const cho = xs
            .flatMap((x) => ys.map((y) => ({ x, y, xa: Math.hypot(x - x0, y - y0) })))
            .filter((c) => c.xa <= XA_NHAT && !daDat.some((o) => chongNhau(o, { x: c.x, y: c.y, w: n.w, h: n.h }, ho)))
            .sort((a, b) => a.xa - b.xa)[0];
        if (!cho) return null;
        daDat.push({ x: cho.x, y: cho.y, w: n.w, h: n.h });
        return { x: cho.x, y: cho.y };
    });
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
 * nhau thì nhãn sau nhích sang chỗ trống gần nhất (lên, xuống, trái, phải). Nhãn đứng trước trong danh sách được ưu tiên. Cách đó
 * mà còn nhãn không có chỗ (ba nhãn chen nhau trên ảnh nhỏ) thì dàn cả ba theo chiều dọc, mỗi nhãn nhích một ít; vẫn không được
 * thì nhãn nào phải rời vật quá XA_NHAT sẽ ẩn. Nhãn rộng 0 là nhãn không hiện.
 */
export function xepNhan(k: KhungAnh, ds: Nhan[], le = 10, ho = 6): (Diem | null)[] {
    const lanLuot = xepLanLuot(k, ds, le, ho);
    if (lanLuot.every((c, i) => c !== null || !datDuoc(k, ds[i], le))) return lanLuot;
    return xepDanDoc(k, ds, le, ho) ?? lanLuot;
}

/** srcset ba cỡ của ảnh. */
export const srcSetAnh = (a: AnhNgay) => `${a.src['480']} 480w, ${a.src['960']} 960w, ${a.src['1920']} 1920w`;
