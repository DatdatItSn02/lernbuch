// Luật của trang Chủ đề (giao diện L, đợt 27g): mở sẵn nhóm nào, chương nào, chủ đề nào học tiếp. Không vẽ gì ở đây.
import { biaChuDeVua, type Bia } from './bia';
import { TEN_CAP, tachTen, type CayChuDe, type ChuDeNho, type NhomChuDe } from './noiDung';

/** Một chủ đề vừa: với từ vựng của khoá học là một chương (K03 "Im Büro"), có vài chủ đề nhỏ. */
export type MucChuDe = NhomChuDe['parents'][number];

/** Đang học dở: đã học ít nhất một từ, chưa học hết. */
export const dangHocDo = (cd: ChuDeNho) => cd.learned_count > 0 && cd.learned_count < cd.card_count;
export const daHocHet = (cd: ChuDeNho) => cd.card_count > 0 && cd.learned_count >= cd.card_count;

export function demMuc(p: MucChuDe): { daHoc: number; tong: number } {
    return {
        daHoc: p.topics.reduce((a, cd) => a + Math.min(cd.learned_count, cd.card_count), 0),
        tong: p.topics.reduce((a, cd) => a + cd.card_count, 0),
    };
}

/** Cấp (1 đến 6) của nhóm A1 … C2; nhóm gom theo chủ đề thì null. */
export function capCuaNhom(g: { name: string }): number | null {
    const cap = Object.keys(TEN_CAP).find((c) => TEN_CAP[Number(c)] === g.name.trim());
    return cap === undefined ? null : Number(cap);
}

/**
 * Chữ trong ô của một mục: số chương của lộ trình (chương 13 là 13, không đếm lại từ 1 ở mỗi cấp); mục từ thêm của một cấp không
 * phải chương nên là "+"; nhóm khác thì số thứ tự.
 */
export function nhanMuc(slug: string, i: number): string {
    const chuong = /^lw-k(\d\d)-/.exec(slug);
    return chuong ? String(Number(chuong[1])) : slug.startsWith('lw-x-') ? '+' : String(i + 1);
}

/** Chủ đề của nút Học tiếp trong một mục: đang học dở, không có thì chủ đề đầu chưa học từ nào; học hết hay bị khoá thì không có. */
export function chuDeTiep(p: MucChuDe): ChuDeNho | null {
    const mo = p.topics.filter((cd) => !cd.locked);
    return mo.find(dangHocDo) ?? mo.find((cd) => cd.learned_count === 0 && cd.card_count > 0) ?? null;
}

/** Mục theo slug (?muc=, kể cả link cũ) kèm nhóm và vị trí; slug lạ thì null. */
export function timMuc(cay: CayChuDe, slug: string | null): { nhom: NhomChuDe; i: number } | null {
    if (!slug) return null;
    for (const nhom of cay.groups) {
        const i = nhom.parents.findIndex((p) => p.slug === slug);
        if (i >= 0) return { nhom, i };
    }
    return null;
}

const cacChuDe = (g: NhomChuDe) => g.parents.flatMap((p) => p.topics);

/** Mục mở sẵn khi vừa chọn một nhóm: mục có chủ đề đang học dở, rồi mục đầu chưa học hết, rồi mục đầu. */
export function mucMacDinh(g: NhomChuDe): number {
    const do_ = g.parents.findIndex((p) => p.topics.some(dangHocDo));
    if (do_ >= 0) return do_;
    return Math.max(0, g.parents.findIndex((p) => p.topics.some((cd) => !daHocHet(cd))));
}

/**
 * Chỗ mở sẵn của cả trang: chương đang học theo lộ trình (máy chủ trả ở current). Chưa học lộ trình thì nhóm đầu có chủ đề đang học
 * dở, rồi nhóm đầu chưa học hết, rồi nhóm đầu.
 */
export function moSan(cay: CayChuDe): { nhom: NhomChuDe; i: number } | null {
    const nay = cay.current;
    const nhomNay = nay ? cay.groups.find((g) => g.slug === nay.group) : undefined;
    if (nay && nhomNay) {
        const i = nhomNay.parents.findIndex((p) => p.slug === nay.parent);
        return { nhom: nhomNay, i: i >= 0 ? i : mucMacDinh(nhomNay) };
    }
    const nhom = cay.groups.find((g) => cacChuDe(g).some(dangHocDo)) ?? cay.groups.find((g) => cacChuDe(g).some((cd) => !daHocHet(cd))) ?? cay.groups[0];
    return nhom ? { nhom, i: mucMacDinh(nhom) } : null;
}

/** Một mục trên dải bìa và trong danh sách chương (đợt 27i): chương của Chủ đề, của Nghe, của Ngữ pháp. */
export type MucXem = {
    ma: string;
    /** Chữ trong ô khi chưa có ảnh, và số trên ảnh: "3", "+". */
    nhan: string;
    ten: string;
    /** Tên là tiếng Đức. */
    duc: boolean;
    /** Tên ở tiếng khác, chỉ hiện khi rê chuột. */
    phu: string | null;
    bia: Bia | null;
    /** Đã học được bao nhiêu trên tổng: từ, câu hay bài. */
    daHoc: number;
    tong: number;
    khoa: boolean;
};

export const xongMuc = (m: MucXem) => m.tong > 0 && m.daHoc >= m.tong;

export function mucXem(p: MucChuDe, i: number): MucXem {
    const [ten, phu] = tachTen(p.name, '·');
    return { ma: p.slug, nhan: nhanMuc(p.slug, i), ten, duc: phu !== null, phu, bia: biaChuDeVua(p.slug), ...demMuc(p), khoa: p.topics.every((cd) => cd.locked) };
}
