import { ArrowRight, Check, ChevronLeft, Clock } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router';
import { duongPhan, phanTiep, type LuotDe, type ThamSoDe } from '../lib/deLuyen';
import { useApi } from '../lib/useApi';
import { so, t } from '../i18n';
import { con5Phut, SoGio, useConLai } from './de/DongHoDe';

const NUT_TIEP =
    'mt-2.5 flex min-h-13 w-full items-center justify-between gap-3 rounded-sm bg-nhan px-4 py-2.5 font-semibold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-box';

/** Đưa tiêu điểm lên dải sau khi khối tự chấm biến mất. */
export const MA_DAI = 'dai-de';

/**
 * Dải dính đầu màn của một phần khi đang làm đề luyện (G5 tuần 8; đợt 21: phần i/n, đồng hồ, nút sang phần kế). ghi: null trước
 * khi nộp, true hay false theo câu trả lời của máy chủ sau khi nộp. Không tải được lượt thì còn câu báo và link quay lại đề.
 */
export function DaiDeLuyen({ d, ghi }: { d: ThamSoDe | null; ghi: boolean | null }) {
    return d && <Dai d={d} ghi={ghi} />;
}

function Dai({ d, ghi }: { d: ThamSoDe; ghi: boolean | null }) {
    const { duLieu, loi, taiLai } = useApi<{ data: LuotDe }>(`/de-luyen/luot/${d.luot}`);
    const luot = duLieu?.data;
    useEffect(() => {
        if (ghi !== null) taiLai();
    }, [ghi, taiLai]);

    const viTri = luot?.parts.findIndex((p) => p.id === d.phan) ?? -1;
    const phan = viTri >= 0 ? luot?.parts[viTri] : undefined;
    const kq = ghi ?? (phan?.done ? true : null);
    const cau =
        kq === null
            ? t('deLuyen.dangLamDe')
            : !kq
              ? t('deLuyen.khongGhi')
              : phan?.done && phan.detail?.self
                ? t('deLuyen.daGhiTuCham', { x: so(phan.score ?? 0), m: so(phan.points) })
                : t('deLuyen.daGhi');

    return (
        <div id={MA_DAI} tabIndex={-1} data-dai-de className="sticky top-0 z-30 bg-box px-4 pt-2 pb-3 text-on-box outline-none md:top-16 md:z-10 md:rounded-t-md md:px-8">
            <div className="flex min-h-11 items-center gap-3">
                <Link
                    to={`/de-luyen/${d.de}`}
                    className="-ml-1.5 inline-flex min-h-11 items-center gap-1 rounded-sm pr-2 text-label font-semibold text-on-box-2 transition-colors duration-200 hover:text-on-box focus-visible:outline-on-box"
                >
                    <ChevronLeft size={20} aria-hidden="true" />
                    {t('deLuyen.quayLai')}
                </Link>
                {luot && viTri >= 0 && <span className="ml-auto text-label text-on-box-2 tabular-nums">{t('deLuyen.phanThu', { i: viTri + 1, n: luot.parts.length })}</span>}
                {luot?.status === 'doing' && viTri < 0 && <span className="ml-auto" />}
                {luot?.status === 'doing' && <Gio key={luot.deadline_at} han={luot.deadline_at} />}
            </div>
            {luot && viTri >= 0 && (
                <div aria-hidden="true" data-vach className="mt-1.5 flex gap-[3px]">
                    {luot.parts.map((p, i) => (
                        <i key={p.id} className={`h-1 flex-1 rounded-[2px] ${p.done || (i === viTri && kq === true) ? 'bg-nhan' : i === viTri ? 'bg-on-box' : 'bg-on-box/25'}`} />
                    ))}
                </div>
            )}
            <p role="status" className={kq === null && !loi ? 'sr-only' : 'mt-2.5 flex items-center gap-2 font-semibold'}>
                {kq === true && <Check size={20} strokeWidth={2.6} aria-hidden="true" className="shrink-0 text-nhan" />}
                {cau}
            </p>
            {luot && <Tiep d={d} luot={luot} xong={kq !== null} />}
        </div>
    );
}

function Gio({ han }: { han: number }) {
    const con = useConLai(han);
    return (
        <span className="inline-flex items-center gap-1.5 text-[1.35rem]">
            <Clock size={18} aria-hidden="true" className="text-on-box-2" />
            <SoGio con={con} />
            <span role="status" className="sr-only">
                {con5Phut(con) ? t('deLuyen.con5Phut') : ''}
            </span>
        </span>
    );
}

/** Dòng dưới dải: hết giờ (hay đề đã nộp) thì xem kết quả; phần này xong thì sang phần kế, hết phần thì về nộp đề. */
function Tiep({ d, luot, xong }: { d: ThamSoDe; luot: LuotDe; xong: boolean }) {
    const het = useConLai(luot.deadline_at) <= 0;
    if (het || luot.status === 'done') {
        return (
            <>
                <p role="alert" className="mt-2.5">
                    {het ? t('deLuyen.hetGioPhan') : t('deLuyen.deDaNop')}
                </p>
                <Link to={`/de-luyen/${d.de}`} className={NUT_TIEP}>
                    {t('deLuyen.xemKetQua')}
                    <ArrowRight size={20} aria-hidden="true" className="shrink-0" />
                </Link>
            </>
        );
    }
    if (!xong) return null;
    const p = phanTiep(luot.parts, d.phan);
    return (
        <Link to={p ? duongPhan(d.de, d.luot, p) : `/de-luyen/${d.de}`} className={NUT_TIEP}>
            {p ? (
                <span className="min-w-0 break-words">
                    {t('deLuyen.phanTiep')}{' '}
                    <b lang="de" className="font-display font-extrabold">
                        {p.title}
                    </b>
                </span>
            ) : (
                t('deLuyen.xemLaiNop')
            )}
            <ArrowRight size={20} aria-hidden="true" className="shrink-0" />
        </Link>
    );
}
