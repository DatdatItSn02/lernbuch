// Lịch ôn FSRS-6 (G3 tuần 4): chỉ phần tính, không có ngày giờ. Chép đúng thứ tự phép tính của bản tham chiếu
// tools/hoc/sinh_ca_fsrs.py; máy chủ tính y hệt ở app/Support/Hoc/Fsrs.php; tests/chung/fsrs.json là bảng ca thử chung.
// Cách chấm: 0 Quên, 1 Khó, 2 Tốt, 3 Dễ (g = chấm + 1 trong công thức). S tính bằng ngày, D từ 1 tới 10.

export const W = [
    0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425,
    0.0912, 0.0658, 0.1542,
] as const;
export const S_MIN = 0.01;
export const S_MAX = 9999.99;
export const D_MIN = 1;
export const D_MAX = 10;
export const NGAY_TOI_DA = 365;
export const QUEN_TOI_DA = 8;
/** Khoảng ôn (ngày) của lịch 6 mức cũ: S của thẻ chuyển sang FSRS. */
export const NGAY_THEO_MUC = [0, 1, 3, 7, 14, 30] as const;

const DECAY = -W[20];
const FACTOR = 0.9 ** (1 / DECAY) - 1;

/** Làm tròn 2 chữ số, .5 lên (máy chủ: floor($x * 100 + 0.5) / 100). */
export const tron = (x: number) => Math.floor(x * 100 + 0.5) / 100;
const kepS = (s: number) => Math.min(S_MAX, Math.max(S_MIN, tron(s)));
const kepD = (d: number) => Math.min(D_MAX, Math.max(D_MIN, tron(d)));

function kiemCham(cham: number) {
    if (!Number.isInteger(cham) || cham < 0 || cham > 3) throw new RangeError(`Cách chấm không hợp lệ: ${String(cham)}`);
}

/** S, D của thẻ mới sau lượt chấm đầu. */
export const s0 = (g: number) => kepS(W[g - 1]);
const d0Tho = (g: number) => W[4] - Math.exp(W[5] * (g - 1)) + 1;
export const d0 = (g: number) => kepD(d0Tho(g));

/** Xác suất còn nhớ sau t ngày (t = S thì đúng 0,9). */
export const nho = (t: number, s: number) => (1 + (FACTOR * t) / s) ** DECAY;

export function dSau(d: number, g: number): number {
    const d2 = d + ((10 - d) * (-W[6] * (g - 3))) / 9;
    return kepD(W[7] * d0Tho(4) + (1 - W[7]) * d2);
}

export function sTrongNgay(s: number, g: number): number {
    let tang = Math.exp(W[17] * (g - 3 + W[18])) * s ** -W[19];
    if (g >= 2) tang = Math.max(tang, 1);
    return kepS(s * tang);
}

export function sNho(d: number, s: number, r: number, g: number): number {
    const heSo = (g === 2 ? W[15] : 1) * (g === 4 ? W[16] : 1);
    return kepS(s * (1 + Math.exp(W[8]) * (11 - d) * s ** -W[9] * (Math.exp((1 - r) * W[10]) - 1) * heSo));
}

export function sQuen(d: number, s: number, r: number): number {
    const dai = W[11] * d ** -W[12] * ((s + 1) ** W[13] - 1) * Math.exp((1 - r) * W[14]);
    const ngan = s / Math.exp(W[17] * W[18]);
    return kepS(Math.min(dai, ngan));
}

/** Khoảng ôn (ngày) giữ nhớ 0,9: bằng S, làm tròn, từ 1 tới 365. */
export const khoangNgay = (s: number) => Math.min(NGAY_TOI_DA, Math.max(1, Math.floor(s + 0.5)));

/** Mức hiển thị 1–5 suy từ S. */
export function muc(s: number): number {
    const n = khoangNgay(s);
    return n <= 1 ? 1 : n < 7 ? 2 : n < 14 ? 3 : n < 30 ? 4 : 5;
}

/** Thẻ đã học theo lịch 6 mức, chưa có S, D: S là khoảng ôn của mức, D là thẻ chấm Tốt rồi quên `lapses` lần (tối đa 8). */
export function tuMuc(box: number, lapses: number): [number, number] {
    if (!Number.isInteger(box) || box < 1 || box > 5) throw new RangeError(`Mức không hợp lệ: ${box}`);
    let d = d0(3);
    for (let i = 0; i < Math.min(lapses, QUEN_TOI_DA); i++) d = dSau(d, 1);
    return [NGAY_THEO_MUC[box], d];
}

/** Một lượt chấm: S, D mới. `s` null là thẻ mới; `t` là số ngày lịch đã qua từ lượt trước. */
export function buoc(s: number | null, d: number | null, t: number, cham: number): [number, number] {
    kiemCham(cham);
    const g = cham + 1;
    if (s === null || d === null) return [s0(g), d0(g)];
    let s2: number;
    if (t < 1) s2 = sTrongNgay(s, g);
    else if (g === 1) s2 = sQuen(d, s, nho(t, s));
    else s2 = sNho(d, s, nho(t, s), g);
    return [s2, dSau(d, g)];
}
