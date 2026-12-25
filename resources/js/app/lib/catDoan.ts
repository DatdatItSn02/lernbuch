// Cắt tiếng micro thành từng đoạn ngắn trong lúc ghi (đề thi thử đợt 26, mục 4b): mỗi đoạn gửi máy chủ nhận chữ, để người nói
// thấy app đang nghe được gì. Nhận mẫu PCM ở tần số của máy, đổi về 16 kHz một kênh, cắt ở quãng lặng hoặc khi đoạn đủ dài, bỏ
// đoạn chỉ có im lặng. Hàm thuần, không đụng tới micro hay mạng.
import { TAN_SO } from './wav';

/** Một nhịp đo mức âm: 20 ms. */
const NHIP = TAN_SO / 50;
/** Mức âm (RMS) dưới ngưỡng này là quãng lặng. */
export const MUC_LANG = 0.015;
/** Đoạn có ít nhất một nhịp vượt mức này mới coi là có tiếng nói. */
export const MUC_CO_TIENG = 0.03;
/** Quãng lặng dài ngần này (ms) thì cắt, nếu đoạn đã đủ dài. */
export const LANG_MS = 400;
export const DOAN_NGAN_NHAT_MS = 1200;
export const DOAN_DAI_NHAT_MS = 6000;
/** Đoạn cuối (lúc dừng ghi) ngắn hơn ngần này thì bỏ: máy chủ không nhận đoạn dưới 0,3 giây. */
export const DOAN_CUOI_NGAN_NHAT_MS = 400;

const soMau = (ms: number) => Math.round((ms * TAN_SO) / 1000);

export class BoCatDoan {
    private readonly tiLe: number;
    private doan: number[] = [];
    private du = 0;
    private tong = 0;
    private dem = 0;
    private nhip: number[] = [];
    private binh = 0;
    private soMauNhip = 0;
    private thuTu = 0;

    /** tanSoVao: tần số lấy mẫu của micro (44.100, 48.000 …). onDoan: nhận mẫu 16 kHz của từng đoạn có tiếng, theo thứ tự. */
    constructor(
        tanSoVao: number,
        private readonly onDoan: (mau: Float32Array, thuTu: number) => void,
    ) {
        this.tiLe = Math.max(1, tanSoVao / TAN_SO);
    }

    /** Đưa vào một khung mẫu của micro (−1 đến 1). */
    nhan(khung: Float32Array): void {
        for (let i = 0; i < khung.length; i++) {
            // Đổi tần số bằng cách lấy trung bình từng nhóm mẫu (đủ cho tiếng nói; lọc được phần cao tần gây méo)
            this.tong += khung[i];
            this.dem += 1;
            this.du += 1;
            if (this.du >= this.tiLe) {
                this.du -= this.tiLe;
                this.them(this.tong / this.dem);
                this.tong = 0;
                this.dem = 0;
            }
        }
    }

    private them(mau: number): void {
        this.doan.push(mau);
        this.binh += mau * mau;
        this.soMauNhip += 1;
        if (this.soMauNhip < NHIP) return;
        this.nhip.push(Math.sqrt(this.binh / this.soMauNhip));
        this.binh = 0;
        this.soMauNhip = 0;
        const dai = this.doan.length;
        if (dai >= soMau(DOAN_DAI_NHAT_MS)) return this.cat();
        const nhipLang = LANG_MS / 20;
        if (dai >= soMau(DOAN_NGAN_NHAT_MS) && this.nhip.length >= nhipLang && this.nhip.slice(-nhipLang).every((m) => m < MUC_LANG)) this.cat();
    }

    private cat(): void {
        const coTieng = this.nhip.some((m) => m >= MUC_CO_TIENG);
        const mau = this.doan;
        this.doan = [];
        this.nhip = [];
        this.binh = 0;
        this.soMauNhip = 0;
        if (coTieng) this.onDoan(Float32Array.from(mau), this.thuTu++);
    }

    /** Dừng ghi: phần còn lại thành đoạn cuối nếu đủ dài và có tiếng. */
    ket(): void {
        if (this.doan.length >= soMau(DOAN_CUOI_NGAN_NHAT_MS)) this.cat();
        this.doan = [];
        this.nhip = [];
    }
}
