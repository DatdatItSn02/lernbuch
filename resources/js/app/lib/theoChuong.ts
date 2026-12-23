// Xếp bài nghe và bài ngữ pháp theo chương của lộ trình (đợt 27i), cho phần xem mỗi lúc một chương (components/chuDe/XemChuong.tsx).
import type { BaiNguPhapTomTat, Chuong, DanhSachNguPhap } from './baiTap';
import { biaChuong } from './bia';
import type { MucXem } from './cayChuDe';
import type { BaiNgheTomTat } from './nghe';
import { tenBai } from './nguPhap';

/** Một chương trong danh sách của một kỹ năng. chuong: mã của lộ trình ("K03"), mục không phải chương thì null. */
export type MucKyNang<T> = MucXem & { level: string | null; chuong: string | null; bai: T[] };

/** Tên bài nhập từ khoá học: "K01A · Guten Tag!" là bài A của chương K01, "K01 · Hallo!" là của cả chương (chu rỗng). */
export function docMaBai(ten: string): { chuong: string; chu: string; ten: string } | null {
    const m = /^(K\d\d)([A-Z]?) · (.+)$/.exec(ten);
    return m && { chuong: m[1], chu: m[2], ten: m[3] };
}

/** Tên hiện của một bài nghe, bỏ mã và loại: "K01A · Guten Tag! · Dialog" là "Guten Tag!". */
export const tenBaiNghe = (title: string) => docMaBai(title)?.ten.replace(/ · (Dialog|Hörtext)$/, '') ?? title;

const soCua = (chuong: string) => String(Number(chuong.slice(1)));

/** Mở sẵn: chương đang học theo lộ trình, không có thì chương đang làm dở, rồi chương đầu chưa làm hết, rồi chương đầu. */
export function mucMoSan(ds: MucKyNang<unknown>[], dangHoc: string | null | undefined): number {
    const cac = [
        ds.findIndex((m) => m.chuong !== null && m.chuong === dangHoc),
        ds.findIndex((m) => m.daHoc > 0 && m.daHoc < m.tong),
        ds.findIndex((m) => m.daHoc < m.tong),
    ];
    return cac.find((i) => i >= 0) ?? 0;
}

/** Bài nghe trong một chương. chu rỗng: bài nghe chung của cả chương ("Hörtext"). */
export type BaiNgheChuong = { b: BaiNgheTomTat; chu: string; ten: string };

/**
 * Thư viện nghe theo chương. Tên bài có dạng "K01A · Guten Tag! · Dialog" và "K01 · Hallo! · Hörtext" (GoiNghe.php); tên chương lấy ở
 * bài nghe của chương. Bài không thuộc chương nào gom vào một mục cuối mỗi cấp.
 */
export function mucNghe(ds: BaiNgheTomTat[], chu: { chuong: (so: string) => string; khac: string }): MucKyNang<BaiNgheChuong>[] {
    const ra = new Map<string, MucKyNang<BaiNgheChuong>>();
    for (const b of ds) {
        const m = docMaBai(b.title);
        const ma = m ? m.chuong : `${b.level ?? 'x'}-khac`;
        const ten = tenBaiNghe(b.title);
        let muc = ra.get(ma);
        if (!muc) {
            muc = {
                ma, nhan: m ? soCua(m.chuong) : '+', ten: m ? chu.chuong(soCua(m.chuong)) : chu.khac, duc: false, phu: null, bia: m ? biaChuong(m.chuong) : null,
                daHoc: 0, tong: 0, khoa: true, level: b.level, chuong: m?.chuong ?? null, bai: [],
            };
            ra.set(ma, muc);
        }
        if (m && m.chu === '') Object.assign(muc, { ten, duc: true });
        muc.bai.push({ b, chu: m?.chu ?? '', ten });
        muc.daHoc += Math.min(b.passed, b.segments);
        muc.tong += b.segments;
        if (!b.locked) muc.khoa = false;
    }
    // Trong một cấp: các chương trước, bài lẻ sau; giữa các cấp giữ thứ tự của máy chủ
    const ds_ = [...ra.values()];
    return [...new Set(ds_.map((m) => m.level))].flatMap((c) => [...ds_.filter((m) => m.level === c && m.chuong !== null), ...ds_.filter((m) => m.level === c && m.chuong === null)]);
}

/** Tên chương ngữ pháp: "K02 · Familie · Family" là chương 2 "Familie", bản dịch "Family"; chương khác giữ tên, số là số chương. */
export function docChuong(c: Chuong): { chuong: string | null; nhan: string; ten: string; duc: boolean; phu: string | null } {
    const m = docMaBai(c.name);
    if (!m) return { chuong: null, nhan: c.no > 0 && c.no < 9 ? String(c.no) : '+', ten: c.name, duc: false, phu: null };
    const i = m.ten.lastIndexOf(' · ');
    return { chuong: m.chuong, nhan: soCua(m.chuong), ten: i > 0 ? m.ten.slice(0, i).trim() : m.ten, duc: true, phu: i > 0 ? m.ten.slice(i + 3).trim() : null };
}

/** Mọi bài ngữ pháp theo chương; mỗi cấp thêm một mục cho bài tra cứu (bài không thuộc chương), cuối cùng là chuyên đề (bài không có cấp). */
export function mucNguPhap(d: DanhSachNguPhap, daDoc: Set<string>, chu: { traCuu: string; chuyenDe: string }): MucKyNang<BaiNguPhapTomTat>[] {
    const ma = new Set(d.chapters.map((c) => c.code));
    const dem = (bai: BaiNguPhapTomTat[]) => ({ bai, daHoc: bai.filter((b) => daDoc.has(b.slug)).length, tong: bai.length, khoa: bai.every((b) => b.locked === true) });
    const them = (level: string | null, ten: string, bai: BaiNguPhapTomTat[]) => ({ ma: `${level ?? 'x'}-tra-cuu`, nhan: '+', ten, duc: false, phu: null, bia: null, level, chuong: null, ...dem(bai) });
    const cap = [...new Set(d.lessons.map((b) => b.level))];
    return [
        ...cap.filter((c) => c !== null).flatMap((c) => [
            ...d.chapters.filter((x) => x.level === c).map((x) => {
                const { chuong, ...ten } = docChuong(x);
                return { ma: x.code, ...ten, bia: chuong ? biaChuong(chuong) : null, level: c, chuong, ...dem(d.lessons.filter((b) => b.chapter === x.code)) };
            }),
            them(c, chu.traCuu, d.lessons.filter((b) => b.level === c && (b.chapter === null || !ma.has(b.chapter)))),
        ]),
        them(null, chu.chuyenDe, d.lessons.filter((b) => b.level === null)),
    ].filter((m) => m.bai.length > 0);
}

/**
 * Chữ của một dòng bài ngữ pháp. Bài khoá học có tên là các điểm nối nhau ("K01A · Sie or du? · Verb position"): chữ A vào ô đầu dòng,
 * điểm đầu là tên, các điểm còn lại là dòng dưới. hop: điểm nào khớp chữ đang tìm thì lên làm tên.
 */
export function chuBaiNguPhap(b: BaiNguPhapTomTat, hop?: (diem: string) => boolean): { chuong: string | null; chu: string; ten: string; duc: boolean; phu: string | null } {
    const m = docMaBai(b.title);
    if (m && !b.title_de) {
        const diem = m.ten.split(' · ').map((x) => x.trim());
        const i = Math.max(0, hop ? diem.findIndex(hop) : 0);
        return { chuong: m.chuong, chu: m.chu, ten: diem[i], duc: false, phu: diem.filter((_, j) => j !== i).join(' · ') || null };
    }
    const ten = tenBai(b);
    return { chuong: null, chu: '', ten: ten.chinh, duc: ten.duc, phu: ten.phu };
}
