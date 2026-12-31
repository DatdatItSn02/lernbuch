// Markdown nhỏ của nội dung khoá học Đức–Anh (đợt 2, docs/viec-de-en-dot-2.md mục D1): chỉ bảng, danh sách, danh sách số,
// trích dẫn, đậm, nghiêng, đậm nghiêng. Ký tự khác để nguyên. Hàm thuần, vẽ bằng components/VanBanMd.tsx (không dùng HTML).

/** Một khối: đoạn (mỗi dòng một dòng hiện), danh sách, bảng (hàng đầu là tiêu đề khi có dòng |---|), trích dẫn. */
export type KhoiMd =
    | { kieu: 'doan'; dong: string[] }
    | { kieu: 'ds'; so: boolean; muc: string[] }
    | { kieu: 'bang'; dau: string[] | null; hang: string[][] }
    | { kieu: 'trich'; con: KhoiMd[] };

/** Một mảnh chữ trong dòng. */
export type ManhMd = { chu: string; dam: boolean; nghieng: boolean };

const LA_BANG = /^\s*\|/;
const LA_KE = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;
const LA_DS = /^\s*[-*] (.*)$/;
const LA_SO = /^\s*\d+[.)] (.*)$/;
const LA_TRICH = /^\s*>\s?(.*)$/;

/** Các ô của một dòng bảng: bỏ | ở hai đầu, tách theo |. */
function oBang(dong: string): string[] {
    const s = dong.trim().replace(/^\|/, '').replace(/\|$/, '');
    return s.split('|').map((o) => o.trim());
}

export function tachMd(chu: string): KhoiMd[] {
    const dong = (chu ?? '').replace(/\r\n?/g, '\n').split('\n');
    const ra: KhoiMd[] = [];
    let i = 0;
    while (i < dong.length) {
        const d = dong[i];
        if (d.trim() === '') {
            i++;
            continue;
        }
        if (LA_TRICH.test(d)) {
            const trong: string[] = [];
            while (i < dong.length && LA_TRICH.test(dong[i])) trong.push((dong[i++].match(LA_TRICH) as RegExpMatchArray)[1]);
            ra.push({ kieu: 'trich', con: tachMd(trong.join('\n')) });
            continue;
        }
        if (LA_BANG.test(d)) {
            const cacDong: string[] = [];
            while (i < dong.length && LA_BANG.test(dong[i])) cacDong.push(dong[i++]);
            const coDau = cacDong.length > 1 && LA_KE.test(cacDong[1]);
            const dau = coDau ? oBang(cacDong[0]) : null;
            const hang = cacDong.filter((x, n) => !(coDau && n <= 1) && !LA_KE.test(x)).map(oBang);
            ra.push({ kieu: 'bang', dau: dau && dau.some((o) => o !== '') ? dau : null, hang });
            continue;
        }
        const ds = LA_DS.test(d) ? LA_DS : LA_SO.test(d) ? LA_SO : null;
        if (ds) {
            const muc: string[] = [];
            while (i < dong.length && ds.test(dong[i])) muc.push((dong[i++].match(ds) as RegExpMatchArray)[1]);
            ra.push({ kieu: 'ds', so: ds === LA_SO, muc });
            continue;
        }
        const doan: string[] = [];
        while (i < dong.length && dong[i].trim() !== '' && !LA_BANG.test(dong[i]) && !LA_TRICH.test(dong[i]) && !LA_DS.test(dong[i]) && !LA_SO.test(dong[i])) {
            doan.push(dong[i++].trim());
        }
        ra.push({ kieu: 'doan', dong: doan });
    }
    return ra;
}

// Trong đậm được có đoạn *nghiêng*, trong nghiêng được có đoạn **đậm** (nội dung khoá học: "**3. *sein*.**"),
// kể cả khi câu nghiêng mở đầu bằng chữ đậm ("***Wenn** ich krank bin, …*").
const MANH =
    /\*\*\*([^*\n]+?)\*\*\*|(?<![*\w])\*(\*\*[^*\s][^*\n]*?\*\*(?:[^*\n]|\*\*[^*\n]+?\*\*)*?)(?<!\s)\*(?![*\w])|\*\*((?:[^*\n]|\*(?!\*)[^*\n]+?\*(?=\*\*(?!\*)|[^*]))+?)\*\*|(?<![*\w])\*(?![\s*])((?:[^*\n]|\*\*[^*\n]+?\*\*)+?)(?<!\s)\*(?![*\w])/g;

/** Chữ trong một dòng thành mảnh thường, đậm, nghiêng, đậm nghiêng; đậm lồng nghiêng (và ngược lại) ra đủ hai. Dấu * lẻ để nguyên. */
export function manhMd(chu: string, dam = false, nghieng = false): ManhMd[] {
    const ra: ManhMd[] = [];
    let cuoi = 0;
    for (const m of chu.matchAll(MANH)) {
        if (m.index > cuoi) ra.push({ chu: chu.slice(cuoi, m.index), dam, nghieng });
        if (m[1] !== undefined) ra.push({ chu: m[1], dam: true, nghieng: true });
        else if (m[3] !== undefined) ra.push(...manhMd(m[3], true, nghieng));
        else ra.push(...manhMd(m[2] ?? m[4], dam, true));
        cuoi = m.index + m[0].length;
    }
    if (cuoi < chu.length) ra.push({ chu: chu.slice(cuoi), dam, nghieng });
    return ra;
}
