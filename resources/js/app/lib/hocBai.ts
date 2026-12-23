// Lộ trình học đợt 2: trình học từng bước (docs/viec-lo-trinh-hoc-dot-2.md mục 1, 3). Hàm thuần.
import { t, type Khoa } from "../i18n";
import type { KetQuaBo, KhoiKhoaHoc, PhanChiTiet } from "./khoaHoc";

const LOAI_BUOC = [
    "goals",
    "vocab",
    "dialog",
    "grammar",
    "exercises",
    "text",
    "reading",
    "listening",
    "script",
    "writing",
    "speaking",
];

/** Tên một nhóm bước theo loại khối ("Từ vựng", "Hội thoại"…). */
export const tenBuoc = (kind: string) =>
    t(
        (LOAI_BUOC.includes(kind)
            ? `khoaHoc.buoc.${kind}`
            : "khoaHoc.buoc.khac") as Khoa,
    );

const TEN_CHUNG =
    /^(?:Lernziele|Wortschatz|Dialog|Grammatik|Übungen|Text|Lesen|Hören|Hörtext|Schreiben|Sprechen)(?: \d+)?$/;

/**
 * Tên hiện của một khối (giao diện L đợt 27): tên chung của dữ liệu ("Übungen · Exercises") thay bằng tên bước theo tiếng giao diện, trùng với chữ
 * trên nút "Tiếp: …"; khối có tên riêng thì giữ tên tiếng Đức. Không còn dòng nhỏ dịch tên ở dưới.
 */
export const tenKhoi = (k: {
    kind: string;
    title_de: string;
}): { chu: string; duc: boolean } =>
    TEN_CHUNG.test(k.title_de.trim())
        ? { chu: tenBuoc(k.kind), duc: false }
        : { chu: k.title_de, duc: true };

export type BuocHoc = {
    loai: "mo-dau" | "khoi";
    khoi?: KhoiKhoaHoc;
    /** Nhóm (khối liền nhau cùng loại), đếm từ 1; bước mở đầu là 0. */
    nhom: number;
    soNhom: number;
    /** Vị trí trong nhóm: [i, m], đếm từ 1. */
    trongNhom: [number, number];
    kind: string;
};

/** Các bước của một phần: bước mở đầu (khi có intro) rồi mỗi khối một bước. */
export function cacBuoc(
    p: Pick<PhanChiTiet["data"], "intro" | "blocks">,
): BuocHoc[] {
    const ds: BuocHoc[] = [];
    let nhom = 0;
    let truoc: string | null = null;
    for (const k of p.blocks) {
        if (k.kind !== truoc) nhom++;
        truoc = k.kind;
        ds.push({
            loai: "khoi",
            khoi: k,
            nhom,
            soNhom: 0,
            trongNhom: [0, 0],
            kind: k.kind,
        });
    }
    for (const b of ds) {
        const cung = ds.filter((x) => x.nhom === b.nhom);
        b.soNhom = nhom;
        b.trongNhom = [cung.indexOf(b) + 1, cung.length];
    }
    if (p.intro && p.intro.trim() !== "")
        ds.unshift({
            loai: "mo-dau",
            nhom: 0,
            soNhom: nhom,
            trongNhom: [1, 1],
            kind: "mo-dau",
        });
    return ds;
}

/** Bước mở mặc định (đếm từ 0): chưa xong khối nào thì bước đầu; không thì bước đầu có khối chưa xong; xong hết thì bước đầu. */
export function buocMacDinh(buoc: BuocHoc[], done: Set<string>): number {
    const coKhoi = buoc.filter((b) => b.khoi);
    if (!coKhoi.some((b) => done.has(b.khoi!.code))) return 0;
    const i = buoc.findIndex((b) => b.khoi && !done.has(b.khoi.code));
    return i < 0 ? 0 : i;
}

/** Đọc ?b= (đếm từ 1, hoặc "xong"): trả chỉ số từ 0, "xong", hay null khi thiếu hoặc sai. */
export function docBuoc(
    b: string | null,
    soBuoc: number,
): number | "xong" | null {
    if (b === null) return null;
    if (b === "xong") return "xong";
    if (!/^\d+$/.test(b)) return null;
    const n = Number(b);
    return n >= 1 && n <= soBuoc ? n - 1 : null;
}

const laDongBang = (d: string) => d.trim().startsWith("|");
const laDongGach = (d: string) =>
    /^\s*\|?[\s:|-]*-[\s:|-]*$/.test(d) && d.includes("-");

function oCuaDong(d: string): string[] {
    const o = d
        .trim()
        .split("|")
        .map((x) => x.trim());
    if (o[0] === "") o.shift();
    if (o.length > 0 && o[o.length - 1] === "") o.pop();
    return o;
}

/** Bảng markdown đầu tiên của body (dòng đầu, các dòng sau dòng gạch), kèm chữ trước và sau bảng. */
export function tachBang(
    body: string,
): { dau: string[]; dong: string[][]; truoc: string; sau: string } | null {
    const dong = body.split("\n");
    for (let i = 0; i + 1 < dong.length; i++) {
        if (!laDongBang(dong[i]) || !laDongGach(dong[i + 1])) continue;
        let j = i + 2;
        while (j < dong.length && laDongBang(dong[j])) j++;
        return {
            dau: oCuaDong(dong[i]),
            dong: dong.slice(i + 2, j).map(oCuaDong),
            truoc: dong.slice(0, i).join("\n").trim(),
            sau: dong.slice(j).join("\n").trim(),
        };
    }
    return null;
}

export type TuCuaBai = { de: string; nghia: string; ghiChu: string };

/** Bảng từ vựng (cột đầu "Deutsch"): mỗi dòng một từ. Không phải bảng từ thì null. */
export function tachTuVung(
    body: string | null,
): { tu: TuCuaBai[]; truoc: string; sau: string } | null {
    const b = body ? tachBang(body) : null;
    if (!b || !/^deutsch/i.test(b.dau[0] ?? "")) return null;
    const tu = b.dong
        .map((o) => ({
            de: o[0] ?? "",
            nghia: o[1] ?? "",
            ghiChu: o.slice(2).filter(Boolean).join(" · "),
        }))
        .filter((x) => x.de !== "");
    return { tu, truoc: b.truoc, sau: b.sau };
}

export type LuotLoi = { ai: string; de: string; dich: string };

/** Bảng hội thoại (cột đầu "Wer"): mỗi dòng một lượt lời; chữ trước bảng là cảnh. Không phải thì null. */
export function tachHoiThoai(
    body: string | null,
): { canh: string; luot: LuotLoi[]; sau: string } | null {
    const b = body ? tachBang(body) : null;
    if (!b || (b.dau[0] ?? "").toLowerCase() !== "wer") return null;
    const luot = b.dong
        .map((o) => ({ ai: o[0] ?? "", de: o[1] ?? "", dich: o[2] ?? "" }))
        .filter((x) => x.de !== "");
    return { canh: b.truoc, luot, sau: b.sau };
}

/** Cắt bài ngữ pháp thành trang tại các mốc "**1. …"; dưới hai mốc thì một trang. */
export function tachTrang(body: string): string[] {
    const dong = body.split("\n");
    const moc = dong.flatMap((d, i) =>
        /^\*\*\d+\.\s/.test(d.trim()) ? [i] : [],
    );
    if (moc.length < 2) return [body.trim()];
    const cat = [0, ...moc.slice(1), dong.length];
    return cat.slice(0, -1).map((a, k) =>
        dong
            .slice(a, cat[k + 1])
            .join("\n")
            .trim(),
    );
}

/** Mạo từ đứng đầu (der, die, das) và phần còn lại. */
export function maoTu(de: string): {
    mao: "der" | "die" | "das" | null;
    con: string;
} {
    const m = /^(der|die|das)\s+(.+)$/.exec(de.trim());
    return m
        ? { mao: m[1] as "der" | "die" | "das", con: m[2] }
        : { mao: null, con: de.trim() };
}

/** Chữ để đọc thành tiếng: bỏ đuôi số nhiều (", -n", ", ¨-e"), phần trong ngoặc và dấu *. */
export function chuDoc(de: string): string {
    return de
        .replace(/\([^)]*\)/g, " ")
        .replace(/\*/g, "")
        .replace(/,\s*(?:¨-?|-)[A-Za-zÄÖÜäöüß]*\.?\s*$/, "")
        .replace(/\s+/g, " ")
        .trim();
}

/** Lộ trình học đợt 3: làm lại các câu đang sai của các bộ (trình làm bài sẵn có, ?on=1). */
export function duongOnSai(slugs: string[], ve: string): string {
    return `/bai-tap/lam?bo=${slugs.map(encodeURIComponent).join(',')}&on=1&n=60&ve=${encodeURIComponent(ve)}`;
}

/** Cộng kết quả các bộ đã làm (answered > 0), lọc theo mã khối nếu có; slugSai: bộ còn câu sai. */
export function tongKetQua(
    sets: Record<string, KetQuaBo> | undefined,
    codes?: string[],
): { correct: number; scored: number; wrong: number; slugSai: string[] } {
    const kq = { correct: 0, scored: 0, wrong: 0, slugSai: [] as string[] };
    for (const [ma, b] of Object.entries(sets ?? {})) {
        if ((codes && !codes.includes(ma)) || b.answered === 0) continue;
        kq.correct += b.correct;
        kq.scored += b.scored;
        kq.wrong += b.wrong;
        if (b.wrong > 0 && !kq.slugSai.includes(b.slug)) kq.slugSai.push(b.slug);
    }
    return kq;
}

/** Trạng thái của bài tự kiểm: khong (không phải bài tự kiểm), chua-lam, chua-dat, dat. */
export function trangThaiTuKiem(k: KetQuaBo | undefined): 'khong' | 'chua-lam' | 'chua-dat' | 'dat' {
    if (!k || k.need === undefined) return 'khong';
    if (k.passed) return 'dat';
    return k.answered === 0 ? 'chua-lam' : 'chua-dat';
}
