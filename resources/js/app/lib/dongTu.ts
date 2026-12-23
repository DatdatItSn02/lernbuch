// Dạng của động từ (bảng động từ, đợt 27i).

export type ManhTu = { chu: string; tienTo: boolean };

/**
 * Tách tiền tố của động từ tách ra khỏi một dạng để tô màu: "abbauen" → ab|bauen, "baut ab" → baut |ab, "hat abgebaut" → hat |ab|gebaut.
 * Mỗi chữ xét riêng, nên dạng có hai cách ("hat abgewogen / hat abgewägt") cũng đúng. Không có tiền tố thì trả nguyên một mảnh.
 */
export function tachTienTo(chu: string, tienTo: string | null): ManhTu[] {
    const p = tienTo?.trim().toLowerCase();
    if (!p) return [{ chu, tienTo: false }];
    const ra: ManhTu[] = [];
    const them = (x: string, on: boolean) => {
        const cuoi = ra.at(-1);
        if (x === '') return;
        if (cuoi && cuoi.tienTo === on) cuoi.chu += x;
        else ra.push({ chu: x, tienTo: on });
    };
    for (const tu of chu.split(/(\s+)/)) {
        const co = tu.toLowerCase().startsWith(p);
        them(co ? tu.slice(0, p.length) : '', true);
        them(co ? tu.slice(p.length) : tu, false);
    }
    return ra;
}
