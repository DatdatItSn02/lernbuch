// Đường quay lại (đợt 27e): màn mở từ giữa một bài đang học thì nút quay lại về đúng bước đó, không về danh sách.
// Hai cách mang đường về: ?ve= trên địa chỉ (từ bài của lộ trình, phiên bài tập) và state của lịch sử (giữa các màn trong app).
import { useLocation, useSearchParams } from 'react-router';

/** Chỉ nhận đường dẫn trong app: "/…", không phải "//máy-khác", "/\máy-khác" hay chuỗi có ký tự điều khiển. */
export function docVe(ve: unknown): string | null {
    // eslint-disable-next-line no-control-regex
    return typeof ve === 'string' && /^\/(?![/\\])[^\\\u0000-\u001f]*$/.test(ve) ? ve : null;
}

export const duongVe = (ve: string | null, macDinh: string): string => docVe(ve) ?? macDinh;

/** Thêm ?ve= vào một đường dẫn, giữ tham số đang có; ve rỗng thì để nguyên. */
export function kemVe(duong: string, ve: string | null | undefined): string {
    if (!ve) return duong;
    return `${duong}${duong.includes('?') ? '&' : '?'}${new URLSearchParams({ ve }).toString()}`;
}

/** Trạng thái lịch sử của một link: tu là đường của màn đang mở. qua: link sang màn cùng loại (từ sau, bài sau), vẫn về màn cũ. */
export type TuDau = { tu: string; qua?: boolean };

/** Bài của lộ trình ở đâu đó trên đường về (kể cả khi đứng giữa là màn chủ đề hay bài nghe). */
export function baiDangHoc(ve: string | null): string | null {
    let nay = docVe(ve);
    for (let i = 0; nay && i < 4; i++) {
        if (nay.startsWith('/khoa-hoc/')) return nay;
        nay = docVe(new URLSearchParams(nay.split('?')[1] ?? '').get('ve'));
    }
    return null;
}

/** ?ve= của màn đang mở (đường về một bài hay một phiên). */
export function useVe(): string | null {
    return docVe(useSearchParams()[0].get('ve'));
}

/** Màn này mở từ đâu: ?ve= trước, rồi tới trạng thái lịch sử. truoc: màn đó đứng ngay trước trong lịch sử nên lùi một bước là tới. */
export function useTuDau(): { duong: string | null; truoc: boolean } {
    const ve = useVe();
    const s = useLocation().state as Partial<TuDau> | null;
    const tu = docVe(s?.tu);
    const duong = ve ?? tu;
    return { duong, truoc: duong !== null && duong === tu && s?.qua !== true };
}

/** Đường của màn đang mở, kèm bộ lọc và ?ve= của nó. */
export function useDuongNay(): string {
    const { pathname, search } = useLocation();
    return pathname + search;
}
