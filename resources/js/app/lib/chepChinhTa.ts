// Chấm một câu chép chính tả (G5 tuần 3), chấm ngay ở máy người học, không gọi máy chủ.
// So hai dãy từ bằng bảng khoảng cách sửa (thêm, bớt, thay đều giá 1; hai từ khớp khi fold bằng nhau), rồi lần ngược ra từng mảnh.
import { tachChu } from '../components/CauBamDuoc';
import { fold, lev } from './luyen';

export type LoaiManh = 'dung' | 'chinhTa' | 'saiGo' | 'sai' | 'thieu' | 'thua';

/** Một mảnh theo thứ tự đáp án: dapAn là từ của đáp án (null với từ thừa), go là từ đã gõ (null với từ thiếu). */
export type Manh = { loai: LoaiManh; dapAn: string | null; go: string | null };

export type KetQuaCham = { manh: Manh[]; dat: boolean; diem: number };

/** Các từ của câu (bỏ dấu câu, khoảng trắng); "geht's", "E-Mail" là một từ. */
export function cacTu(cau: string): string[] {
    return tachChu(cau.normalize('NFC'))
        .filter((p) => p.laTu)
        .map((p) => p.chu);
}

const DUNG: ReadonlySet<LoaiManh> = new Set(['dung', 'chinhTa']);

/** Số chữ (theo ký tự hiện ra, không theo đơn vị UTF-16). */
const doDai = (s: string) => [...s].length;

function loaiThay(dapAn: string, go: string): LoaiManh {
    return doDai(dapAn) >= 4 && lev(fold(dapAn), fold(go)) === 1 ? 'saiGo' : 'sai';
}

/** Hai từ (đã fold) gần giống: khác không quá một phần ba số chữ (ít nhất 1). */
function gan(a: string, b: string): boolean {
    return lev(a, b) <= Math.max(1, Math.floor(doDai(a) / 3));
}

export function cham(dapAn: string, go: string): KetQuaCham {
    const a = cacTu(dapAn);
    const b = cacTu(go);
    const fa = a.map(fold);
    const fb = b.map(fold);
    const n = a.length;
    const m = b.length;

    // d[i][j]: giá nhỏ nhất để đổi i từ đầu của đáp án thành j từ đầu của bài gõ
    const d = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
    for (let i = 1; i <= n; i++) {
        for (let j = 1; j <= m; j++) {
            d[i][j] = Math.min(d[i - 1][j - 1] + (fa[i - 1] === fb[j - 1] ? 0 : 1), d[i - 1][j] + 1, d[i][j - 1] + 1);
        }
    }

    // Lần ngược từ cuối. Khi hai đường cùng giá: thay một từ gần giống thì ghép đôi (lỗi gõ); từ khác hẳn thì coi là thiếu
    // hoặc thừa trước, để từ đã gõ được ghép với đúng từ của đáp án ("Wir faren" cho "Wir fahren morgen": morgen thiếu).
    const nguoc: Manh[] = [];
    let i = n;
    let j = m;
    while (i > 0 || j > 0) {
        const cheo = i > 0 && j > 0 ? d[i - 1][j - 1] : Infinity;
        if (cheo === d[i][j] && fa[i - 1] === fb[j - 1]) {
            nguoc.push({ loai: a[i - 1] === b[j - 1] ? 'dung' : 'chinhTa', dapAn: a[i - 1], go: b[j - 1] });
            i--;
            j--;
            continue;
        }
        const thay = cheo + 1 === d[i][j];
        if (thay && gan(fa[i - 1], fb[j - 1])) {
            nguoc.push({ loai: loaiThay(a[i - 1], b[j - 1]), dapAn: a[i - 1], go: b[j - 1] });
            i--;
            j--;
        } else if (i > 0 && d[i - 1][j] + 1 === d[i][j]) {
            nguoc.push({ loai: 'thieu', dapAn: a[i - 1], go: null });
            i--;
        } else if (j > 0 && d[i][j - 1] + 1 === d[i][j]) {
            nguoc.push({ loai: 'thua', dapAn: null, go: b[j - 1] });
            j--;
        } else {
            nguoc.push({ loai: loaiThay(a[i - 1], b[j - 1]), dapAn: a[i - 1], go: b[j - 1] });
            i--;
            j--;
        }
    }
    const manh = nguoc.reverse();
    const dung = manh.filter((x) => DUNG.has(x.loai)).length;

    return {
        manh,
        dat: manh.every((x) => DUNG.has(x.loai)),
        diem: n === 0 ? 100 : Math.round((100 * dung) / n),
    };
}

/** Đếm mảnh theo loại, cho dòng tóm tắt. saiGo tính chung với sai. */
export function demLoi(manh: Manh[]): { sai: number; thieu: number; thua: number; chinhTa: number } {
    const dem = { sai: 0, thieu: 0, thua: 0, chinhTa: 0 };
    for (const x of manh) {
        if (x.loai === 'sai' || x.loai === 'saiGo') dem.sai++;
        else if (x.loai === 'thieu') dem.thieu++;
        else if (x.loai === 'thua') dem.thua++;
        else if (x.loai === 'chinhTa') dem.chinhTa++;
    }
    return dem;
}
