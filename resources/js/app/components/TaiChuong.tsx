import { CircleCheck, Download, LoaderCircle, RotateCw, Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { choTaiVe, coOffline } from '../lib/goi';
import { useCoMang } from '../lib/mang';
import { cacChuongTai, taiChuong, xoaChuongTai, type ChuongTai } from '../lib/taiVe';
import { useTaiKhoan } from '../state/taiKhoan';
import { ngonNgu, t } from '../i18n';
import { NUT_ICON, NUT_NHO, NutKhoaOffline } from './TaiVeMay';

type TrangThai = { kieu: 'chua' } | { kieu: 'dang-tai'; xong: number; tong: number } | { kieu: 'xong'; chuong: ChuongTai } | { kieu: 'loi' };

const gio = (luc: number) => new Intl.DateTimeFormat(ngonNgu(), { dateStyle: 'short', timeStyle: 'short' }).format(new Date(luc * 1000));

/**
 * Tải một chương ngữ pháp về máy (G3 tuần 9): bài học và các bộ bài tập của chương, để đọc và làm bài khi mất mạng. Đợt 27i: một nút
 * hình ở hàng nút của chương; đã tải thì là dấu tích, bấm để tải lại hay xoá. Dòng chữ chiếm trọn hàng dưới các nút (khối cha là
 * flex-wrap), chỉ có khi đang tải, vừa tải, có lỗi, hay chương tải bằng tiếng khác tiếng đang dùng. Trình duyệt không có Cache
 * Storage thì ẩn.
 */
export function TaiChuong({ code }: { code: string }) {
    const coMang = useCoMang();
    const { toi } = useTaiKhoan();
    const choTai = coOffline(toi);
    const vung = useId();
    const [tt, setTt] = useState<TrangThai>(() => {
        const ch = cacChuongTai()[code];
        return ch ? { kieu: 'xong', chuong: ch } : { kieu: 'chua' };
    });
    const [mo, setMo] = useState(false);
    if (typeof caches === 'undefined' || !choTaiVe(toi)) return null;
    // G4 tuần 2: gói không có học offline thì không tải mới được; chương đã tải vẫn xoá được
    if (!choTai && tt.kieu !== 'xong') return <NutKhoaOffline />;

    const tai = () => {
        setTt({ kieu: 'dang-tai', xong: 0, tong: 1 });
        taiChuong(code, ({ xong, tong }) => setTt({ kieu: 'dang-tai', xong, tong })).then(
            (chuong) => {
                setTt({ kieu: 'xong', chuong });
                setMo(true);
            },
            () => setTt({ kieu: 'loi' }),
        );
    };
    const xoa = () => void xoaChuongTai(code).then(() => setTt({ kieu: 'chua' }));
    const khacTieng = tt.kieu === 'xong' && tt.chuong.lang !== ngonNgu() && coMang;

    return (
        <>
            {tt.kieu === 'xong' ? (
                <button
                    type="button"
                    aria-expanded={mo || khacTieng}
                    aria-controls={vung}
                    aria-label={t('taiChuong.daTai', { luc: gio(tt.chuong.saved_at) })}
                    title={t('taiVe.daTaiGon')}
                    onClick={() => setMo((x) => !x)}
                    className={`${NUT_ICON} text-success-ink`}
                >
                    <CircleCheck size={20} aria-hidden="true" />
                </button>
            ) : (
                <button type="button" onClick={tai} disabled={tt.kieu === 'dang-tai'} aria-label={t('taiChuong.nut')} title={`${t('taiChuong.nut')}. ${t('taiChuong.moTa')}`} className={NUT_ICON}>
                    {tt.kieu === 'dang-tai' ? <LoaderCircle size={20} aria-hidden="true" className="animate-spin" /> : <Download size={20} aria-hidden="true" />}
                </button>
            )}
            <div id={vung} role="status" className="order-last flex basis-full flex-wrap items-center justify-end gap-x-2 text-label text-ink-2 tabular-nums empty:hidden">
                {tt.kieu === 'dang-tai' && t('taiChuong.dangTai', { xong: tt.xong, tong: tt.tong })}
                {tt.kieu === 'loi' && <span className="font-semibold text-danger">{t('taiChuong.loi')}</span>}
                {tt.kieu === 'xong' && (mo || khacTieng) && (
                    <>
                        <span>{t('taiChuong.daTai', { luc: gio(tt.chuong.saved_at) })}</span>
                        {choTai && (
                            <button type="button" onClick={tai} className={`${NUT_NHO} text-ink`}>
                                <RotateCw size={16} aria-hidden="true" />
                                {t('taiChuong.taiLai')}
                            </button>
                        )}
                        <button type="button" onClick={xoa} className={NUT_NHO}>
                            <Trash2 size={16} aria-hidden="true" />
                            {t('taiChuong.xoa')}
                        </button>
                    </>
                )}
            </div>
        </>
    );
}
