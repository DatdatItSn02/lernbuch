import { Check, Flame, Minus, Snowflake } from 'lucide-react';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Link } from 'react-router';
import { phanNgay, THU_DAI, THU_NGAN } from './HomNayChung';
import { Xuong } from './KhungXuong';
import { MuaDongBang } from './MuaDongBang';
import { Phieu } from './Phieu';
import { LoiTai } from './TaiNoiDung';
import { duongBatDau } from '../lib/cheDoGanNhat';
import { tuanNay, type KieuNgay } from '../lib/chuoiNgay';
import type { HomNayData } from '../lib/hoc';
import type { ThanhTich } from '../lib/thanhTich';
import { useApi } from '../lib/useApi';
import { HIEN_XU } from '../lib/xu';
import { useTaiKhoan } from '../state/taiKhoan';
import { so, t } from '../i18n';

const SANG = 'fill-lua-nen text-lua';
const TAT = 'text-ink-2';

/** Số chuỗi lần trước nhìn thấy trên thanh: quay về từ một phiên học mà số đã tăng thì ngọn lửa nảy một nhịp. */
let daThay: number | null = null;

/**
 * Lửa chuỗi ở thanh trên, cạnh ô Tài khoản (đợt 27, người dùng 23/12): lửa và con số, mọi màn đều thấy. Hôm nay đã học thì lửa
 * tô màu, chưa học thì chỉ có nét. Bấm mở phiếu của tuần này. Khách và hồ sơ chưa tải xong: không hiện.
 */
export function LuaChuoi() {
    const { toi } = useTaiKhoan();
    const [mo, setMo] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);
    const hinh = useRef<SVGSVGElement>(null);
    const n = toi?.guest ? undefined : toi?.streak;
    const sang = toi?.streak_today === true;

    useEffect(() => {
        if (n === undefined) return;
        if (daThay !== null && n > daThay) hinh.current?.classList.add('lb-nay');
        daThay = n;
    }, [n]);

    if (n === undefined) return null;
    return (
        <>
            <button
                ref={nut}
                type="button"
                aria-haspopup="dialog"
                aria-label={`${t('chuoiNgay.nut', { n })}, ${t(sang ? 'chuoiNgay.daHoc' : 'chuoiNgay.chuaHoc')}`}
                onClick={() => setMo(true)}
                data-lua={sang ? 'sang' : 'tat'}
                className={`flex min-h-11 items-center gap-1 rounded-md px-2 text-title font-bold tabular-nums hover:bg-sunken md:px-3 ${sang ? 'text-ink' : 'text-ink-2'}`}
            >
                <Flame ref={hinh} size={22} aria-hidden="true" onAnimationEnd={(e) => e.currentTarget.classList.remove('lb-nay')} className={sang ? SANG : TAT} />
                {n > 999 ? '999+' : so(n)}
            </button>
            {mo && <PhieuChuoi n={n} sang={sang} onDong={() => setMo(false)} nut={nut} />}
        </>
    );
}

const O_NGAY: Record<KieuNgay, string> = {
    hoc: 'bg-lua-nen text-on-nhan',
    bang: 'bg-gp-nho-nen text-gp-nho',
    nay: 'border-2 border-dashed border-lua',
    nghi: 'bg-sunken text-ink-2',
    lo: 'bg-sunken',
    toi: 'border border-line',
};

function PhieuChuoi({ n, sang, onDong, nut }: { n: number; sang: boolean; onDong: () => void; nut: RefObject<HTMLButtonElement | null> }) {
    const { toi } = useTaiKhoan();
    const { duLieu, loi, taiLai } = useApi<{ data: HomNayData }>('/hom-nay');
    const tich = useApi<{ data: ThanhTich }>(HIEN_XU ? '/thanh-tich' : null);
    const d = duLieu?.data;
    const luot = d?.freezes ?? 0;

    return (
        <Phieu
            onDong={onDong}
            nut={nut}
            tieuDe={
                <span className="flex items-center gap-2.5">
                    <Flame size={30} aria-hidden="true" className={`shrink-0 ${sang ? SANG : TAT}`} />
                    {n > 0 ? t('chuoiNgay.tieuDe', { n }) : t('chuoiNgay.chua')}
                </span>
            }
        >
            {d ? (
                <ol aria-label={t('chuoiNgay.tuanNay')} className="grid grid-cols-7 gap-1.5">
                    {tuanNay(d.date, d.days).map((x) => (
                        <li key={x.date} data-ngay={x.kieu} className={`flex flex-col items-center gap-1 text-label font-semibold ${x.kieu === 'nay' ? 'text-ink' : 'text-ink-2'}`}>
                            <span aria-hidden="true" className={`grid aspect-square w-full place-items-center rounded-md ${O_NGAY[x.kieu]}`}>
                                {x.kieu === 'hoc' && <Check size={18} strokeWidth={3} />}
                                {x.kieu === 'bang' && <Snowflake size={18} />}
                                {x.kieu === 'nghi' && <Minus size={18} />}
                            </span>
                            <span aria-hidden="true">{t(THU_NGAN[phanNgay(x.date).thu])}</span>
                            <span className="sr-only">{`${t(THU_DAI[phanNgay(x.date).thu])}: ${t(`chuoiNgay.ngay.${x.kieu}`)}`}</span>
                        </li>
                    ))}
                </ol>
            ) : loi ? (
                <LoiTai loi={loi} taiLai={taiLai} />
            ) : (
                <Xuong className="h-20 w-full" />
            )}

            {!sang &&
                (d?.rest_day ? (
                    <p className="mt-4 rounded-md bg-sunken px-3.5 py-3 text-label font-semibold">{t('chuoiNgay.nghi')}</p>
                ) : (
                    <div className="mt-4 rounded-md bg-gp-chu-y-nen px-3.5 py-3">
                        <p className="text-label font-semibold">{t(n > 0 ? 'chuoiNgay.nhac' : 'chuoiNgay.nhacDau')}</p>
                        <Link to={duongBatDau(toi)} className="mt-2.5 inline-flex min-h-11 items-center rounded-md bg-tim px-4 font-bold text-on-tim hover:bg-tim-strong">
                            {t('chuoiNgay.onNgay')}
                        </Link>
                    </div>
                ))}

            {d && (
                <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 border-t border-line pt-3 text-label">
                    <dt>{t('chuoiNgay.daiNhat')}</dt>
                    <dd className="text-right font-bold tabular-nums">{t('chuoiNgay.nNgay', { n: so(Math.max(d.streak_longest, n)) })}</dd>
                    {(luot > 0 || HIEN_XU) && (
                        <>
                            <dt>
                                {t('thanhTich.dongBang')}
                                <span className="mt-0.5 block text-ink-2">{t('thanhTich.dongBangMoTa')}</span>
                            </dt>
                            <dd className="text-right font-bold tabular-nums">{t('chuoiNgay.conLuot', { n: luot })}</dd>
                        </>
                    )}
                </dl>
            )}
            {tich.duLieu && <MuaDongBang d={tich.duLieu.data} onMua={(r) => tich.sua(() => r)} />}
        </Phieu>
    );
}
