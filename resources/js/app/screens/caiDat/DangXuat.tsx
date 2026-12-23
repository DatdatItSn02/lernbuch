import { LogOut } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { t } from '../../i18n';
import { donMay } from '../../lib/offline';

/**
 * Đăng xuất bằng trang của máy chủ; trước đó gửi nốt lượt chấm và dọn dữ liệu của người này trên máy (chủ đề đã tải,
 * bản lưu khi mất mạng), để người dùng máy sau không thấy. Không có mạng thì không đăng xuất được: báo như vậy.
 */
export function DangXuat() {
    const [tinh, setTinh] = useState<'yen' | 'dang-don' | 'can-mang'>('yen');
    const onSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (tinh === 'dang-don') return;
        if (!navigator.onLine) {
            setTinh('can-mang');
            return;
        }
        const form = e.currentTarget;
        setTinh('dang-don');
        void donMay().finally(() => form.submit());
    };
    return (
        <form method="post" action="/dang-xuat" onSubmit={onSubmit} className="mt-3">
            <input type="hidden" name="_token" value={document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? ''} />
            <button type="submit" disabled={tinh === 'dang-don'} className="flex min-h-13 w-full items-center gap-3.5 rounded-md px-3.5 font-bold text-pen hover:bg-sunken disabled:opacity-60">
                <LogOut size={20} aria-hidden="true" className="shrink-0" />
                {t('caiDat.dangXuat')}
            </button>
            <p role="status" className="mt-1 px-3.5 text-label text-ink-2 empty:hidden">
                {tinh === 'dang-don' ? t('caiDat.dangDon') : tinh === 'can-mang' ? t('caiDat.canMang') : null}
            </p>
        </form>
    );
}
