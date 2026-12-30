// Chữ để đọc thành tiếng của một văn bản dài (bài đọc, đoạn văn của khoá học, bài mẫu) và của câu bài tập đã làm xong.
// Bộ gom chữ để tạo file giọng (gomGiong.ts) dùng đúng các hàm này: đổi cách cắt câu thì phải chạy lại workflow giong-doc.
import type { LoaiCau } from './baiTap';
import { laLoiGiang } from './soanMd';

/** Dấu chấm không hết câu: chữ viết tắt, một chữ cái, số thứ tự ("am 3. Mai", "der 2. Weltkrieg"). */
const CHUA_HET = /(?:^|[\s(„"“])(?:\p{L}|\d{1,2}|Dr|Prof|Nr|Str|St|Hr|Fr|Tel|Abs|Art|Bd|Kap|Mio|Mrd|ca|bzw|bspw|evtl|ggf|inkl|zzgl|max|min|vgl|geb|jdn|jdm|etw)\.$/u;

export type DoanCau = { text: string; tu: number; den: number };

/** Cắt một đoạn thành câu, kèm vị trí trong đoạn để tô sáng câu đang đọc. Xuống dòng luôn hết câu. */
export function catCau(chu: string): DoanCau[] {
    const ra: DoanCau[] = [];
    let dau = 0;
    const het = (den: number) => {
        const tho = chu.slice(dau, den);
        const text = tho.trim();
        if (/\p{L}/u.test(text)) {
            const tu = dau + (tho.length - tho.trimStart().length);
            ra.push({ text, tu, den: tu + text.length });
        }
        dau = den;
    };
    for (const m of chu.matchAll(/\n+|[.!?…]+["“”»«')\]]*(?=\s)/gu)) {
        const cuoi = m.index + m[0].length;
        if (m[0].startsWith('\n')) {
            het(m.index);
            dau = cuoi;
            continue;
        }
        // Câu sau phải mở bằng chữ hoa, số hay ngoặc kép: "z. B. ein", "… und" chưa hết câu
        if (!/^\s+["„“»«(–—-]*\s*[\p{Lu}\d]/u.test(chu.slice(cuoi))) continue;
        if (m[0] === '.' && CHUA_HET.test(chu.slice(dau, cuoi))) continue;
        het(cuoi);
    }
    het(chu.length);
    return ra;
}

export type CauBaiDoc = DoanCau & { doan: number };

/** Mọi câu của một bài đọc theo thứ tự, kèm số đoạn; tiêu đề phụ ("## …") cũng đọc. Vị trí tính trên đoạn đã bỏ "## ". */
export const cauCuaBaiDoc = (doan: readonly string[]): CauBaiDoc[] => doan.flatMap((d, i) => catCau(d.startsWith('## ') ? d.slice(3) : d).map((c) => ({ ...c, doan: i })));

/** Bỏ dấu Markdown; ghi chú nghiêng trong ngoặc "*(Sachtext)*" và số chỗ trống "(1)" không đọc. */
const boMd = (d: string) =>
    d
        .replace(/\*\(.*?\)\*/g, ' ')
        .replace(/\(\d+\)/g, ' ')
        .replace(/\*+/g, '')
        .replace(/\s+/g, ' ')
        .trim();

/**
 * Các câu tiếng Đức của một đoạn văn khoá học (khối "text"): phần trong khung trích ("> …") là bài văn, lời dặn đứng ngoài thì không đọc.
 * Không có khung trích, hay có bảng trong khung thì trả rỗng: màn không hiện nút nghe.
 */
export function cauCuaVanBan(body: string): string[] {
    const trich = body.split('\n').filter((d) => /^\s*>/.test(d)).map((d) => d.replace(/^\s*>\s?/, ''));
    if (trich.some((d) => /^\s*\|/.test(d))) return [];
    const cau = trich.flatMap((d) => catCau(boMd(d.replace(/^\s*(?:[-*]|\d+[.)])\s+/, '').replace(/^#+\s+/, ''))).map((c) => c.text));
    return cau.some(laLoiGiang) ? [] : cau;
}

const TU_HOI = /^(?:Wer|Wen|Wem|Wessen|Was|Wann|Wo|Woher|Wohin|Warum|Weshalb|Wieso|Wie|Welche[rsnm]?|Wo(?:ran|rauf|rüber|rum|für|mit|von|vor|zu|durch))\s+(?!.*,\s)/u;

/** Từ mấy chữ trở lên thì đáng nghe cả câu; ngắn hơn là một từ hay một đuôi vừa điền. */
const TU_IT_NHAT = 3;

/**
 * Câu tiếng Đức hoàn chỉnh của một câu bài tập, để nghe sau khi trả lời: đề có một chỗ trống thì điền đáp án vào và bỏ lời gợi ý trong ngoặc;
 * đề không có chỗ trống (dịch, xếp câu, viết lại) thì là chính đáp án. Không ra câu tiếng Đức nào thì null.
 */
export function cauDeNghe(c: { kind: LoaiCau; prompt: string; answers: readonly string[] }): string | null {
    const dap = (c.answers[0] ?? '').trim();
    if (dap === '' || c.kind === 'open') return null;
    // "der Tisch → die ____", "anmelden → die ____": nghe cả cặp "der Tisch, die Tische"
    const cap = /^((?:der |die |das )?\p{L}[\p{L}-]*) → (der|die|das) _{2,}$/u.exec(c.prompt.trim());
    if (cap && /^\p{L}[\p{L}-]*$/u.test(dap)) return `${cap[1]}, ${cap[2]} ${dap}`;
    const trong = c.prompt.match(/_{2,}/g)?.length ?? 0;
    if (trong > 1 || (trong === 0 && c.kind === 'mc')) return null;
    const tho = (trong === 1 ? c.prompt.replace(/_{2,}/, () => (/^[-–]/.test(dap) ? dap.slice(1) : dap)).replace(/\s*\([^()]*\)/g, ' ') : dap)
        .replace(/\*+/g, '')
        .replace(/\s+/g, ' ')
        .replace(/\s+([.,!?;:])/g, '$1')
        .trim();
    // Đáp án xếp câu hay thiếu dấu hết câu: thêm vào để giọng lên xuống cho đúng
    const cau = /^\p{Lu}/u.test(tho) && !/[.!?…:]["“”»]*$/.test(tho) && tho.split(' ').length >= TU_IT_NHAT ? tho + (TU_HOI.test(tho) ? '?' : '.') : tho;
    if (/[_|/→=]/.test(cau) || cau.length > 300) return null;
    if ((cau.match(/\p{L}+/gu)?.length ?? 0) < TU_IT_NHAT || laLoiGiang(cau)) return null;
    return cau;
}
