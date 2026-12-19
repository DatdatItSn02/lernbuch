// Lộ trình học đợt 4: bài kiểm tra xếp trình độ (docs/viec-lo-trinh-hoc-dot-4.md mục 3.1). Hàm thuần.

/** Một vòng (một cấp): số câu đúng, đã làm, tổng câu của vòng, số câu cần đúng, đạt hay không. */
export type Vong = { level: number; dung: number; daLam: number; tong: number; need: number; dat: boolean };

/** Sau mỗi câu: còn làm tiếp, đã vững (đủ need câu đúng), hay trượt (không thể đủ nữa, hết câu, hoặc vòng không có câu). */
export function trangThaiVong(dung: number, sai: number, tong: number, need: number): 'tiep' | 'dat' | 'truot' {
    if (tong === 0) return 'truot';
    if (dung >= need) return 'dat';
    if (sai > tong - need) return 'truot';
    if (dung + sai >= tong) return 'truot';
    return 'tiep';
}

/** Cấp gợi ý: cấp của vòng đầu tiên không đạt; đạt hết thì cấp của vòng cuối; chưa có vòng nào thì null. */
export function capGoiY(vong: Vong[]): number | null {
    if (vong.length === 0) return null;
    return (vong.find((v) => !v.dat) ?? vong[vong.length - 1]).level;
}

/** Cấp kế trong danh sách cấp (xếp tăng); hết thì null. */
export function capKe(level: number, levels: number[]): number | null {
    return [...levels].sort((a, b) => a - b).find((l) => l > level) ?? null;
}
