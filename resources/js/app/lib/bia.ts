/**
 * Giao diện L, đợt 11: ảnh bìa (CC0, Wikimedia Commons) ở public/anh/bia/<ten>-600.jpg và -1200.jpg. Danh sách chép từ
 * public/anh/bia/bia.json (test so hai bên). lt-* là ô của trang Luyện tập, kNN là bìa chủ đề vừa (chương KNN).
 * Đổi ảnh: sửa tools/anh-ngay/bia-chon.json, chạy workflow tai-bia, chép từ ci-results:anh-bia/ (xem docs/viec-giao-dien-l-dot-11.md).
 */
/** Ảnh chỉ để trang trí (alt="", tên ô đã nói đủ) nên không giữ mô tả ảnh; mô tả và nguồn ở bia.json. */
export type Bia = { ten: string; focus: [number, number] };

export const CAC_BIA: Bia[] = [
    { ten: 'lt-nghe', focus: [55, 55] },
    { ten: 'lt-doc', focus: [50, 60] },
    { ten: 'lt-viet', focus: [55, 50] },
    { ten: 'lt-noi', focus: [50, 45] },
    { ten: 'lt-de', focus: [50, 60] },
    { ten: 'lt-ngu-phap', focus: [45, 50] },
    { ten: 'lt-bai-tap', focus: [55, 50] },
    { ten: 'k01', focus: [50, 40] },
    { ten: 'k02', focus: [40, 45] },
    { ten: 'k03', focus: [50, 50] },
    { ten: 'k04', focus: [50, 55] },
    { ten: 'k05', focus: [50, 55] },
    { ten: 'k06', focus: [50, 45] },
    { ten: 'k07', focus: [50, 55] },
    { ten: 'k08', focus: [50, 55] },
    { ten: 'k09', focus: [50, 50] },
    { ten: 'k10', focus: [50, 45] },
    { ten: 'k11', focus: [45, 55] },
    { ten: 'k12', focus: [55, 45] },
    { ten: 'xong', focus: [52, 55] },
];

const THEO_TEN = new Map(CAC_BIA.map((b) => [b.ten, b]));

/** Ảnh bìa theo tên; không có thì null. */
export const bia = (ten: string): Bia | null => THEO_TEN.get(ten) ?? null;

/** Bìa của chủ đề vừa theo slug dữ liệu Đức–Anh (lw-k01-hallo → k01); mục "Extra vocabulary" (lw-x-…) hay chương chưa có ảnh thì null. */
export function biaChuDeVua(slug: string): Bia | null {
    return biaTheoChuDe(slug);
}

/** Đợt 12: bìa theo slug chủ đề vừa (lw-k01-hallo) hay chủ đề nhỏ (lw-k01b-woher-kommst-du); bộ thẻ, null, chương chưa có ảnh thì null. */
export function biaTheoChuDe(slug: string | null): Bia | null {
    const m = slug ? /^lw-(k\d\d)[a-z]?-/.exec(slug) : null;
    return m ? bia(m[1]) : null;
}

/** Đợt 12: bìa theo mã chương của Lộ trình (K01 → k01). */
export const biaChuong = (ma: string): Bia | null => bia(ma.toLowerCase());

/** Đường ảnh hai cỡ cho srcSet. */
export const duongBia = (ten: string, rong: 600 | 1200) => `/anh/bia/${ten}-${rong}.jpg`;
