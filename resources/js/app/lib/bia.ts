/**
 * Giao diện L, đợt 11: ảnh bìa (CC0, Wikimedia Commons) ở public/anh/bia/<ten>-600.jpg và -1200.jpg. Danh sách chép từ
 * public/anh/bia/bia.json (test so hai bên). lt-* là ô của trang Luyện tập, kNN là bìa chủ đề vừa (chương KNN).
 * Đổi ảnh: sửa tools/anh-ngay/bia-chon.json, chạy workflow tai-bia, chép từ ci-results:anh-bia/ (xem docs/viec-giao-dien-l-dot-11.md).
 */
/** Ảnh chỉ để trang trí (alt="", tên ô đã nói đủ) nên không giữ mô tả ảnh; mô tả và nguồn ở bia.json. */
/** mau: màu trung bình của ảnh (tools/anh-ngay/mau_bia.py), làm nền khung lúc ảnh chưa tải xong. */
export type Bia = { ten: string; focus: [number, number]; mau: string };

export const CAC_BIA: Bia[] = [
    { ten: 'lt-nghe', focus: [55, 55], mau: '#b8a997' },
    { ten: 'lt-doc', focus: [50, 60], mau: '#b9b3a7' },
    { ten: 'lt-viet', focus: [55, 50], mau: '#7d7a6e' },
    { ten: 'lt-noi', focus: [50, 45], mau: '#74716c' },
    { ten: 'lt-de', focus: [50, 60], mau: '#6c635b' },
    { ten: 'lt-ngu-phap', focus: [45, 50], mau: '#8e8682' },
    { ten: 'lt-bai-tap', focus: [55, 50], mau: '#626e69' },
    { ten: 'k01', focus: [50, 40], mau: '#95968d' },
    { ten: 'k02', focus: [40, 45], mau: '#6b7d96' },
    { ten: 'k03', focus: [50, 50], mau: '#aca4a4' },
    { ten: 'k04', focus: [50, 55], mau: '#c8af92' },
    { ten: 'k05', focus: [50, 55], mau: '#ab998c' },
    { ten: 'k06', focus: [50, 45], mau: '#828480' },
    { ten: 'k07', focus: [50, 55], mau: '#bb9a97' },
    { ten: 'k08', focus: [50, 55], mau: '#78756b' },
    { ten: 'k09', focus: [50, 50], mau: '#776748' },
    { ten: 'k10', focus: [50, 45], mau: '#9fa9b0' },
    { ten: 'k11', focus: [45, 55], mau: '#99a5a1' },
    { ten: 'k12', focus: [55, 45], mau: '#746f6d' },
    { ten: 'xong', focus: [52, 55], mau: '#a6a296' },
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
