import { Check, Layers, SlidersHorizontal } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { OBieuTuong } from './OBieuTuong';
import { ChonCheDo } from '../../components/ChonCheDo';
import { Phieu } from '../../components/Phieu';
import { cheDoBatDau, duongBatDau } from '../../lib/cheDoGanNhat';
import type { CoGoi } from '../../lib/goi';
import { so, t } from '../../i18n';

/**
 * Việc thứ hai của Hôm nay (đợt 27): ôn thẻ đến hạn và từ mới. Khối sáng, hình chồng thẻ có con số, nút mực đậm (nền tối: màu ngà); ô vuông cạnh nút
 * mở phiếu chọn chế độ học. on: thẻ đến hạn, moi: từ mới của lượt này. chinh: màn không có khối bài mới thì nút này là nút chính.
 */
export function KhoiOnThe({ on, moi, da, can, toi, chinh }: { on: number; moi: number; da: number; can: number; toi: CoGoi; chinh: boolean }) {
    const [mo, setMo] = useState(false);
    const nut = useRef<HTMLButtonElement>(null);
    const n = on + moi;
    const xong = n === 0;
    const dem = [moi > 0 ? t('homNay.tuMoiN', { n: moi }) : null, on > 0 ? t('homNayL.nOnLai', { n: on }) : null].filter(Boolean).join(' · ');

    return (
        <section aria-labelledby="v-on" data-khoi-on-the className="flex flex-col rounded-lg border border-line bg-sheet p-4.5 shadow-sheet md:p-6">
            <h2 id="v-on" className="flex items-center gap-2.5 text-title font-bold">
                <OBieuTuong icon={Layers} className="bg-ink text-paper" />
                {t('homNayL.onTu')}
            </h2>

            <div className="mt-4 flex items-center gap-4.5">
                <ChongThe chu={xong ? null : so(n)} />
                {xong ? (
                    <p className="min-w-0">
                        <b className="block text-title leading-tight font-bold">{t('homNayL.xongThe')}</b>
                        <span className="mt-0.5 block text-label text-ink-2">{t('homNayL.hetTuMoi')}</span>
                    </p>
                ) : (
                    <p className="min-w-0">
                        <b className="block text-title leading-tight font-bold tabular-nums">{t('homNayL.nTheHomNay', { n })}</b>
                        <span className="mt-0.5 block text-label text-ink-2 tabular-nums">{dem}</span>
                    </p>
                )}
            </div>

            <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 text-label font-semibold text-ink-2">
                <div
                    role="progressbar"
                    aria-label={t('homNay.mucTieuNgay')}
                    aria-valuemin={0}
                    aria-valuemax={can}
                    aria-valuenow={Math.min(da, can)}
                    className="h-1.5 overflow-hidden rounded-sm bg-line"
                >
                    <div className="h-full origin-left rounded-sm bg-nhan-strong transition-transform duration-400" style={{ transform: `scaleX(${can === 0 ? 1 : Math.min(1, da / can)})` }} />
                </div>
                {da >= can ? (
                    <span className="flex items-center gap-1 text-success-ink">
                        <Check size={16} strokeWidth={3} aria-hidden="true" />
                        {t('homNay.datMucTieu')}
                    </span>
                ) : (
                    <span className="tabular-nums">{t('homNayL.mucTieu', { da: so(da), can: so(can) })}</span>
                )}
            </div>

            {xong && (
                <Link to="/chu-de" className="mt-4 inline-flex min-h-12 items-center justify-center rounded-md border-[1.5px] border-line-strong px-4 font-bold text-ink hover:bg-sunken md:self-start">
                    {t('homNayL.chuDeKhac')}
                </Link>
            )}
            {!xong && (
                <div className="mt-4 flex items-stretch gap-2.5 md:mt-auto md:pt-4">
                    <Link
                        to={duongBatDau(toi)}
                        className={`flex min-h-12 min-w-0 flex-1 items-center justify-center rounded-md px-4 text-center font-bold tabular-nums ${chinh ? 'bg-nhan text-on-nhan hover:bg-nhan-strong' : 'bg-ink text-paper hover:bg-ink-2'}`}
                    >
                        {on > 0 ? t('homNayL.onNThe', { n }) : t('homNayL.hocNTu', { n })}
                    </Link>
                    <button
                        ref={nut}
                        type="button"
                        aria-haspopup="dialog"
                        aria-label={t('homNayL.cheDoNut', { ten: t(`cheDo.${cheDoBatDau(toi)}`) })}
                        onClick={() => setMo(true)}
                        className="grid size-12 shrink-0 place-items-center rounded-md border-[1.5px] border-line-strong text-ink hover:bg-sunken"
                    >
                        <SlidersHorizontal size={20} aria-hidden="true" />
                    </button>
                </div>
            )}
            {mo && (
                <Phieu tieuDe={t('homNay.cheDoHoc')} onDong={() => setMo(false)} nut={nut}>
                    <ChonCheDo nhan={t('homNay.cheDoHoc')} hang />
                </Phieu>
            )}
        </section>
    );
}

/** Hình ba thẻ xếp lệch, thẻ trên cùng ghi số thẻ; hết thẻ thì là dấu tích. */
function ChongThe({ chu }: { chu: string | null }) {
    const la = 'absolute inset-0 rounded-[10px] border-[1.5px]';
    return (
        <span aria-hidden="true" className="relative my-1 mr-2 ml-1.5 block h-22 w-18.5 shrink-0">
            <i className={`${la} -rotate-9 -translate-x-1.25 translate-y-0.5 border-line-strong bg-sunken`} />
            <i className={`${la} translate-x-1.5 translate-y-px rotate-7 border-line-strong bg-tim-tint`} />
            <b className={`${la} grid place-items-center border-ink bg-sheet font-bold tracking-tight tabular-nums ${chu !== null && chu.length > 2 ? 'text-title' : 'text-headline'}`}>
                {chu ?? <Check size={34} strokeWidth={3} className="text-success-ink" />}
            </b>
        </span>
    );
}
