import { Coins, Flame, Snowflake } from 'lucide-react';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { LevelIcon } from '../components/LevelIcon';
import { MuaDongBang } from '../components/MuaDongBang';
import { Sheet } from '../components/Shell';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { TienDoHoc } from '../components/TienDoHoc';
import { laGiaoDienL } from '../lib/giaoDien';
import { HIEN_HUY_HIEU } from '../lib/huyHieu';
import { HIEN_XU } from '../lib/xu';
import { chuHuyHieu, mucHinh, tenLyDo, type ThanhTich as DuLieu } from '../lib/thanhTich';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { useTaiKhoan } from '../state/taiKhoan';
import { ngonNgu, so, t } from '../i18n';

const ngay = (giay: number) => new Intl.DateTimeFormat(ngonNgu(), { day: 'numeric', month: 'numeric', year: 'numeric' }).format(new Date(giay * 1000));

/** Id của khối Tiến độ nằm cuối màn Hôm nay (giao diện L, đợt 16); /thanh-tich chuyển về /hom-nay#tien-do. */
export const ID_TIEN_DO = 'tien-do';

/**
 * Trang Thành tích (G3 tuần 7): chuỗi và đóng băng (mua bằng xu), xu và sổ xu gần đây, huy hiệu kèm tiến độ. Đợt 11: xu ẩn theo HIEN_XU.
 * Giao diện L, đợt 16 (người dùng 21/12): Tiến độ gộp vào cuối màn Hôm nay (KhoiTienDo), đường cũ chuyển về đó.
 */
export function ThanhTich() {
    if (laGiaoDienL()) return <Navigate to={`/hom-nay#${ID_TIEN_DO}`} replace />;
    return <TrangThanhTich />;
}

function TrangThanhTich() {
    useTitle(t('thanhTich.tieuDe'));
    return <NoiDungThanhTich l={false} />;
}

/** Khối Tiến độ ở cuối màn Hôm nay (giao diện L, đợt 16): tiêu đề h2, phần tiến độ học; xu, huy hiệu khi được bật lại. Chuỗi: đợt 27 lên thanh trên. */
export function KhoiTienDo() {
    return <NoiDungThanhTich l />;
}

function NoiDungThanhTich({ l }: { l: boolean }) {
    // Khối Tiến độ khi xu và huy hiệu đều ẩn thì không có gì lấy từ /thanh-tich
    const can = !l || HIEN_XU || HIEN_HUY_HIEU;
    const { duLieu, loi, taiLai, sua } = useApi<{ data: DuLieu }>(can ? '/thanh-tich' : null);
    const khach = useTaiKhoan().toi?.guest === true;

    // Giao diện L: khối nằm trong Hôm nay, có id để cuộn tới (#tien-do), tiêu đề h2; phần tiến độ học hiện ngay, không chờ /thanh-tich
    const vo = (than: ReactNode) =>
        l ? (
            <section id={ID_TIEN_DO} aria-labelledby="h-tien-do" data-khoi-tien-do="" className="mx-auto w-full max-w-6xl scroll-mt-20 px-5 pb-10 md:px-8">
                <h2 id="h-tien-do" className="text-headline font-bold">
                    {t('khung.tienDo')}
                </h2>
                <TienDoHoc />
                {than}
            </section>
        ) : (
            <div className="mx-auto max-w-[720px]">
                <Sheet className="px-5 py-6 md:px-8">
                    <h1 className="text-headline font-bold">{t('thanhTich.tieuDe')}</h1>
                    {than}
                </Sheet>
            </div>
        );

    if (!can) return vo(null);
    if (!duLieu) {
        // Trang Thành tích cũ: chưa có tiêu đề khi đang tải (như trước); khối Tiến độ: tiêu đề và phần tiến độ học hiện ngay
        if (!l) {
            return (
                <div className="mx-auto max-w-[720px]">
                    <Sheet className="px-5 md:px-8">{loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}</Sheet>
                </div>
            );
        }
        return vo(loi ? <LoiTai loi={loi} taiLai={taiLai} className="mt-6" /> : <DangTai />);
    }

    const d = duLieu.data;
    const s = d.streak;

    return vo(
        <>
                {/* Đợt 27: ở giao diện L chuỗi ngày nằm trong phiếu của lửa chuỗi (components/LuaChuoi.tsx) */}
                {!l && (
                <section aria-labelledby="tt-chuoi" className="mt-6 border-t border-line pt-6">
                    <h2 id="tt-chuoi" className="flex items-center gap-2 text-title font-bold">
                        <Flame size={20} aria-hidden="true" className="text-pen" />
                        {t('thanhTich.chuoi')}
                    </h2>
                    <p className="mt-2 tabular-nums">{t('thanhTich.chuoiHienTai', { n: so(s.current) })}</p>
                    <p className="text-ink-2 tabular-nums">{t('thanhTich.chuoiDaiNhat', { n: so(s.longest) })}</p>
                    <h3 className="mt-5 flex items-center gap-2 font-semibold">
                        <Snowflake size={18} aria-hidden="true" className="text-tim" />
                        {t('thanhTich.dongBang')}
                    </h3>
                    <p className="mt-1 text-label text-ink-2">{t('thanhTich.dongBangMoTa')}</p>
                    <p className="mt-2 tabular-nums">{t('thanhTich.dongBangCo', { n: so(s.freezes), toiDa: so(s.freeze_max) })}</p>
                    {HIEN_XU && !khach && <MuaDongBang d={d} onMua={(r) => sua(() => r)} />}
                </section>
                )}

                {HIEN_XU && (
                <section aria-labelledby="tt-xu" className="mt-6 border-t border-line pt-6">
                    <h2 id="tt-xu" className="flex items-center gap-2 text-title font-bold">
                        <Coins size={20} aria-hidden="true" className="text-warning-ink" />
                        {t('thanhTich.xu')}
                    </h2>
                    <p className="mt-2 tabular-nums">{t('thanhTich.soDu', { n: so(d.coins.balance), tong: so(d.coins.total) })}</p>
                    {d.coin_log.length > 0 && (
                        <>
                            <h3 className="mt-5 font-semibold">{t('thanhTich.ganDay')}</h3>
                            <ul className="mt-2 divide-y divide-line">
                                {d.coin_log.map((x, i) => (
                                    <li key={i} className="flex items-baseline justify-between gap-3 py-2">
                                        <span>
                                            {tenLyDo(x.reason)}
                                            <span className="ml-2 text-label text-ink-2 tabular-nums">{ngay(x.at)}</span>
                                        </span>
                                        <span className={`font-semibold tabular-nums ${x.amount < 0 ? 'text-ink-2' : ''}`}>{`${x.amount > 0 ? '+' : '−'}${so(Math.abs(x.amount))}`}</span>
                                    </li>
                                ))}
                            </ul>
                        </>
                    )}
                </section>
                )}

                {/* Đợt 27: huy hiệu tạm ẩn (lib/huyHieu.ts) */}
                {HIEN_HUY_HIEU && (
                <section aria-labelledby="tt-huy-hieu" className="mt-6 border-t border-line pt-6">
                    <h2 id="tt-huy-hieu" className="text-title font-bold">
                        {t('thanhTich.huyHieu')}
                    </h2>
                    <ul className="mt-2 divide-y divide-line">
                        {d.badges.map((h) => {
                            const chu = chuHuyHieu(h);
                            const co = h.earned_at !== null;
                            return (
                                <li key={h.code} className="flex items-start gap-3 py-3">
                                    <LevelIcon level={mucHinh(h.icon)} size={28} title="" className={co ? 'text-tim' : 'text-ink-2'} />
                                    <div className="min-w-0 flex-1">
                                        <p className={`font-semibold ${co ? '' : 'text-ink-2'}`}>{chu.ten}</p>
                                        <p className="text-label text-ink-2">{chu.moTa}</p>
                                        <p className="text-label text-ink-2 tabular-nums">
                                            {co ? t('thanhTich.daNhan', { ngay: ngay(h.earned_at ?? 0) }) : `${so(h.have)}/${so(h.need)}`}
                                            {HIEN_XU && ` · ${t('thanhTich.thuong', { n: so(h.coins) })}`}
                                        </p>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                </section>
                )}
        </>,
    );
}
