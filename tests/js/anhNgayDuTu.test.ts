// @vitest-environment node
// Ảnh mỗi ngày phải hiện đủ các từ của nó (người dùng 26/12/2026: "ảnh vẫn không hiển thị đủ 3 từ trong hình"). Ở đầu màn Hôm nay
// trên máy tính, ảnh phủ hết bề ngang và chỉ thấy một dải ngang (một phần ba tới một nửa chiều cao ảnh), nên các từ của một ảnh
// phải được đặt gọn trong một dải như thế. Test này chạy đúng code đặt ảnh và đặt nhãn của app trên file dữ liệu thật: thêm hay sửa
// ảnh mà có từ không hiện được ở một bề ngang nào đó thì test đỏ, kèm tên ảnh, bề ngang và từ bị thiếu.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOP_KHUNG_NGANG, biMepCat, chonChoCat, diemTrongKhung, xepNhan } from '../../resources/js/app/lib/anhNgay';

type Tu = { front: string; vi: string; en: string; x: number; y: number; main?: boolean };
type Anh = { code: string; focus: [number, number]; words: Tu[]; status?: string };

const doc = (p: string) => JSON.parse(readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8'));
const DS = (doc('database/data/anh-ngay.json') as Anh[]).filter((a) => a.status !== 'off');
/** Cỡ ảnh (rộng, cao) lấy từ kich-co.json của workflow soat-anh: cỡ của bản tải về rộng 960px, ở đây chỉ cần tỉ lệ. */
const KICH_CO = doc('database/data/anh-ngay-kich-co.json') as Record<string, [number, number]>;
/** Ảnh đã có cỡ thật: ảnh thiếu cỡ do ca đầu tiên báo, các ca sau bỏ qua nó để lỗi không lặp lại ba lần. */
const CO_CO = DS.filter((a) => KICH_CO[a.code]);

/** Chiều cao dải ảnh ở đầu màn Hôm nay, đúng công thức của `KhungNgang` (từ md): clamp(17.5rem, 31vw, max(26.25rem, 21.875vw)). */
const caoDai = (vw: number) => Math.min(Math.max(420, 0.21875 * vw), Math.max(280, 0.31 * vw));
/** Bề rộng nhãn (px), ước lượng dư một chút so với nhãn thật: chấm và lề 46, chữ Đức đậm 8,2 mỗi ký tự, nghĩa 7 mỗi ký tự. */
const rongNhan = (front: string, nghia: string) => 46 + 8.2 * front.length + 7 * nghia.length;
/** Nhãn chỉ có chữ Đức (màn Ảnh hôm nay trên điện thoại). */
const rongNhanGon = (front: string) => 34 + 8.2 * front.length;

/**
 * Các từ không có nhãn. `cat`: ảnh phủ khung và bị cắt (đầu màn Hôm nay); khi đó nhãn còn phải phủ lên vật của nó. Ảnh nguyên khung
 * trên điện thoại thì nhãn được nhích ra khỏi vật tới 72px (ba nhãn chen nhau trên ảnh rộng 320px), danh sách từ nằm ngay dưới ảnh.
 */
function tuThieu(a: Anh, k: { rong: number; cao: number }, cat: boolean, rong: (t: Tu) => number): string[] {
    const tiLe = KICH_CO[a.code][0] / KICH_CO[a.code][1];
    const focus = { x: a.focus[0], y: a.focus[1] };
    const o = cat ? chonChoCat(k, tiLe, focus, a.words.map((t) => ({ x: t.x, y: t.y, main: t.main === true }))) : focus;
    const chinh = a.words.find((t) => t.main) ?? a.words[0];
    // Như `useDatNhan`: từ chính được đặt trước
    const thuTu = a.words.map((_, i) => i).sort((x, y) => Number(a.words[y] === chinh) - Number(a.words[x] === chinh));
    const nhan = thuTu.map((i) => {
        const p = diemTrongKhung(k, tiLe, o, a.words[i]);
        return { ...p, w: cat && biMepCat(k, tiLe, o, p) ? 0 : Math.min(rong(a.words[i]), k.rong - 20), h: 44 };
    });
    const cho = xepNhan(k, nhan);
    return thuTu
        .filter((_, j) => {
            const c = cho[j];
            if (c === null) return true;
            // Nhãn phủ lên vật: tâm vật nằm trong nhãn, cho lệch thêm 12px
            return cat && (Math.abs(c.x - nhan[j].x) > nhan[j].w / 2 + 12 || Math.abs(c.y - nhan[j].y) > nhan[j].h / 2 + 12);
        })
        .map((i) => a.words[i].front);
}

describe('ảnh mỗi ngày: mọi từ của ảnh đều hiện được', () => {
    it('ảnh nào cũng có cỡ thật trong database/data/anh-ngay-kich-co.json (chép từ kich-co.json của workflow soat-anh)', () => {
        expect(DS.filter((a) => !KICH_CO[a.code]).map((a) => a.code)).toEqual([]);
    });

    it('dữ liệu hợp lệ: mã không trùng, 1 tới 3 từ, đúng một từ chính, toạ độ 10 tới 90 (mép ảnh dễ bị cắt)', () => {
        expect(new Set(DS.map((a) => a.code)).size).toBe(DS.length);
        const sai = DS.filter(
            (a) =>
                a.words.length < 1 ||
                a.words.length > 3 ||
                a.words.filter((t) => t.main === true).length !== 1 ||
                a.words.some((t) => !Number.isInteger(t.x) || !Number.isInteger(t.y) || t.x < 10 || t.x > 90 || t.y < 10 || t.y > 90),
        ).map((a) => a.code);
        expect(sai).toEqual([]);
    });

    it('đầu màn Hôm nay trên máy tính (ảnh phủ ngang, bị cắt trên dưới): từ 768px tới 2560px, tiếng Việt và tiếng Anh, không thiếu nhãn nào', () => {
        // `caoDai` ở trên chép công thức này: đổi chiều cao khung thì đổi cả hai
        expect(LOP_KHUNG_NGANG).toContain('md:h-[clamp(17.5rem,31vw,max(26.25rem,21.875vw))]');
        const loi: string[] = [];
        // Mọi bề ngang cách nhau 32px, thêm các cỡ màn hay gặp và các cỡ đó trừ thanh cuộn 15px
        const rong = new Set<number>([903, 980, 1280, 1355, 1366, 1440, 1512, 1536, 1680, 1920, 2560]);
        for (let w = 768; w <= 1920; w += 32) rong.add(w);
        for (const w of [...rong]) rong.add(w - 15);
        for (const a of CO_CO) {
            for (const w of rong) {
                const k = { rong: w, cao: caoDai(w) };
                for (const tieng of ['vi', 'en'] as const) {
                    const thieu = tuThieu(a, k, true, (t) => rongNhan(t.front, t[tieng]));
                    if (thieu.length > 0) loi.push(`${a.code} ở ${w}px (${tieng}): ${thieu.join(', ')}`);
                }
            }
        }
        // Sửa: đặt các từ của ảnh gọn trong một dải ngang (ảnh 3:2: cao nhất 27% chiều cao ảnh, ảnh 4:3: 24%), hai từ gần nhau theo
        // bề ngang thì lệch nhau theo chiều dọc ít nhất 11%. Xem tờ soát của workflow soat-anh
        expect(loi.slice(0, 12)).toEqual([]);
    });

    it('màn Ảnh hôm nay (ảnh nguyên khung): điện thoại từ 360px (ảnh rộng 320px) và máy tính (620px) không thiếu nhãn nào', () => {
        const loi: string[] = [];
        for (const a of CO_CO) {
            const tiLe = KICH_CO[a.code][0] / KICH_CO[a.code][1];
            for (const w of [320, 335, 350, 372, 390, 620]) {
                for (const tieng of ['vi', 'en'] as const) {
                    const thieu = tuThieu(a, { rong: w, cao: w / tiLe }, false, (t) => (w < 620 ? rongNhanGon(t.front) : rongNhan(t.front, t[tieng])));
                    if (thieu.length > 0) loi.push(`${a.code} ở ${w}px (${tieng}): ${thieu.join(', ')}`);
                }
            }
        }
        expect(loi.slice(0, 12)).toEqual([]);
    });
});
