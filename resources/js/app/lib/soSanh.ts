// So hai bài viết theo từ (G5 tuần 6): dãy con chung dài nhất, gộp các từ liền nhau cùng loại thành một mảnh.

export type ManhSoSanh = { loai: 'giu' | 'bo' | 'them'; chu: string };

export const SO_TU_TOI_DA = 600;

export function soSanhTu(truoc: string, sau: string): ManhSoSanh[] {
    const a = truoc.split(/\s+/).filter(Boolean);
    const b = sau.split(/\s+/).filter(Boolean);
    if (a.length > SO_TU_TOI_DA || b.length > SO_TU_TOI_DA) return [];

    // d[i][j]: độ dài dãy con chung dài nhất của a[i..] và b[j..]
    const d = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) {
        for (let j = b.length - 1; j >= 0; j--) {
            d[i][j] = a[i] === b[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
        }
    }

    const ra: ManhSoSanh[] = [];
    const day = (loai: ManhSoSanh['loai'], tu: string) => {
        const cuoi = ra[ra.length - 1];
        if (cuoi && cuoi.loai === loai) cuoi.chu += ` ${tu}`;
        else ra.push({ loai, chu: tu });
    };
    let i = 0;
    let j = 0;
    while (i < a.length || j < b.length) {
        if (i < a.length && j < b.length && a[i] === b[j]) {
            day('giu', a[i]);
            i++;
            j++;
        } else if (j < b.length && (i >= a.length || d[i][j + 1] >= d[i + 1][j])) {
            day('them', b[j]);
            j++;
        } else {
            day('bo', a[i]);
            i++;
        }
    }
    return ra;
}
