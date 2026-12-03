// G3 tuần 8: tải dữ liệu của tôi (một file JSON), xin xoá tài khoản, đồng ý Điều khoản và Quyền riêng tư.
import { api, LoiApi } from './api';

/** Tên file trong Content-Disposition (attachment; filename=... hoặc filename="..."); không có thì tên mặc định. */
export function tenFileTai(dau: string | null): string {
    const m = dau ? /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(dau) : null;
    return m ? decodeURIComponent(m[1]) : 'lernbuch-du-lieu.json';
}

/** Tải file JSON dữ liệu của người đang đăng nhập rồi để trình duyệt lưu. Lỗi là LoiApi (429: tải quá nhiều, 0: mất mạng). */
export async function taiDuLieu(): Promise<void> {
    let r: Response;
    try {
        r = await fetch('/api/v1/toi/du-lieu', {
            credentials: 'same-origin',
            headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        });
    } catch {
        throw new LoiApi(0, 'mat_mang');
    }
    if (!r.ok) {
        const json = (await r.json().catch(() => null)) as { code?: string; message?: string } | null;
        throw new LoiApi(r.status, json?.code ?? null, {}, json?.message);
    }
    const blob = await r.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = tenFileTai(r.headers.get('Content-Disposition'));
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
}

/** Xin xoá tài khoản; trả mốc sẽ xoá hẳn (giây Unix). Sai email, mật khẩu: LoiApi 422 có lỗi ô. */
export async function xinXoa(email: string, password?: string): Promise<number> {
    const r = await api.gui<{ data: { due_at: number } }>('/toi/xoa-tai-khoan', password === undefined ? { email } : { email, password });
    return r.data.due_at;
}

export async function dongYDieuKhoan(): Promise<void> {
    await api.sua<null>('/toi/dong-y-dieu-khoan', {});
}
