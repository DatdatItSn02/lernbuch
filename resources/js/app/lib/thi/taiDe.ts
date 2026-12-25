// Chế độ thi (đề thi thử đợt 26): tải nội dung mọi phần của đề bằng các API sẵn có (GET doc/{id}, nghe/{id}, viet/{id},
// noi/{id}) rồi dựng tờ đề. Trang bìa tải trước ngay khi mở; trình thi chỉ mở khi đề đã tải đủ, để giữa giờ thi không phải chờ mạng.
import { api } from '../api';
import type { DeChiTiet } from '../deLuyen';
import { duongNoiDung, taoDeThi, type DeThi, type NoiDungPhan } from './deThi';

const daTai = new Map<number, { khuon: string; thi: DeThi }>();
const dangTai = new Map<string, Promise<DeThi>>();

/** Khuôn của đề: những gì quyết định tờ đề (các phần, phần thi, số phút, thang điểm). Đề đổi khuôn thì dựng lại tờ đề. */
const khuon = (de: DeChiTiet) => JSON.stringify([de.id, de.title, de.intro, de.minutes, de.pass_percent, de.parts, de.format ?? null, de.scoring ?? null]);

/** Tờ đề đã tải của một đề (trong lần mở app này); chưa có thì null. */
export const deThiDaTai = (id: number): DeThi | null => daTai.get(id)?.thi ?? null;

/**
 * Tải mọi phần của đề (song song) và dựng tờ đề. Gọi nhiều lần cùng lúc thì dùng chung một lượt tải; lỗi thì lần sau tải lại. Tờ
 * đề đã dựng được dùng lại khi đề còn nguyên khuôn; đề vừa được sửa ở máy chủ (thêm bớt phần, đổi số phút) thì dựng lại.
 */
export function taiDeThi(de: DeChiTiet): Promise<DeThi> {
    const k = khuon(de);
    const co = daTai.get(de.id);
    if (co?.khuon === k) return Promise.resolve(co.thi);
    const dang = dangTai.get(k);
    if (dang) return dang;
    const viec = (async () => {
        try {
            const ds = await Promise.all(de.parts.map(async (p) => [p.id, (await api.lay<{ data: NoiDungPhan }>(duongNoiDung(p))).data] as const));
            const thi = taoDeThi(de, new Map(ds));
            daTai.set(de.id, { khuon: k, thi });
            return thi;
        } finally {
            dangTai.delete(k);
        }
    })();
    dangTai.set(k, viec);
    return viec;
}

/** Chỉ dùng trong test. */
export function quenDeThiChoTest(): void {
    daTai.clear();
    dangTai.clear();
}
