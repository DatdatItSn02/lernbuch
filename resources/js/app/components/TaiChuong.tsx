import { CircleCheck, Download, RotateCw, Trash2 } from 'lucide-react';
import { OfflineCanGoi } from './Goi';
import { coOffline } from '../lib/goi';
import { useTaiKhoan } from '../state/taiKhoan';
import { useState } from 'react';
import { useCoMang } from '../lib/mang';
import { cacChuongTai, taiChuong, xoaChuongTai, type ChuongTai } from '../lib/taiVe';
import { ngonNgu, t } from '../i18n';

type TrangThai = { kieu: 'chua' } | { kieu: 'dang-tai'; xong: number; tong: number } | { kieu: 'xong'; chuong: ChuongTai } | { kieu: 'loi' };

const NUT = 'inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-label font-semibold transition-colors duration-200';
const gio = (luc: number) =>
    new Intl.DateTimeFormat(ngonNgu(), {
        dateStyle: 'short',
        timeStyle: 'short',
    }).format(new Date(luc * 1000));

/**
 * Tải một chương ngữ pháp về máy (G3 tuần 9): bài học và các bộ bài tập của chương, để đọc và làm bài khi mất mạng.
 * Chưa tải, đang tải (x/y), đã tải (lúc nào, tải lại, xoá), lỗi. Chương tải bằng tiếng khác tiếng đang dùng thì nút
 * tải lại nổi hơn (không tự tải lại). Trình duyệt không có Cache Storage thì ẩn.
 */
export function TaiChuong({ code }: { code: string }) {
    const coMang = useCoMang();
    const choTai = coOffline(useTaiKhoan().toi);
    const [tt, setTt] = useState<TrangThai>(() => {
        const ch = cacChuongTai()[code];
        return ch ? { kieu: 'xong', chuong: ch } : { kieu: 'chua' };
    });
    if (typeof caches === 'undefined') return null;
    // G4 tuần 2: gói không có học offline thì không tải mới được; chương đã tải vẫn xoá được
    if (!choTai && tt.kieu !== 'xong') return <OfflineCanGoi className="pb-2" />;

    const tai = () => {
        setTt({ kieu: 'dang-tai', xong: 0, tong: 1 });
        taiChuong(code, ({ xong, tong }) => setTt({ kieu: 'dang-tai', xong, tong })).then(
            (chuong) => setTt({ kieu: 'xong', chuong }),
            () => setTt({ kieu: 'loi' }),
        );
    };
    const xoa = () => void xoaChuongTai(code).then(() => setTt({ kieu: 'chua' }));
    const khacTieng = tt.kieu === 'xong' && tt.chuong.lang !== ngonNgu() && coMang;

    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pb-2">
            <p role="status" className="min-w-0 flex-1 basis-56 text-label text-ink-2">
                {tt.kieu === 'chua' && t('taiChuong.moTa')}
                {tt.kieu === 'dang-tai' && (
                    <span className="tabular-nums">
                        {t('taiChuong.dangTai', {
                            xong: tt.xong,
                            tong: tt.tong,
                        })}
                    </span>
                )}
                {tt.kieu === 'xong' && (
                    <span className="inline-flex items-start gap-1.5 text-ink">
                        <CircleCheck size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-tim" />
                        {t('taiChuong.daTai', { luc: gio(tt.chuong.saved_at) })}
                    </span>
                )}
                {tt.kieu === 'loi' && <span className="font-semibold text-danger">{t('taiChuong.loi')}</span>}
            </p>
            {tt.kieu === 'xong' ? (
                <span className="flex flex-wrap gap-1">
                    {choTai && (
                        <button
                            type="button"
                            onClick={tai}
                            className={khacTieng ? `${NUT} border border-line-strong hover:bg-sunken` : `${NUT} text-tim hover:bg-tim-tint`}
                        >
                            <RotateCw size={16} aria-hidden="true" />
                            {t('taiChuong.taiLai')}
                        </button>
                    )}
                    <button type="button" onClick={xoa} className={`${NUT} text-ink-2 hover:bg-sunken hover:text-ink`}>
                        <Trash2 size={16} aria-hidden="true" />
                        {t('taiChuong.xoa')}
                    </button>
                </span>
            ) : (
                <button
                    type="button"
                    onClick={tai}
                    disabled={tt.kieu === 'dang-tai'}
                    className={`${NUT} border border-line-strong hover:bg-sunken disabled:opacity-60`}
                >
                    <Download size={18} aria-hidden="true" />
                    {t('taiChuong.nut')}
                </button>
            )}
        </div>
    );
}
