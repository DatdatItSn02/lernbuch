import { CircleCheck, Download, RotateCw, Square, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { OfflineCanGoi } from './Goi';
import { demThe } from '../lib/noiDung';
import { cacGoi, goiCua, taiChuDe, taiNhieu, tomTatGoi, xoaChuDeTai, type TienDoTai, type TomTatGoi } from '../lib/offline';
import { ngonNgu, t } from '../i18n';
import { coOffline } from '../lib/goi';
import { useTaiKhoan } from '../state/taiKhoan';

type TrangThai =
    | { kieu: 'dang-xem' }
    | { kieu: 'chua'; vuaXoa?: boolean }
    | { kieu: 'dang-tai'; tienDo: TienDoTai }
    | { kieu: 'xong'; goi: TomTatGoi }
    | { kieu: 'loi' };

const gio = (luc: number) => new Intl.DateTimeFormat(ngonNgu(), { dateStyle: 'short', timeStyle: 'short' }).format(new Date(luc * 1000));

const NUT = 'inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-label font-semibold transition-colors duration-200';

/**
 * Tải về máy để học khi không có mạng. Một chủ đề (`slug`): thẻ, mức hiện tại, đáp án nhiễu, audio; bấm tải, thấy tiến độ,
 * xong thì ghi đã tải lúc nào, tải lại bản mới hoặc xoá khỏi máy. Cả một mục (`slugs`, G3 tuần 9): xem TaiCaMuc.
 * Trình duyệt không lưu được (không có IndexedDB) thì ẩn.
 */
export function TaiVeMay(p: { slug: string; bo: string; soThe: number } | { slugs: string[] }) {
    // G4 tuần 2: gói không có học offline thì không tải mới được; cái đã tải vẫn hiện, vẫn xoá được
    const choTai = coOffline(useTaiKhoan().toi);
    return 'slugs' in p ? <TaiCaMuc slugs={p.slugs} choTai={choTai} /> : <TaiMotChuDe {...p} choTai={choTai} />;
}

function TaiMotChuDe({ slug, bo, soThe, choTai }: { slug: string; bo: string; soThe: number; choTai: boolean }) {
    const [tt, setTt] = useState<TrangThai>({ kieu: 'dang-xem' });

    useEffect(() => {
        let huy = false;
        void goiCua(slug).then((g) => !huy && setTt(g ? { kieu: 'xong', goi: tomTatGoi(g) } : { kieu: 'chua' }));
        return () => {
            huy = true;
        };
    }, [slug]);

    if (typeof indexedDB === 'undefined' || tt.kieu === 'dang-xem') return null;
    if (!choTai && (tt.kieu === 'chua' || tt.kieu === 'loi')) return <OfflineCanGoi className="mt-3" />;

    const tai = () => {
        setTt({ kieu: 'dang-tai', tienDo: { buoc: 'the', xong: 0, tong: 1 } });
        taiChuDe(slug, (tienDo) => setTt({ kieu: 'dang-tai', tienDo })).then(
            (goi) => setTt({ kieu: 'xong', goi }),
            () => setTt({ kieu: 'loi' }),
        );
    };
    const xoa = () => {
        void xoaChuDeTai(slug).then(() => setTt({ kieu: 'chua', vuaXoa: true }));
    };

    const nut = NUT;
    return (
        <div className="mt-3 flex max-w-2xl flex-wrap items-center gap-x-3 gap-y-1">
            <p role="status" className="min-w-0 flex-1 basis-64 text-label text-ink-2">
                {tt.kieu === 'chua' && (tt.vuaXoa ? t('taiVe.daXoa') : t('taiVe.moTa', { the: demThe(bo, soThe) }))}
                {tt.kieu === 'dang-tai' &&
                    (tt.tienDo.buoc === 'the' ? t('taiVe.dangTaiThe') : t('taiVe.dangTaiAudio', { xong: tt.tienDo.xong, tong: tt.tienDo.tong }))}
                {tt.kieu === 'xong' && (
                    <span className="inline-flex items-start gap-1.5 text-ink">
                        <CircleCheck size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-tim" />
                        {t('taiVe.daTai', { the: demThe(bo, tt.goi.so_the), luc: gio(tt.goi.saved_at) })}
                    </span>
                )}
                {tt.kieu === 'loi' && <span className="font-semibold text-danger">{t('taiVe.loi')}</span>}
            </p>
            {(tt.kieu === 'chua' || tt.kieu === 'loi' || tt.kieu === 'dang-tai') && (
                <button type="button" onClick={tai} disabled={tt.kieu === 'dang-tai'} className={`${nut} border border-line-strong hover:bg-sunken disabled:opacity-60`}>
                    <Download size={18} aria-hidden="true" />
                    {t('taiVe.nut')}
                </button>
            )}
            {tt.kieu === 'xong' && (
                <span className="flex flex-wrap gap-1">
                    {choTai && (
                        <button type="button" onClick={tai} className={`${nut} text-tim hover:bg-tim-tint`}>
                            <RotateCw size={16} aria-hidden="true" />
                            {t('taiVe.taiLai')}
                        </button>
                    )}
                    <button type="button" onClick={xoa} className={`${nut} text-ink-2 hover:bg-sunken hover:text-ink`}>
                        <Trash2 size={16} aria-hidden="true" />
                        {t('taiVe.xoa')}
                    </button>
                </span>
            )}
        </div>
    );
}

type TrangThaiMuc = { kieu: 'dang-xem' } | { kieu: 'yen'; coSan: number; loi?: boolean } | { kieu: 'dang-tai'; xong: number; tong: number; dangDung: boolean };

/**
 * Tải cả một mục (các chủ đề con) về máy: tải lần lượt, hiện "Đang tải chủ đề x/y…", Dừng thì dừng sau chủ đề đang tải
 * (giữ cái đã xong). Xong hoặc lỗi giữa chừng thì hiện số chủ đề đã có trên máy; bấm lại chỉ tải cái còn thiếu.
 * Đã có đủ thì nút thành "Tải lại bản mới" (tải lại cả mục).
 */
function TaiCaMuc({ slugs, choTai }: { slugs: string[]; choTai: boolean }) {
    const [tt, setTt] = useState<TrangThaiMuc>({ kieu: 'dang-xem' });
    const dung = useRef(false);
    const khoa = slugs.join('|');

    const demCoSan = async () => {
        const co = new Set((await cacGoi()).map((g) => g.slug));
        return slugs.filter((s) => co.has(s));
    };

    useEffect(() => {
        let huy = false;
        void demCoSan().then((co) => !huy && setTt({ kieu: 'yen', coSan: co.length }));
        return () => {
            huy = true;
        };
        // khoa đại diện cho slugs
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [khoa]);

    if (typeof indexedDB === 'undefined' || tt.kieu === 'dang-xem' || slugs.length === 0) return null;
    const tong = slugs.length;
    if (!choTai) return <OfflineCanGoi className="mt-1 mb-2" />;

    const tai = async () => {
        const co = new Set(await demCoSan());
        const canTai = co.size === tong ? slugs : slugs.filter((s) => !co.has(s));
        dung.current = false;
        setTt({ kieu: 'dang-tai', xong: 0, tong: canTai.length, dangDung: false });
        const kq = await taiNhieu(
            canTai,
            ({ xong }) => setTt((cu) => (cu.kieu === 'dang-tai' ? { ...cu, xong } : cu)),
            () => dung.current,
        );
        setTt({ kieu: 'yen', coSan: (await demCoSan()).length, loi: kq.loi !== null });
    };
    const bamDung = () => {
        dung.current = true;
        setTt((cu) => (cu.kieu === 'dang-tai' ? { ...cu, dangDung: true } : cu));
    };

    const du = tt.kieu === 'yen' && tt.coSan === tong;
    return (
        <div className="mt-1 mb-2 flex flex-wrap items-center gap-x-3 gap-y-1">
            {tt.kieu === 'dang-tai' ? (
                <>
                    <p role="status" className="text-label text-ink-2 tabular-nums">
                        {t('taiVe.dangTaiMuc', { xong: tt.xong, tong: tt.tong })}
                    </p>
                    <button type="button" onClick={bamDung} disabled={tt.dangDung} className={`${NUT} border border-line-strong hover:bg-sunken disabled:opacity-60`}>
                        <Square size={16} aria-hidden="true" />
                        {t('taiVe.dung')}
                    </button>
                </>
            ) : (
                <>
                    <button type="button" onClick={() => void tai()} className={du ? `${NUT} text-tim hover:bg-tim-tint` : `${NUT} border border-line-strong hover:bg-sunken`}>
                        {du ? <RotateCw size={16} aria-hidden="true" /> : <Download size={18} aria-hidden="true" />}
                        {du ? t('taiVe.taiLai') : t('taiVe.nutMuc')}
                    </button>
                    <p role="status" className="text-label text-ink-2 tabular-nums">
                        {tt.loi && <span className="mr-2 font-semibold text-danger">{t('taiVe.loi')}</span>}
                        {tt.coSan > 0 && (
                            <span className={du ? 'inline-flex items-center gap-1.5 text-ink' : undefined}>
                                {du && <CircleCheck size={16} aria-hidden="true" className="shrink-0 text-tim" />}
                                {t('taiVe.daTaiMuc', { xong: tt.coSan, tong })}
                            </span>
                        )}
                    </p>
                </>
            )}
        </div>
    );
}
