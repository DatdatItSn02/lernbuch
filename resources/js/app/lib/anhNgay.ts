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

/**
 * Điểm (phần trăm trên ảnh gốc) nằm ở đâu trong khung, khi ảnh phủ kín khung (object-fit: cover) và giữ điểm focus
 * (object-position). Ra ngoài khung thì toạ độ âm hoặc quá cỡ khung.
 */
export function diemTrongKhung(k: KhungAnh, tiLe: number, focus: Diem, diem: Diem): Diem {
    const w = Math.max(k.rong, k.cao * tiLe);
    const h = Math.max(k.cao, k.rong / tiLe);
    return { x: ((k.rong - w) * focus.x + w * diem.x) / 100, y: ((k.cao - h) * focus.y + h * diem.y) / 100 };
}

const kepGiua = (v: number, nho: number, lon: number) => Math.min(lon, Math.max(nho, v));

/**
 * Chỗ đặt từng nhãn (tâm nhãn, px). Vật nằm ngoài khung thì ẩn nhãn (null); vật sát mép thì đẩy nhãn vào cho đủ chữ; hai nhãn chồng
 * nhau thì nhãn sau nhích lên hoặc xuống, hết chỗ thì ẩn. Nhãn đứng trước trong danh sách được ưu tiên. Nhãn rộng 0 là nhãn không hiện.
 */
export function xepNhan(k: KhungAnh, ds: (Diem & { w: number; h: number })[], le = 10, ho = 6): (Diem | null)[] {
    const daDat: (Diem & { w: number; h: number })[] = [];
    return ds.map((n) => {
        if (n.w === 0 || n.x < 0 || n.x > k.rong || n.y < 0 || n.y > k.cao) return null;
        const tren = n.h / 2 + le;
        const duoi = k.cao - n.h / 2 - le;
        if (tren > duoi || n.w + 2 * le > k.rong + 0.5) return null;
        const x = kepGiua(n.x, n.w / 2 + le, k.rong - n.w / 2 - le);
        const y = kepGiua(n.y, tren, duoi);
        const chong = (v: number) => daDat.some((o) => Math.abs(o.x - x) < (o.w + n.w) / 2 + ho - 0.5 && Math.abs(o.y - v) < (o.h + n.h) / 2 + ho - 0.5);
        const cho = [y, ...daDat.flatMap((o) => [o.y - (o.h + n.h) / 2 - ho, o.y + (o.h + n.h) / 2 + ho])]
            .filter((v) => v >= tren && v <= duoi && !chong(v))
            .sort((a, b) => Math.abs(a - y) - Math.abs(b - y))[0];
        if (cho === undefined) return null;
        daDat.push({ x, y: cho, w: n.w, h: n.h });
        return { x, y: cho };
    });
}

/** srcset ba cỡ của ảnh. */
export const srcSetAnh = (a: AnhNgay) => `${a.src['480']} 480w, ${a.src['960']} 960w, ${a.src['1920']} 1920w`;
