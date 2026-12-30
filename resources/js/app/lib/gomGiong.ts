// Gom mọi chữ tiếng Đức mà app cho nghe, để workflow giong-doc tạo sẵn file (docs/viec-giong-lernbuch.md). Máy chủ xuất nội dung thô
// (lệnh app:giong-xuat, App\Support\NoiDungDoc, mỗi dòng một DongXuat); ở đây đổi thành đúng những chữ mà các màn hình đưa cho nghe() và máy phát lời thoại, bằng
// chính các hàm của màn hình đó. Chỉ tools/giong/gom.mjs và test dùng file này, không nằm trong gói của app.
import { capCuaBang, docCap, docTuAm, laBangAm, tachTu } from '../components/nguPhap/LuoiNghe';
import type { Khoi as KhoiNP, LoaiCau } from './baiTap';
import { chuanHoaChu, GIONG_CHINH, giongTungCau, maGiong, type Giong } from './giongDoc';
import { cacTrang, chuDoc, tachHoiThoai, tachTongQuan, tachTrang, tachTuVung } from './hocBai';
import { chuBaiMau, tachCauMau, type Khoi as KhoiNoi } from './noi';
import { chuKhoiViDu } from './nguPhap';
import { chuCuaViDu, dauDong, soanMd, type KhoiVe } from './soanMd';
import { CAU_THU_LOA } from './thi/cauLenh';
import { cauCuaBaiDoc, cauCuaVanBan, cauDeNghe } from './vanBanDoc';

/** Một dòng của app:giong-xuat. */
export type DongXuat =
    /** Chữ đọc nguyên văn: mặt trước thẻ, câu ví dụ… */
    | { k: 'cau'; t: string }
    /** Câu đọc theo: nút nghe đọc cả dòng, khung ghi âm đọc từng câu của dòng đó. */
    | { k: 'doc'; t: string }
    /** Lời thoại theo câu của một bài nghe (kể cả phần Nghe của đề thi): [người nói, câu]. */
    | { k: 'loi'; s: [string | null, string][] }
    /** Khối của khoá học: loại và thân Markdown. */
    | { k: 'khoi'; l: string; b: string }
    /** Lời mở của một phần trong khoá học (Überblick, Phát âm, Landeskunde): loại phần và thân Markdown. */
    | { k: 'mo'; l: string; b: string }
    /** Bài đọc: các đoạn. */
    | { k: 'bai'; d: string[] }
    /** Câu bài tập: loại, đề, đáp án đầu. */
    | { k: 'bt'; l: LoaiCau; p: string; a: string }
    /** Bài ngữ pháp. */
    | { k: 'np'; b: KhoiNP[] }
    /** Bài mẫu một đoạn, đọc từng câu. */
    | { k: 'mau'; t: string }
    /** Bài mẫu của bộ đề nói. */
    | { k: 'noi'; b: KhoiNoi[] };

export type CanDoc = { giong: Giong; chu: string };

const chinh = (chu: string): CanDoc => ({ giong: GIONG_CHINH, chu });

/** Các câu ví dụ có nút nghe trong một bài đã soạn (components/VanBanMd.tsx). */
function cauViDu(khoi: KhoiVe[]): CanDoc[] {
    return khoi.flatMap((k) => {
        if (k.kieu === 'vi-du') return k.cau.map((c) => chinh(chuCuaViDu(c)));
        if (k.kieu === 'ds') return k.muc.flatMap((m) => (m.cau ?? []).map((c) => chinh(chuCuaViDu(c))));
        if (k.kieu === 'ghi-chu') return cauViDu(k.con);
        if (k.kieu === 'bang') return (capCuaBang(k.bang)?.cap ?? []).map((x) => chinh(docCap(x)));
        return [];
    });
}

/** Khối của khoá học: từ của bài (BuocTuVung), hội thoại theo người nói (BuocHoiThoai), câu ví dụ của điểm ngữ pháp (BuocNoiDung). */
function khoiKhoaHoc(loai: string, than: string): CanDoc[] {
    const hoi = tachHoiThoai(than);
    if (hoi) {
        const giong = giongTungCau(hoi.luot.map((l) => ({ speaker: l.ai })));
        return hoi.luot.map((l, i) => ({ giong: giong[i], chu: chuDoc(l.de) }));
    }
    if (loai === 'vocab') return (tachTuVung(than)?.tu ?? []).map((x) => chinh(chuDoc(x.de)));
    if (loai === 'goals') return soanMd(than).flatMap((k) => (k.kieu === 'ds' ? k.muc.map((m) => chinh(chuDoc(m.chu))) : []));
    if (loai === 'text') return cauCuaVanBan(than).map(chinh);
    if (loai === 'grammar') return [than, ...tachTrang(than)].flatMap((x) => cauViDu(soanMd(x, true)));
    return [];
}

/** Lời mở của một phần: các câu hay dùng của Überblick (BuocTongQuan), ví dụ trong bảng phát âm (LuoiAm). */
function loiMo(loai: string, than: string): CanDoc[] {
    if (loai === 'overview') return (tachTongQuan(than)?.cau ?? []).map((c) => chinh(chuDoc(c.chu)));
    if (loai !== 'pronunciation') return [];
    return [than, ...cacTrang(loai, than).map((x) => x.body)]
        .flatMap((x) => soanMd(x))
        .flatMap((k) => (k.kieu === 'bang' && laBangAm(k.bang) ? k.bang.hang.flatMap((h) => tachTu(h[2] ?? '').map((x) => chinh(docTuAm(x)))) : []));
}

/** Bài ngữ pháp (components/KhoiNguPhap.tsx): câu ví dụ của khối ex, và của thân Markdown. */
function baiNguPhap(khoi: KhoiNP[]): CanDoc[] {
    return khoi.flatMap((k, i) => {
        if (k.t === 'ex') return [chinh(chuKhoiViDu(k.x))];
        if (k.t === 'md') return cauViDu(soanMd(khoi[i - 1]?.t === 'h2' ? dauDong(k.x) : k.x, true));
        return [];
    });
}

/** Mọi chữ cần file của một dòng xuất, theo thứ tự trong nội dung. */
export function chuCanGiong(d: DongXuat): CanDoc[] {
    switch (d.k) {
        case 'cau':
            return [chinh(d.t)];
        case 'doc':
            return [d.t, ...tachCauMau(d.t)].map(chinh);
        case 'loi': {
            const giong = giongTungCau(d.s.map(([speaker]) => ({ speaker })));
            return d.s.map(([, chu], i) => ({ giong: giong[i], chu }));
        }
        case 'khoi':
            return khoiKhoaHoc(d.l, d.b);
        case 'mo':
            return loiMo(d.l, d.b);
        case 'bai':
            return cauCuaBaiDoc(d.d).map((c) => chinh(c.text));
        case 'bt': {
            const cau = cauDeNghe({ kind: d.l, prompt: d.p, answers: [d.a] });
            return cau ? [chinh(cau)] : [];
        }
        case 'np':
            return baiNguPhap(d.b);
        case 'mau':
            return tachCauMau(d.t).map(chinh);
        case 'noi':
            return tachCauMau(chuBaiMau(d.b)).map(chinh);
    }
}

/** Danh sách file cần tạo: mỗi chữ mỗi giọng một lần, bỏ chữ không có chữ cái nào. Câu thử loa của đề thi luôn có. */
export function gomGiong(dong: Iterable<DongXuat>): (CanDoc & { ma: string })[] {
    const ra = new Map<string, CanDoc & { ma: string }>();
    const them = ({ giong, chu }: CanDoc) => {
        const c = chuanHoaChu(chu);
        if (!/\p{L}/u.test(c)) return;
        const ma = maGiong(c, giong);
        if (!ra.has(ma)) ra.set(ma, { giong, chu: c, ma });
    };
    them(chinh(CAU_THU_LOA));
    for (const d of dong) chuCanGiong(d).forEach(them);
    return [...ra.values()];
}
