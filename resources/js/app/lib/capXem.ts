// Trình độ của các danh sách luyện kỹ năng (đợt 27i, docs/viec-giao-dien-l-dot-27.md mục 13): mặc định là trình độ đang học theo lộ
// trình, đổi bằng phiếu trình độ. Lựa chọn nằm trên địa chỉ (?cap=), không lưu.
import { useLocation, useSearchParams } from 'react-router';
import { TEN_CAP } from './noiDung';
import { rung } from './rung';

/** Chỗ đang học theo lộ trình, máy chủ trả kèm mỗi danh sách (meta.current). chapter: mã chương của bài học tiếp ("K03"). */
export type DangHoc = { level: number; chapter: string | null };

const CAP = Object.values(TEN_CAP);
/** ?cap= của "Mọi cấp". */
export const MOI_CAP = 'tat-ca';

/** Số của cấp: "A1" là 1; tên lạ là 0. */
export const soCuaCap = (ten: string) => CAP.indexOf(ten) + 1;

/** Các cấp có mặt trong danh sách, từ thấp lên cao. */
export function cacCapCo(ds: { level: string | null }[]): string[] {
    const co = new Set(ds.map((b) => b.level));
    return CAP.filter((c) => co.has(c));
}

/** Đọc ?cap=: tên cấp ("A2") hay số như địa chỉ cũ ("2"); "Mọi cấp" là ''; không có hay lạ thì null. */
export function docCapXem(chu: string | null): string | null {
    if (chu === MOI_CAP) return '';
    const ten = chu && /^[1-6]$/.test(chu) ? TEN_CAP[Number(chu)] : chu;
    return ten && CAP.includes(ten) ? ten : null;
}

/**
 * Cấp mở sẵn: trình độ đang học; danh sách không có cấp đó thì cấp gần nhất phía dưới, không nữa thì cấp thấp nhất. Chỉ có một cấp
 * (hay không bài nào ghi cấp) thì không lọc: ''.
 */
export function capMoSan(cac: string[], dangHoc: DangHoc | null | undefined): string {
    if (cac.length < 2) return '';
    if (!dangHoc) return cac[0] ?? '';
    return cac.filter((c) => soCuaCap(c) <= dangHoc.level).pop() ?? cac[0] ?? '';
}

/**
 * Cấp đang xem ('' là mọi cấp) và hàm đổi. Đổi về cấp mở sẵn thì bỏ tham số, để lần sau vào lại vẫn theo lộ trình. giu: các tham số
 * khác của địa chỉ được giữ lại khi đổi cấp.
 */
export function useCapXem(cac: string[], dangHoc: DangHoc | null | undefined, giu: readonly string[] = []): [string, (cap: string) => void] {
    const [params, setParams] = useSearchParams();
    const { state } = useLocation();
    const san = capMoSan(cac, dangHoc);
    const hoi = docCapXem(params.get('cap'));
    const cap = hoi === '' || (hoi && cac.includes(hoi)) ? hoi : san;
    const dat = (moi: string) => {
        rung('chon');
        const con = Object.fromEntries(giu.map((k) => [k, params.get(k)]).filter((x): x is [string, string] => x[1] !== null));
        setParams({ ...con, ...(moi === san ? {} : { cap: moi || MOI_CAP }) }, { replace: true, state });
    };
    return [cap, dat];
}
