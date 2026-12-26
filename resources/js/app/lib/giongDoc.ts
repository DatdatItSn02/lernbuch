// Giọng đọc của Lernbuch (docs/viec-giong-lernbuch.md): file MP3 tạo sẵn bằng Supertonic 3, để mọi máy nghe cùng một giọng.
// Tên file tính được từ chữ cần đọc: /audio/<giọng>/<2 ký tự đầu>/<sha1("giọng|normal|chữ")>.mp3, như App\Support\AmThanh và
// tools/giong. Vì vậy màn nào đọc chữ tiếng Đức cũng dùng được mà không cần máy chủ gửi kèm địa chỉ.
// Bộ gom chữ để tạo file (gomGiong.ts, tools/giong/gom.mjs) dùng chính các hàm ở đây: đổi hàm nào thì phải chạy lại workflow giong-doc.
import { NGUOI_NAM, NGUOI_NU } from '../data/tenNguoi';

/** Mã giọng: st3 là Supertonic 3, phần sau là tên giọng dựng sẵn (F là nữ, M là nam). */
export type Giong = `st3-${'f' | 'm'}${1 | 2 | 3 | 4 | 5}`;

/** Giọng nữ và nam theo thứ tự dùng trong một bài có nhiều người nói. Giọng đầu của nữ là giọng chính của cả web. */
export const GIONG_NU: readonly Giong[] = ['st3-f4', 'st3-f1', 'st3-f3', 'st3-f5', 'st3-f2'];
export const GIONG_NAM: readonly Giong[] = ['st3-m4', 'st3-m1', 'st3-m3', 'st3-m5', 'st3-m2'];
/** Giọng đọc từ, câu ví dụ và mọi chữ không có người nói (người dùng chọn 26/12/2026). */
export const GIONG_CHINH: Giong = GIONG_NU[0];

// ---------------------------------------------------------------- địa chỉ file

/** Chuẩn hoá chữ trước khi tính mã: Unicode NFC, gộp khoảng trắng (như AmThanh::chuanHoa). */
export const chuanHoaChu = (chu: string) => chu.normalize('NFC').replace(/\s+/g, ' ').trim();

/** Mã của một chữ đọc bằng một giọng: sha1 dạng chữ thường, như cột media_assets.hash. */
export const maGiong = (chu: string, giong: Giong = GIONG_CHINH) => sha1(`${giong}|normal|${chuanHoaChu(chu)}`);

/** Thư mục audio trên máy chủ. Trang app chỉ có thẻ meta này khi máy chủ đã có bộ giọng; không có thì app đọc bằng giọng của máy. */
let goc: string | null | undefined;
function thuMuc(): string | null {
    if (goc === undefined) goc = typeof document === 'undefined' ? null : document.querySelector<HTMLMetaElement>('meta[name="giong-doc"]')?.content || null;
    return goc;
}

/** Web này đã có bộ giọng tạo sẵn: không cần máy của người học có giọng tiếng Đức. */
export const coBoGiong = () => thuMuc() !== null;

/** Test và trang xem thử đặt thư mục audio; undefined là đọc lại từ thẻ meta. */
export function datThuMucGiong(thuMucMoi: string | null | undefined): void {
    goc = thuMucMoi;
    thieu.clear();
}

/** Chữ đã hỏi mà máy chủ không có file (thẻ tự viết, lời của AI): lần sau đọc bằng giọng của máy ngay, không hỏi lại. */
const thieu = new Set<string>();
export const ghiThieu = (url: string) => void thieu.add(url);

/** Địa chỉ file của một chữ, hoặc null khi web chưa có bộ giọng, chữ trống, hay đã biết là không có file. */
export function diaChiGiong(chu: string, giong: Giong = GIONG_CHINH): string | null {
    const g = thuMuc();
    if (g === null || chuanHoaChu(chu) === '') return null;
    const ma = maGiong(chu, giong);
    const url = `${g}/${giong}/${ma.slice(0, 2)}/${ma}.mp3`;
    return thieu.has(url) ? null : url;
}

// ---------------------------------------------------------------- mỗi người nói một giọng

/** Danh từ chỉ nghề hay vai, dạng nam: Verkäufer, Moderator, Tourist, Patient, Passant, Ingenieur, Medienpädagoge, Vermieter… */
const VAI_NAM = /(?:er|or|ist|ent|ant|eur|är|oge|ologe|ekt|at)$/;
/** Có đuôi như vai nam nhưng là máy hay thông báo, không phải người. */
const KHONG_PHAI_NGUOI = /(?:beantworter|center|computer|lautsprecher|automat|amt)$/;
/** "A", "B": người thứ nhất là nữ, người thứ hai là nam (như hội thoại mẫu trong sách). */
const CHU_CAI: Record<string, 'nu' | 'nam'> = { a: 'nu', b: 'nam' };

/**
 * Người nói là nữ hay nam, đoán theo tên: "Frau Weber", "Verkäuferin", "Linh" là nữ; "Herr Demir", "Kellner", "Omar" là nam.
 * Không đoán được (thông báo, "Dr. Berg", "Hotel") thì null. Nhãn đứng trước dấu "·" ("Gespräch 5 · Frau") bỏ đi.
 */
export function gioiNguoiNoi(ten: string | null | undefined): 'nu' | 'nam' | null {
    let s = chuanHoaChu((ten ?? '').replace(/\*/g, ''));
    s = (s.split('·').pop() ?? '').trim();
    // "Nachricht von Jana an Linh": người nói là Jana
    const tu = /\bvon\s+(.+?)(?:\s+an\s+.+)?$/u.exec(s);
    if (tu && /^(?:Frau|Herrn?|\p{Lu}\p{Ll}+)\b/u.test(tu[1])) s = tu[1].replace(/^Herrn\b/, 'Herr');
    const cac = s.toLowerCase().match(/[\p{L}]+/gu) ?? [];
    if (cac.length === 0) return null;
    // Danh xưng đứng đầu quyết định: "Frau Martin", "Herr Kim"
    if (cac[0] === 'frau') return 'nu';
    if (cac[0] === 'herr') return 'nam';
    // "Dr. Reuter", "Prof. Lenz": họ không nói lên nam hay nữ
    if (cac[0] === 'dr' || cac[0] === 'prof') return null;
    if (cac.length === 1 && CHU_CAI[cac[0]]) return CHU_CAI[cac[0]];
    for (const x of cac) {
        if (NGUOI_NU.has(x)) return 'nu';
        if (NGUOI_NAM.has(x)) return 'nam';
    }
    for (const x of cac) {
        if (KHONG_PHAI_NGUOI.test(x)) return null;
        // Vai có đuôi -in là nữ: Kundin, Ärztin, Pflegerin (tên nam có đuôi -in đã ở danh sách trên)
        if (x.length > 4 && /[^aeiou]in$/.test(x)) return 'nu';
        if (x.length > 4 && VAI_NAM.test(x)) return 'nam';
    }
    return null;
}

/**
 * Chia giọng cho một bài: mỗi người nói một giọng, giữ nguyên trong cả bài. Người nữ xuất hiện đầu tiên dùng giọng chính, người nam đầu
 * tiên dùng giọng nam đầu; người không đoán được nam hay nữ thì lấy bên đang có ít người hơn. Chỉ có một người, hay không ghi tên,
 * mà không rõ nam nữ thì dùng giọng chính. Hết giọng thì quay vòng.
 */
export function chiaGiong(nguoi: readonly (string | null | undefined)[]): Map<string, Giong> {
    const ten = [...new Set(nguoi.map((x) => x ?? ''))];
    const ra = new Map<string, Giong>();
    let nu = 0;
    let nam = 0;
    const cho = (x: string, g: 'nu' | 'nam') => ra.set(x, g === 'nu' ? GIONG_NU[nu++ % GIONG_NU.length] : GIONG_NAM[nam++ % GIONG_NAM.length]);
    const gioi = new Map(ten.map((x) => [x, gioiNguoiNoi(x)]));
    for (const x of ten) {
        const g = gioi.get(x);
        if (g) cho(x, g);
    }
    for (const x of ten) if (!gioi.get(x)) cho(x, nu <= nam ? 'nu' : 'nam');
    return ra;
}

/** Giọng của từng câu trong một bài, theo người nói. */
export function giongTungCau(cau: readonly { speaker?: string | null }[]): Giong[] {
    const cua = chiaGiong(cau.map((c) => c.speaker));
    return cau.map((c) => cua.get(c.speaker ?? '') ?? GIONG_CHINH);
}

// ---------------------------------------------------------------- sha1

/** SHA-1 tính ngay trong lượt bấm: crypto.subtle trả lời sau một nhịp, iPhone không còn coi đó là cú bấm và chặn tiếng. */
export function sha1(chu: string): string {
    const byte = new TextEncoder().encode(chu);
    const soKhoi = ((byte.length + 8) >> 6) + 1;
    const w = new Uint32Array(soKhoi * 16);
    byte.forEach((b, i) => (w[i >> 2] |= b << (24 - (i % 4) * 8)));
    w[byte.length >> 2] |= 0x80 << (24 - (byte.length % 4) * 8);
    w[w.length - 1] = byte.length * 8;
    const xoay = (x: number, n: number) => (x << n) | (x >>> (32 - n));
    const h = new Uint32Array([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]);
    const k = new Uint32Array(80);
    for (let d = 0; d < w.length; d += 16) {
        for (let i = 0; i < 80; i++) k[i] = i < 16 ? w[d + i] : xoay(k[i - 3] ^ k[i - 8] ^ k[i - 14] ^ k[i - 16], 1);
        let [a, b, c, e, f] = h;
        for (let i = 0; i < 80; i++) {
            const [g, hs] =
                i < 20 ? [(b & c) | (~b & e), 0x5a827999] : i < 40 ? [b ^ c ^ e, 0x6ed9eba1] : i < 60 ? [(b & c) | (b & e) | (c & e), 0x8f1bbcdc] : [b ^ c ^ e, 0xca62c1d6];
            const t = (xoay(a, 5) + g + f + hs + k[i]) | 0;
            f = e;
            e = c;
            c = xoay(b, 30);
            b = a;
            a = t;
        }
        h[0] += a;
        h[1] += b;
        h[2] += c;
        h[3] += e;
        h[4] += f;
    }
    return [...h].map((x) => x.toString(16).padStart(8, '0')).join('');
}
