// Giao diện L, đợt 17a: tính giá mỗi tháng, "Tiết kiệm n%", kỳ chọn sẵn và năm điều Premium thêm so với Free.
// Trang giá công khai (resources/views/cong-khai/gia.blade.php) tính cùng cách.
import type { GoiBan, QuyenLoiGoi } from './goi';

/** Số tháng của một kỳ; trọn đời (hay đơn vị lạ) là null. */
export function soThang(g: Pick<GoiBan, 'period_unit' | 'period_count'>): number | null {
    if (g.period_unit === 'month') return g.period_count;
    if (g.period_unit === 'year') return g.period_count * 12;
    if (g.period_unit === 'day') return g.period_count / 30;
    return null;
}

/** Giá mỗi tháng (làm tròn tới nghìn đồng như bản mẫu); null với trọn đời. */
export function giaThang(g: GoiBan): number | null {
    const th = soThang(g);
    if (th === null || th <= 0) return null;
    return Math.round(g.price / th / 1000) * 1000;
}

/** Phần trăm tiết kiệm so với giá mỗi tháng của kỳ ngắn nhất; null khi dưới 5% hoặc không so được. */
export function tietKiem(g: GoiBan, ds: GoiBan[]): number | null {
    const coThang = ds.filter((x) => (soThang(x) ?? 0) > 0);
    if (coThang.length < 2) return null;
    const ngan = coThang.reduce((a, b) => (soThang(b)! < soThang(a)! ? b : a));
    const th = soThang(g);
    if (th === null || g.code === ngan.code) return null;
    const goc = ngan.price / soThang(ngan)!;
    const pt = Math.round((1 - g.price / th / goc) * 100);
    return pt >= 5 ? pt : null;
}

/** Kỳ chọn sẵn: ba kỳ trở lên thì kỳ có giá mỗi tháng thấp thứ hai; hai kỳ thì kỳ rẻ hơn mỗi tháng (kỳ dài); một kỳ thì kỳ đó. */
export function kyMacDinh(ds: GoiBan[]): string | null {
    if (ds.length === 0) return null;
    const xep = ds.filter((g) => (soThang(g) ?? 0) > 0).sort((a, b) => a.price / soThang(a)! - b.price / soThang(b)!);
    if (xep.length === 0) return ds[0].code;
    return (xep.length >= 3 ? xep[1] : xep[0]).code;
}

/** Giá mỗi tháng thấp nhất trong các kỳ đang bán (cho khối "Bài này thuộc Premium"). */
export function giaThangThapNhat(ds: GoiBan[]): number | null {
    const gia = ds.map(giaThang).filter((x): x is number => x !== null);
    return gia.length > 0 ? Math.min(...gia) : null;
}

export type DieuThem =
    | { loai: 'noiDung'; capMax: number; free: number[] }
    | { loai: 'modes'; prem: number; free: number }
    | { loai: 'offline' }
    | { loai: 'gioiHan'; free: [number, number, number] }
    | { loai: 'ai'; prem: number; free: number };

const so = (v: unknown) => (typeof v === 'number' ? v : 0);
const soCheDo = (q: QuyenLoiGoi) => (Array.isArray(q.modes) ? q.modes.length : 0);
const capMax = (q: QuyenLoiGoi) => (Array.isArray(q.levels) && q.levels.length > 0 ? Math.max(...q.levels) : 0);

/** Tối đa năm điều Premium hơn Free; mục hai gói bằng nhau thì bỏ. */
export function namDieu(free: QuyenLoiGoi, prem: QuyenLoiGoi): DieuThem[] {
    const ds: DieuThem[] = [];
    if (capMax(prem) > capMax(free)) ds.push({ loai: 'noiDung', capMax: capMax(prem), free: Array.isArray(free.levels) ? free.levels : [] });
    if (soCheDo(prem) > soCheDo(free)) ds.push({ loai: 'modes', prem: soCheDo(prem), free: soCheDo(free) });
    if (prem.offline === true && free.offline !== true) ds.push({ loai: 'offline' });
    const ba = ['custom_decks', 'dictation_links', 'exam_prep'] as const;
    if (ba.every((k) => so(prem[k]) < 0) && ba.some((k) => so(free[k]) >= 0)) {
        ds.push({
            loai: 'gioiHan',
            free: [so(free.custom_decks), so(free.dictation_links), so(free.exam_prep)],
        });
    }
    const ai = so(prem.ai_daily);
    if (ai !== so(free.ai_daily) && (ai < 0 || ai > so(free.ai_daily))) ds.push({ loai: 'ai', prem: ai, free: so(free.ai_daily) });
    return ds;
}
