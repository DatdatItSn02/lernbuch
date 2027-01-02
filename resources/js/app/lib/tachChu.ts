/** Tách câu thành chữ (bấm được) và phần xen giữa (khoảng trắng, dấu câu). Chữ gồm cả dấu nối và lược: "geht's", "E-Mail". */
export function tachChu(cau: string): { chu: string; laTu: boolean }[] {
    const ra: { chu: string; laTu: boolean }[] = [];
    let cuoi = 0;
    for (const m of cau.matchAll(/[\p{L}\p{M}\p{N}]+(?:['’-][\p{L}\p{M}\p{N}]+)*/gu)) {
        if (m.index > cuoi) ra.push({ chu: cau.slice(cuoi, m.index), laTu: false });
        ra.push({ chu: m[0], laTu: true });
        cuoi = m.index + m[0].length;
    }
    if (cuoi < cau.length) ra.push({ chu: cau.slice(cuoi), laTu: false });
    return ra;
}
