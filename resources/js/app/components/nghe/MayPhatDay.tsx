// Giao diện L, đợt 18b: máy phát dính đáy khối nghe: vạch từng câu, câu trước, phát hay dừng, câu sau.
// Đợt 27e: năm mốc tốc độ; chỗ hẹp thì dãy mốc là hàng thứ hai, chỗ rộng (từ 64rem) thì nằm cùng hàng với nút phát.
import { Pause, Play, Repeat, SkipBack, SkipForward } from 'lucide-react';
import { so, t } from '../../i18n';
import type { TocDo } from '../../lib/tocDo';
import { ChonTocDo } from './ChonTocDo';

/** Bài nhiều câu hơn chừng này (bài đọc) thì vạch từng câu quá mảnh: đổi sang một vạch chạy cả bài. */
const VACH_TOI_DA = 40;
const NUT = 'grid h-11 w-11 min-w-9 place-items-center rounded-md text-on-box transition-colors duration-200 hover:bg-on-box/12 disabled:opacity-40 disabled:hover:bg-transparent';

export function MayPhatDay({
    so: tong,
    nay,
    phan,
    dang,
    khoa = false,
    tocDo,
    lap,
    onChon,
    onPhatDung,
    onTocDo,
    onLap,
    dinh = true,
    day = '0px',
}: {
    /** Số câu của bài. */
    so: number;
    nay: number;
    /** Phần đã đọc của câu đang nghe, 0 đến 1. */
    phan: number;
    dang: boolean;
    khoa?: boolean;
    tocDo: TocDo;
    lap?: boolean;
    onChon: (i: number) => void;
    onPhatDung: () => void;
    onTocDo: (x: TocDo) => void;
    onLap?: () => void;
    /** Dính đáy màn trong lúc khối nghe còn trên màn; day: chừa phần nút đáy của màn chứa nó. */
    dinh?: boolean;
    day?: string;
}) {
    return (
        <div
            data-may-phat
            data-an-khi-go
            style={dinh ? { bottom: day } : undefined}
            className={`@container ${dinh ? 'sticky z-10' : ''} rounded-t-md bg-box-2 px-3 pt-3.5 text-on-box sm:px-4 ${dinh && day === '0px' ? 'pb-[max(0.75rem,env(safe-area-inset-bottom))]' : 'pb-3'}`}
        >
            <div aria-hidden="true" data-vach-cau className="flex gap-1">
                {tong > VACH_TOI_DA && (
                    <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-sm bg-on-box/20">
                        <span className="block h-full bg-nhan" style={{ width: `${(((nay + phan) / tong) * 100).toFixed(1)}%` }} />
                    </span>
                )}
                {Array.from({ length: tong > VACH_TOI_DA ? 0 : tong }, (_, i) => (
                    <span key={i} className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-sm bg-on-box/20">
                        <span className="block h-full bg-nhan" style={{ width: `${Math.round((i < nay ? 1 : i > nay ? 0 : phan) * 100)}%` }} />
                    </span>
                ))}
            </div>
            <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-x-1 gap-y-2.5 @xl:gap-x-3">
                <span className="flex items-center gap-2 text-label whitespace-nowrap tabular-nums">
                    {t('nghe.cauSo', { n: so(nay + 1), tong: so(tong) })}
                    {dang && (
                        <span aria-hidden="true" data-nhip className="hidden h-5 items-center gap-0.5 sm:flex">
                            {Array.from({ length: 9 }, (_, i) => (
                                <i key={i} className="lb-nhip block h-full w-[3px] rounded-[1px] bg-nhan" style={{ animationDelay: `${-((i * 7) % 9) * 90}ms` }} />
                            ))}
                        </span>
                    )}
                </span>
                <div className="flex items-center gap-1 sm:gap-2">
                    <button type="button" className={NUT} disabled={khoa || nay === 0} onClick={() => onChon(nay - 1)} aria-label={t('nghe.cauTruoc')} aria-keyshortcuts="ArrowLeft">
                        <SkipBack size={22} aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        disabled={khoa}
                        onClick={onPhatDung}
                        aria-label={dang ? t('nghe.dung') : t('nghe.phat')}
                        aria-keyshortcuts="Space"
                        className="grid size-[60px] shrink-0 place-items-center rounded-md bg-nhan text-on-nhan transition-colors duration-200 hover:bg-nhan-strong disabled:opacity-50"
                    >
                        {dang ? <Pause size={28} fill="currentColor" aria-hidden="true" /> : <Play size={28} fill="currentColor" aria-hidden="true" />}
                    </button>
                    <button type="button" className={NUT} disabled={khoa || nay >= tong - 1} onClick={() => onChon(nay + 1)} aria-label={t('nghe.cauSau')} aria-keyshortcuts="ArrowRight">
                        <SkipForward size={22} aria-hidden="true" />
                    </button>
                </div>
                {/* Chỗ hẹp: nút lặp ở cuối hàng, dãy mốc xuống hàng riêng; chỗ rộng: cả hai ở bên phải */}
                <div className={onLap ? 'contents @5xl:flex @5xl:items-center @5xl:justify-end @5xl:gap-3' : 'contents @4xl:flex @4xl:justify-end'}>
                    {onLap && (
                        <button
                            type="button"
                            aria-pressed={lap}
                            onClick={onLap}
                            aria-label={t('nghe.lapCau')}
                            aria-keyshortcuts="R"
                            className={`${NUT} justify-self-end ${lap ? 'bg-nhan text-on-nhan hover:bg-nhan-strong' : ''}`}
                        >
                            <Repeat size={20} aria-hidden="true" />
                        </button>
                    )}
                    <ChonTocDo tocDo={tocDo} onDoi={onTocDo} nen="toi" className={`col-span-3 @5xl:w-[22rem] ${onLap ? '' : '@4xl:w-[20rem]'}`} />
                </div>
            </div>
        </div>
    );
}
