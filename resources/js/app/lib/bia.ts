/**
 * Giao diện L, đợt 11: ảnh bìa (CC0 ở Wikimedia Commons, hay Unsplash License) ở public/anh/bia/<ten>-600.jpg và -1200.jpg. Danh sách chép từ
 * public/anh/bia/bia.json (test so hai bên). lt-* là ô của trang Luyện tập, ch-NN là bìa chương KNN, cd-* là bìa các chủ đề ngoài lộ trình;
 * k04 là ảnh bánh cuộn của trang giới thiệu.
 * Đổi ảnh: sửa tools/anh-ngay/bia-chon.json, chạy workflow tai-bia, chép từ ci-results:anh-bia/ (xem docs/viec-giao-dien-l-dot-11.md).
 * Ảnh mới thì đặt tên mới: giữ tên cũ thì máy đã mở web còn hiện ảnh cũ đã lưu. dinh-nui: màn học xong, màn Gói, bảng giá, cuối trang giới thiệu.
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
    { ten: 'k04', focus: [50, 55], mau: '#c8af92' },
    { ten: 'dinh-nui', focus: [36, 20], mau: '#645f54' },
    { ten: 'ch-01', focus: [56, 0], mau: '#59311a' },
    { ten: 'ch-02', focus: [100, 100], mau: '#b9c1cc' },
    { ten: 'ch-03', focus: [80, 50], mau: '#868262' },
    { ten: 'ch-04', focus: [50, 82], mau: '#595a4b' },
    { ten: 'ch-05', focus: [65, 18], mau: '#8e817f' },
    { ten: 'ch-06', focus: [44, 100], mau: '#79787e' },
    { ten: 'ch-07', focus: [95, 50], mau: '#282f33' },
    { ten: 'ch-08', focus: [5, 82], mau: '#675862' },
    { ten: 'ch-09', focus: [50, 50], mau: '#5f4f56' },
    { ten: 'ch-10', focus: [65, 100], mau: '#6c6d6c' },
    { ten: 'ch-11', focus: [65, 18], mau: '#a09d90' },
    { ten: 'ch-12', focus: [68, 50], mau: '#72767a' },
    { ten: 'ch-13', focus: [50, 50], mau: '#6c6b59' },
    { ten: 'ch-14', focus: [86, 100], mau: '#2e251e' },
    { ten: 'ch-15', focus: [35, 50], mau: '#5e595a' },
    { ten: 'ch-16', focus: [50, 100], mau: '#4f4c4d' },
    { ten: 'ch-17', focus: [65, 50], mau: '#916371' },
    { ten: 'ch-18', focus: [96, 50], mau: '#474d52' },
    { ten: 'ch-19', focus: [50, 50], mau: '#142d26' },
    { ten: 'ch-20', focus: [56, 0], mau: '#594331' },
    { ten: 'ch-21', focus: [50, 75], mau: '#54544c' },
    { ten: 'ch-22', focus: [80, 18], mau: '#4a3a2d' },
    { ten: 'ch-23', focus: [65, 50], mau: '#73889d' },
    { ten: 'ch-24', focus: [56, 82], mau: '#8b6147' },
    { ten: 'ch-25', focus: [65, 100], mau: '#91939e' },
    { ten: 'ch-26', focus: [35, 50], mau: '#8d7c70' },
    { ten: 'ch-27', focus: [56, 100], mau: '#25332b' },
    { ten: 'ch-28', focus: [50, 78], mau: '#374c55' },
    { ten: 'ch-29', focus: [35, 0], mau: '#869199' },
    { ten: 'ch-30', focus: [14, 37], mau: '#716552' },
    { ten: 'ch-31', focus: [50, 100], mau: '#516a35' },
    { ten: 'ch-32', focus: [80, 18], mau: '#45474e' },
    { ten: 'ch-33', focus: [80, 100], mau: '#4c2f1c' },
    { ten: 'ch-34', focus: [44, 100], mau: '#05334b' },
    { ten: 'ch-35', focus: [26, 50], mau: '#525564' },
    { ten: 'ch-36', focus: [35, 15], mau: '#a2b8c8' },
    { ten: 'ch-37', focus: [50, 50], mau: '#4b362f' },
    { ten: 'ch-38', focus: [50, 50], mau: '#625655' },
    { ten: 'ch-39', focus: [100, 50], mau: '#20202a' },
    { ten: 'ch-40', focus: [50, 50], mau: '#75752b' },
    { ten: 'ch-41', focus: [50, 100], mau: '#7e848b' },
    { ten: 'ch-42', focus: [80, 82], mau: '#3d434d' },
    { ten: 'ch-43', focus: [50, 50], mau: '#4c4c4c' },
    { ten: 'ch-44', focus: [50, 18], mau: '#605430' },
    { ten: 'ch-45', focus: [28, 50], mau: '#2b4b63' },
    { ten: 'ch-46', focus: [100, 100], mau: '#0f2b69' },
    { ten: 'ch-47', focus: [0, 0], mau: '#6e7678' },
    { ten: 'ch-48', focus: [50, 82], mau: '#8491a2' },
    { ten: 'ch-49', focus: [50, 50], mau: '#564f46' },
    { ten: 'ch-50', focus: [50, 100], mau: '#7a5d49' },
    { ten: 'ch-51', focus: [50, 50], mau: '#90826d' },
    { ten: 'ch-52', focus: [0, 82], mau: '#8094a8' },
    { ten: 'ch-53', focus: [50, 18], mau: '#6e716c' },
    { ten: 'ch-54', focus: [80, 50], mau: '#2e493f' },
    { ten: 'ch-55', focus: [50, 50], mau: '#625645' },
    { ten: 'ch-56', focus: [50, 50], mau: '#909592' },
    { ten: 'ch-57', focus: [50, 100], mau: '#321f12' },
    { ten: 'ch-58', focus: [35, 50], mau: '#6e6759' },
    { ten: 'ch-59', focus: [80, 50], mau: '#3d2918' },
    { ten: 'ch-60', focus: [50, 50], mau: '#485e57' },
    { ten: 'ch-61', focus: [50, 50], mau: '#56524c' },
    { ten: 'ch-62', focus: [50, 50], mau: '#645545' },
    { ten: 'ch-63', focus: [35, 50], mau: '#6d5547' },
    { ten: 'ch-64', focus: [50, 0], mau: '#734d31' },
    { ten: 'ch-65', focus: [65, 18], mau: '#6c4a43' },
    { ten: 'ch-66', focus: [56, 18], mau: '#908f7c' },
    { ten: 'ch-67', focus: [50, 50], mau: '#6e6a73' },
    { ten: 'ch-68', focus: [65, 18], mau: '#424248' },
    { ten: 'ch-69', focus: [20, 0], mau: '#ac9d93' },
    { ten: 'ch-70', focus: [26, 50], mau: '#95a09e' },
    { ten: 'ch-71', focus: [35, 50], mau: '#744637' },
    { ten: 'ch-72', focus: [50, 50], mau: '#383433' },
    { ten: 'cd-t01', focus: [44, 100], mau: '#6a564f' },
    { ten: 'cd-t02', focus: [50, 18], mau: '#908688' },
    { ten: 'cd-t03', focus: [100, 50], mau: '#8f7867' },
    { ten: 'cd-t05', focus: [50, 50], mau: '#4e4740' },
    { ten: 'cd-t06', focus: [50, 82], mau: '#c8c3bd' },
    { ten: 'cd-t07', focus: [95, 100], mau: '#72583b' },
    { ten: 'cd-t08', focus: [50, 50], mau: '#352931' },
    { ten: 'cd-t09', focus: [50, 50], mau: '#7d4e48' },
    { ten: 'cd-t10', focus: [54, 50], mau: '#46464e' },
    { ten: 'cd-t11', focus: [65, 50], mau: '#756258' },
    { ten: 'cd-t12', focus: [65, 40], mau: '#6c552b' },
    { ten: 'cd-t13', focus: [50, 100], mau: '#190f07' },
    { ten: 'cd-t14', focus: [80, 50], mau: '#625e5c' },
    { ten: 'cd-t15', focus: [50, 18], mau: '#726057' },
    { ten: 'cd-t16', focus: [80, 50], mau: '#8e705c' },
    { ten: 'cd-t17', focus: [65, 82], mau: '#8c92b1' },
    { ten: 'cd-t18', focus: [27, 50], mau: '#091018' },
    { ten: 'cd-t19', focus: [74, 18], mau: '#3f3223' },
    { ten: 'cd-t20', focus: [50, 50], mau: '#293137' },
    { ten: 'cd-t21', focus: [88, 50], mau: '#6e6a50' },
    { ten: 'cd-t22', focus: [35, 18], mau: '#5c6570' },
    { ten: 'cd-t23', focus: [50, 50], mau: '#40505a' },
    { ten: 'cd-t29', focus: [65, 50], mau: '#9ba3ac' },
    { ten: 'cd-t30', focus: [50, 50], mau: '#20171e' },
    { ten: 'cd-p1', focus: [50, 50], mau: '#584f53' },
    { ten: 'cd-p2', focus: [50, 50], mau: '#8ea8b7' },
    { ten: 'cd-p3', focus: [86, 100], mau: '#86643e' },
    { ten: 'cd-gv', focus: [50, 50], mau: '#24272a' },
    { ten: 'cd-ga', focus: [35, 50], mau: '#654c3f' },
    { ten: 'cd-gn', focus: [50, 26], mau: '#836558' },
    { ten: 'cd-x1', focus: [35, 50], mau: '#787a85' },
    { ten: 'cd-x2', focus: [26, 100], mau: '#dbd5ca' },
    { ten: 'cd-x3', focus: [50, 50], mau: '#8b788b' },
    { ten: 'cd-x4', focus: [50, 50], mau: '#736478' },
    { ten: 'cd-x5', focus: [80, 50], mau: '#978284' },
    { ten: 'cd-x6', focus: [65, 50], mau: '#162739' },
];

const THEO_TEN = new Map(CAC_BIA.map((b) => [b.ten, b]));

/** Ảnh bìa theo tên; không có thì null. */
export const bia = (ten: string): Bia | null => THEO_TEN.get(ten) ?? null;

/** Ảnh riêng của một bài đọc theo mã của bài (lesen-a1-01 → ls-a1-01); bài chưa có ảnh thì null. */
export const biaBaiDoc = (ma: string | null | undefined): Bia | null => (ma ? bia(ma.replace(/^lesen-/, 'ls-')) : null);

/** Bìa của chủ đề vừa theo slug dữ liệu Đức–Anh (lw-k01-hallo → ch-01, lw-t07-essen-und-trinken → cd-t07). */
export function biaChuDeVua(slug: string): Bia | null {
    return biaTheoChuDe(slug);
}

/** Ba mục của "Wörter mit Präpositionen": lw-g-verben … */
const GIOI_TU: Record<string, string> = { verben: 'cd-gv', adjektive: 'cd-ga', nomen: 'cd-gn' };

/**
 * Bìa theo slug chủ đề, từ 27/12 mỗi chủ đề một ảnh riêng (người dùng: "tìm lại các hình ảnh cho chủ đề. yêu cầu nghệ thuật"):
 * chương của lộ trình (lw-k01-hallo, chủ đề nhỏ lw-k01b-…) là ch-01 … ch-72; "Wortschatz nach Themen" (t01 …), Redemittel (p1 …) và
 * "Wörter mit Präpositionen" (g-…) là cd-…; "Extra vocabulary" (lw-x-a1 … lw-x-c2) là cd-x1 … cd-x6. Bộ thẻ, null, slug lạ thì null.
 */
export function biaTheoChuDe(slug: string | null): Bia | null {
    const m = slug ? /^lw-(?:k(\d\d)[a-z]?-|(t\d\d|p\d)(?:-|$)|g-([a-z]+)(?:-|$)|x-([abc])([12])(?:-|$))/.exec(slug) : null;
    if (!m) return null;
    if (m[1]) return bia(`ch-${m[1]}`);
    if (m[2]) return bia(`cd-${m[2]}`);
    if (m[3]) return bia(GIOI_TU[m[3]] ?? '');
    return bia(`cd-x${'abc'.indexOf(m[4]) * 2 + Number(m[5])}`);
}

/** Đợt 12: bìa theo mã chương của Lộ trình (K01 → ch-01). */
export const biaChuong = (ma: string): Bia | null => bia(`ch-${ma.slice(1)}`);

/** Đường ảnh hai cỡ cho srcSet. */
export const duongBia = (ten: string, rong: 600 | 1200) => `/anh/bia/${ten}-${rong}.jpg`;
