// Lộ trình học đợt 2: trình học từng bước (docs/viec-lo-trinh-hoc-dot-2.md mục 1, 3). Hàm thuần.
import { t, type Khoa } from "../i18n";
import type { KetQuaBo, KhoiKhoaHoc, PhanChiTiet } from "./khoaHoc";
import { rongBang } from "./mauNguPhap";
import { tachDiem } from "./soanMd";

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
    /** Lời thoại của bài nghe (29/12): không còn là một bước riêng, nghe và làm câu hỏi ở cùng một màn; xong bước này là xong cả hai. */
    kem?: KhoiKhoaHoc;
    /** Nhóm (khối liền nhau cùng loại), đếm từ 1; bước mở đầu là 0. */
    nhom: number;
    soNhom: number;
    /** Vị trí trong nhóm: [i, m], đếm từ 1. */
    trongNhom: [number, number];
    kind: string;
};

/** Lời mở đầu chỉ là một câu ngắn (cách tổ chức chương) thì không đứng thành một màn riêng. */
const MO_DAU_NGAN = 160;

/** Các bước của một phần: bước mở đầu (khi có intro) rồi mỗi khối một bước. */
export function cacBuoc(
    p: Pick<PhanChiTiet["data"], "intro" | "blocks">,
): BuocHoc[] {
    const ds: BuocHoc[] = [];
    let nhom = 0;
    let truoc: string | null = null;
    for (const k of p.blocks) {
        const cuoi = ds[ds.length - 1];
        if (k.kind === "script" && cuoi?.kind === "listening" && cuoi.khoi?.set && !cuoi.kem) {
            cuoi.kem = k;
            continue;
        }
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
    const moDau = p.intro?.trim() ?? "";
    if (moDau !== "" && (ds.length === 0 || moDau.length > MO_DAU_NGAN))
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

/** Một trang của bước Ngữ pháp, Phát âm hay Landeskunde: tên của điểm (hay của mục) và nội dung của nó. */
export type TrangHoc = { so: number | null; ten: string | null; body: string };

/** Đoạn mở đầu bằng tên in đậm có dấu chấm ("**Opening hours (Öffnungszeiten).** Many shops …"). */
const TEN_MUC = /^\*\*(?!\d+\.\s)((?:[^*]|\*(?!\*))+?[.!?])\*\*(?:\s+(.*))?$/;

/** Bài Phát âm, Landeskunde: mỗi tên in đậm đầu đoạn mở một mục. Dưới hai mục thì cả bài là một trang. */
function tachMuc(body: string): TrangHoc[] {
    const ra: TrangHoc[] = [];
    let dauDoan = true;
    for (const d of body.trim().split("\n")) {
        const m = dauDoan ? TEN_MUC.exec(d.trim()) : null;
        if (m) ra.push({ so: null, ten: m[1].replace(/\.$/, ""), body: m[2] ?? "" });
        else if (ra.length === 0) ra.push({ so: null, ten: null, body: d });
        else ra[ra.length - 1].body += `\n${d}`;
        dauDoan = d.trim() === "";
    }
    const gon = ra.map((x) => ({ ...x, body: x.body.trim() })).filter((x) => x.ten !== null || x.body !== "");
    return gon.filter((x) => x.ten !== null).length < 2 ? [{ so: null, ten: null, body: body.trim() }] : gon;
}

/** Các trang của một bước đọc. Bài ngữ pháp giữ dòng tên ở đầu body (VanBanMd bỏ bằng boDiem). */
export function cacTrang(kieu: string, body: string): TrangHoc[] {
    if (kieu !== "grammar") return tachMuc(body);
    return tachTrang(body).map((x) => {
        const d = tachDiem(x.split("\n", 1)[0]);
        return { so: d?.so ?? null, ten: d?.ten ?? null, body: x };
    });
}

/** Bài có bảng xếp cặp nhiều lần theo bề ngang ("Letter | Name | Letter | Name"): vẽ thành lưới ô nghe (LuoiNghe.tsx). */
export function coBangCap(body: string): boolean {
    const d = tachBang(body)?.dau ?? [];
    return d.length >= 4 && d.length % 2 === 0 && d[0] !== "" && d.every((x, j) => x === d[j % 2]);
}

/** Ước chiều cao (px) của một đoạn Markdown trong cột rộng chừng 540px, để biết hai điểm có đứng cạnh nhau được trên một màn không. */
export function uocCao(body: string): number {
    // Lưới ô cần hết bề ngang màn: không xếp cạnh điểm khác
    if (coBangCap(body)) return 2000;
    let cao = 0;
    for (const d of body.split("\n")) {
        const s = d.trim();
        if (s === "" || laDongGach(s)) continue;
        if (laDongBang(s)) {
            const o = oCuaDong(s);
            const kyTu = 54 / Math.max(1, o.length);
            cao += 20 + 26 * Math.max(1, ...o.map((x) => Math.ceil(x.replace(/\*/g, "").length / kyTu)));
        } else cao += (s.startsWith(">") ? 34 : 14) + 27 * Math.ceil(s.length / 58);
    }
    return cao;
}

/** Có bảng không nằm gọn trong nửa màn (cột chừng 486px): điểm đó đứng một mình, bảng trải hết bề ngang. */
export function coBangRong(body: string): boolean {
    const nhom: number[][] = [];
    let moi = true;
    for (const d of body.split("\n")) {
        const s = d.trim();
        if (!laDongBang(s)) {
            moi = true;
            continue;
        }
        if (laDongGach(s)) continue;
        if (moi) nhom.push([]);
        moi = false;
        const cot = nhom[nhom.length - 1];
        oCuaDong(s).forEach((o, i) => (cot[i] = Math.max(cot[i] ?? 0, o.replace(/\*/g, "").length)));
    }
    return nhom.some((cot) => rongBang(cot) > 470);
}

/** Màn rộng: hai điểm ngữ pháp liền nhau, đều vừa một cột, thì đứng cạnh nhau. Trả các nhóm chỉ số trang. */
export function gomTrang(ds: TrangHoc[], rong: boolean, caoCot = 540): number[][] {
    const ra: number[][] = [];
    for (let i = 0; i < ds.length; i++) {
        const mot = (x: TrangHoc) => uocCao(x.body) <= caoCot && !coBangRong(x.body);
        const cap = rong && i + 1 < ds.length && mot(ds[i]) && mot(ds[i + 1]);
        ra.push(cap ? [i, i + 1] : [i]);
        if (cap) i++;
    }
    return ra;
}

export type TongQuan = { dau: string; tomTat: string | null; lam: string[]; cau: { chu: string; dap: boolean }[] };

/**
 * Bài Überblick (29/12): lời dẫn, các việc làm được sau chương, các câu hay dùng (hỏi rồi đáp). Các hàng khác của bảng (Ngữ pháp, Thời gian, Kỳ
 * thi) không vẽ ở đây: trang chương đã có phần ngữ pháp. Bài không theo khuôn đó thì null (vẽ như Markdown thường).
 */
export function tachTongQuan(body: string): TongQuan | null {
    const b = tachBang(body);
    if (!b || b.dau.some((o) => o !== "")) return null;
    const lam = (b.dong[0]?.[1] ?? "").split(" · ").map((x) => x.trim()).filter(Boolean);
    const cau = b.sau.split("\n").flatMap((d) => {
        const chu = /^[-*]\s+(.+)$/.exec(d.trim())?.[1];
        if (!chu) return [];
        const phan = chu.split(/\s+—\s+/).filter((x) => x.trim() !== "");
        return phan.map((x, i) => ({ chu: x.trim(), dap: i > 0 && phan[0].trim().endsWith("?") }));
    });
    const tomTat = /^\*(?:In short|Tóm tắt):\s*(.+)\*$/m.exec(b.sau)?.[1] ?? null;
    return lam.length > 1 && cau.length > 1 && b.truoc !== "" ? { dau: b.truoc, tomTat, lam, cau } : null;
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
