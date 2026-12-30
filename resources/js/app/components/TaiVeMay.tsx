import { CircleCheck, Download, LoaderCircle, Lock, RotateCw, Square, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { OfflineCanGoi } from './Goi';
import { demThe } from '../lib/noiDung';
import { cacGoi, goiCua, taiChuDe, taiNhieu, tomTatGoi, xoaChuDeTai, type TienDoTai, type TomTatGoi } from '../lib/offline';
import { ngonNgu, t } from '../i18n';
import { choTaiVe, coOffline } from '../lib/goi';
import { useTaiKhoan } from '../state/taiKhoan';

type TrangThai =
    | { kieu: 'dang-xem' }
    | { kieu: 'chua'; vuaXoa?: boolean }
    | { kieu: 'dang-tai'; tienDo: TienDoTai }
    | { kieu: 'xong'; goi: TomTatGoi }
    | { kieu: 'loi' };

const gio = (luc: number) => new Intl.DateTimeFormat(ngonNgu(), { dateStyle: 'short', timeStyle: 'short' }).format(new Date(luc * 1000));

const NUT = 'inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-label font-semibold transition-colors duration-200';
/** Đợt 10: nút vuông chỉ có biểu tượng (trang một chủ đề). */
export const NUT_ICON =
    'relative inline-flex size-11 shrink-0 items-center justify-center rounded-md text-ink-2 transition-colors duration-200 hover:bg-sunken hover:text-ink disabled:opacity-60';
/** Đợt 10: nút chữ nhỏ không viền (cuối một mục ở trang Chủ đề). */
export const NUT_NHO = 'inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-label font-semibold text-ink-2 transition-colors duration-200 hover:bg-sunken hover:text-ink';

/**
 * Tải về máy để học khi không có mạng. Một chủ đề (`slug`): thẻ, mức hiện tại, đáp án nhiễu, audio; bấm tải, thấy tiến độ,
 * xong thì ghi đã tải lúc nào, tải lại bản mới hoặc xoá khỏi máy. Cả một mục (`slugs`, G3 tuần 9): xem TaiCaMuc.
 * Trình duyệt không lưu được (không có IndexedDB) thì ẩn.
 */
export function TaiVeMay(p: ({ slug: string; bo: string; soThe: number } | { slugs: string[] }) & { gon?: boolean }) {
    // G4 tuần 2: gói không có học offline thì không tải mới được; cái đã tải vẫn hiện, vẫn xoá được
    const { toi } = useTaiKhoan();
    const choTai = coOffline(toi);
    const gon = p.gon ?? false;
    // Người dùng 31/12: web không cho tải về máy; cái đã tải từ trước xoá ở Cài đặt
    if (!choTaiVe(toi)) return null;
    return 'slugs' in p ? <TaiCaMuc slugs={p.slugs} choTai={choTai} gon={gon} /> : <TaiMotChuDe slug={p.slug} bo={p.bo} soThe={p.soThe} choTai={choTai} gon={gon} />;
}

function TaiMotChuDe({ slug, bo, soThe, choTai, gon }: { slug: string; bo: string; soThe: number; choTai: boolean; gon: boolean }) {
    const [tt, setTt] = useState<TrangThai>({ kieu: 'dang-xem' });

    useEffect(() => {
        let huy = false;
        void goiCua(slug).then((g) => !huy && setTt(g ? { kieu: 'xong', goi: tomTatGoi(g) } : { kieu: 'chua' }));
        return () => {
            huy = true;
        };
    }, [slug]);

    if (typeof indexedDB === 'undefined' || tt.kieu === 'dang-xem') return null;
    if (!choTai && (tt.kieu === 'chua' || tt.kieu === 'loi')) {
        // Đợt 10: trang chủ đề chỉ có biểu tượng; bấm thì tới trang gói
        return gon ? <NutKhoaOffline /> : <OfflineCanGoi className="mt-3" />;
    }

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

    if (gon) return <TaiMotGon tt={tt} bo={bo} soThe={soThe} choTai={choTai} tai={tai} xoa={xoa} />;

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

/**
 * Đợt 10: cách vẽ gọn ở trang một chủ đề: một nút biểu tượng đứng ở dòng đầu danh sách; câu mô tả thành tên cho trình đọc.
 * Dòng chữ nhỏ bên dưới (chiếm trọn một hàng của khối flex cha) chỉ có chữ khi đang tải, có lỗi, vừa xoá hay mở mục đã tải.
 */
function TaiMotGon({ tt, bo, soThe, choTai, tai, xoa }: { tt: TrangThai; bo: string; soThe: number; choTai: boolean; tai: () => void; xoa: () => void }) {
    const [mo, setMo] = useState(false);
    const vung = useId();
    const moTa = t('taiVe.moTa', { the: demThe(bo, soThe) });
    return (
        <>
            {tt.kieu === 'xong' ? (
                <button
                    type="button"
                    aria-expanded={mo}
                    aria-controls={vung}
                    aria-label={t('taiVe.daTai', { the: demThe(bo, tt.goi.so_the), luc: gio(tt.goi.saved_at) })}
                    title={t('taiVe.daTaiGon')}
                    onClick={() => setMo((x) => !x)}
                    className={`${NUT_ICON} text-tim`}
                >
                    <CircleCheck size={20} aria-hidden="true" />
                </button>
            ) : (
                <button
                    type="button"
                    onClick={tai}
                    disabled={tt.kieu === 'dang-tai'}
                    aria-label={`${t('taiVe.nutGon')}: ${moTa}`}
                    title={`${t('taiVe.nutGon')}: ${moTa}`}
                    className={NUT_ICON}
                >
                    {tt.kieu === 'dang-tai' ? <LoaderCircle size={20} aria-hidden="true" className="animate-spin" /> : <Download size={20} aria-hidden="true" />}
                </button>
            )}
            <div id={vung} role="status" data-testid="dong-tai" className="order-last basis-full text-label text-ink-2 tabular-nums empty:hidden">
                {tt.kieu === 'chua' && tt.vuaXoa && t('taiVe.daXoa')}
                {tt.kieu === 'dang-tai' &&
                    (tt.tienDo.buoc === 'the' ? t('taiVe.dangTaiThe') : t('taiVe.dangTaiAudio', { xong: tt.tienDo.xong, tong: tt.tienDo.tong }))}
                {tt.kieu === 'loi' && <span className="font-semibold text-danger">{t('taiVe.loi')}</span>}
                {tt.kieu === 'xong' && mo && (
                    <span className="flex flex-wrap items-center gap-x-1">
                        <span className="mr-1">{t('taiVe.daTai', { the: demThe(bo, tt.goi.so_the), luc: gio(tt.goi.saved_at) })}</span>
                        {choTai && (
                            <button type="button" onClick={tai} className={`${NUT_NHO} text-tim`}>
                                <RotateCw size={16} aria-hidden="true" />
                                {t('taiVe.taiLai')}
                            </button>
                        )}
                        <button type="button" onClick={xoa} className={NUT_NHO}>
                            <Trash2 size={16} aria-hidden="true" />
                            {t('taiVe.xoa')}
                        </button>
                    </span>
                )}
            </div>
        </>
    );
}

/** Gói không có học offline: nút hình ổ khoá dẫn tới màn Gói. */
export const NutKhoaOffline = () => (
    <Link to="/goi?vi=offline" aria-label={`${t('goi.offlineCanGoi')} ${t('goi.xemGoi')}`} title={t('goi.offlineCanGoi')} className={NUT_ICON}>
        <Lock size={18} aria-hidden="true" />
    </Link>
);

type TrangThaiMuc = { kieu: 'dang-xem' } | { kieu: 'yen'; coSan: number; loi?: boolean; vuaTai?: boolean } | { kieu: 'dang-tai'; xong: number; tong: number; dangDung: boolean };

/**
 * Tải cả một mục (các chủ đề con) về máy: tải lần lượt, hiện "Đang tải chủ đề x/y…", Dừng thì dừng sau chủ đề đang tải
 * (giữ cái đã xong). Xong hoặc lỗi giữa chừng thì hiện số chủ đề đã có trên máy; bấm lại chỉ tải cái còn thiếu.
 * Đã có đủ thì nút thành "Tải lại bản mới" (tải lại cả mục).
 */
function TaiCaMuc({ slugs, choTai, gon }: { slugs: string[]; choTai: boolean; gon: boolean }) {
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
    if (!choTai) return gon ? <NutKhoaOffline /> : <OfflineCanGoi className="mt-1 mb-2" />;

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
        setTt({ kieu: 'yen', coSan: (await demCoSan()).length, loi: kq.loi !== null, vuaTai: true });
    };
    const bamDung = () => {
        dung.current = true;
        setTt((cu) => (cu.kieu === 'dang-tai' ? { ...cu, dangDung: true } : cu));
    };

    const du = tt.kieu === 'yen' && tt.coSan === tong;
    if (gon) {
        // Đợt 27g: một nút hình ở hàng nút của chương (đã có đủ trên máy thì là dấu tích); dòng chữ chỉ có khi đang tải hay vừa tải
        // xong, chiếm trọn một hàng dưới các nút (khối cha là flex-wrap)
        const dangTai = tt.kieu === 'dang-tai';
        const ten = du ? t('taiVe.taiLai') : t('taiVe.nutGon');
        return (
            <>
                <button
                    type="button"
                    onClick={() => void tai()}
                    disabled={dangTai}
                    aria-label={ten}
                    title={du ? `${t('taiVe.daTaiGon')}. ${ten}` : ten}
                    className={`${NUT_ICON} ${du ? 'text-success-ink' : ''}`}
                >
                    {dangTai ? <LoaderCircle size={20} aria-hidden="true" className="animate-spin" /> : du ? <CircleCheck size={20} aria-hidden="true" /> : <Download size={20} aria-hidden="true" />}
                </button>
                <div role="status" className="order-last flex basis-full flex-wrap items-center justify-end gap-x-2 text-label text-ink-2 tabular-nums empty:hidden">
                    {tt.kieu === 'dang-tai' && (
                        <>
                            {t('taiVe.dangTaiMuc', { xong: tt.xong, tong: tt.tong })}
                            <button type="button" onClick={bamDung} disabled={tt.dangDung} className={`${NUT_NHO} disabled:opacity-60`}>
                                <Square size={14} aria-hidden="true" />
                                {t('taiVe.dung')}
                            </button>
                        </>
                    )}
                    {tt.kieu === 'yen' && tt.loi && <span className="font-semibold text-danger">{t('taiVe.loi')}</span>}
                    {tt.kieu === 'yen' && tt.vuaTai && tt.coSan > 0 && <span>{t('taiVe.daTaiMuc', { xong: tt.coSan, tong })}</span>}
                </div>
            </>
        );
    }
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
