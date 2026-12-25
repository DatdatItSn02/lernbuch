// Chế độ thi (đề thi thử đợt 26): tải nội dung mọi phần của đề bằng các API sẵn có (GET doc/{id}, nghe/{id}, viet/{id},
// noi/{id}) rồi dựng tờ đề. Trang bìa tải trước ngay khi mở; trình thi chỉ mở khi đề đã tải đủ, để giữa giờ thi không phải chờ mạng.
import { api } from '../api';
import type { DeChiTiet } from '../deLuyen';
import { duongNoiDung, taoDeThi, type DeThi, type NoiDungPhan } from './deThi';

const daTai = new Map<number, DeThi>();
const dangTai = new Map<number, Promise<DeThi>>();

/** Tờ đề đã tải của một đề (trong lần mở app này); chưa có thì null. */
export const deThiDaTai = (id: number): DeThi | null => daTai.get(id) ?? null;

/** Tải mọi phần của đề (song song) và dựng tờ đề. Gọi nhiều lần cùng lúc thì dùng chung một lượt tải; lỗi thì lần sau tải lại. */
export function taiDeThi(de: DeChiTiet): Promise<DeThi> {
    const co = daTai.get(de.id);
    if (co) return Promise.resolve(co);
    const dang = dangTai.get(de.id);
    if (dang) return dang;
    const viec = (async () => {
        try {
            const ds = await Promise.all(de.parts.map(async (p) => [p.id, (await api.lay<{ data: NoiDungPhan }>(duongNoiDung(p))).data] as const));
            const thi = taoDeThi(de, new Map(ds));
            daTai.set(de.id, thi);
            return thi;
        } finally {
            dangTai.delete(de.id);
        }
    })();
    dangTai.set(de.id, viec);
    return viec;
}

/** Chỉ dùng trong test. */
export function quenDeThiChoTest(): void {
    daTai.clear();
    dangTai.clear();
}
