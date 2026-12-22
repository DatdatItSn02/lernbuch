// Giao diện L, đợt 18b: máy phát dính đáy khối nghe: vạch từng câu, câu trước, phát hay dừng, câu sau, tốc độ.
import { Pause, Play, Repeat, SkipBack, SkipForward } from 'lucide-react';
import { so, t } from '../../i18n';

const NUT = 'grid h-11 w-11 min-w-9 place-items-center rounded-md text-on-box transition-colors duration-200 hover:bg-on-box/12 disabled:opacity-40 disabled:hover:bg-transparent';

export function MayPhatDay({
    so: tong,
    nay,
    phan,
    dang,
    khoa = false,
    cham,
    lap,
    onChon,
    onPhatDung,
    onCham,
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
    cham: boolean;
    lap?: boolean;
    onChon: (i: number) => void;
    onPhatDung: () => void;
    onCham: () => void;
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
            className={`${dinh ? 'sticky z-10' : ''} rounded-t-[20px] bg-box-2 px-3 pt-3.5 sm:px-4 pb-[max(0.9rem,env(safe-area-inset-bottom))] text-on-box`}
        >
            <div aria-hidden="true" data-vach-cau className="flex gap-1">
                {Array.from({ length: tong }, (_, i) => (
                    <span key={i} className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-sm bg-on-box/20">
                        <span className="block h-full bg-nhan" style={{ width: `${Math.round((i < nay ? 1 : i > nay ? 0 : phan) * 100)}%` }} />
                    </span>
                ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-1 sm:gap-2">
                <span className="flex min-w-10 flex-1 items-center gap-2 text-label whitespace-nowrap tabular-nums">
                    {t('nghe.cauSo', { n: so(nay + 1), tong: so(tong) })}
                    {dang && (
                        <span aria-hidden="true" data-nhip className="hidden h-5 items-center gap-0.5 sm:flex">
                            {Array.from({ length: 9 }, (_, i) => (
                                <i key={i} className="lb-nhip block h-full w-[3px] rounded-[1px] bg-nhan" style={{ animationDelay: `${-((i * 7) % 9) * 90}ms` }} />
                            ))}
                        </span>
                    )}
                </span>
                <button type="button" className={NUT} disabled={khoa || nay === 0} onClick={() => onChon(nay - 1)} aria-label={t('nghe.cauTruoc')} aria-keyshortcuts="ArrowLeft">
                    <SkipBack size={22} aria-hidden="true" />
                </button>
                <button
                    type="button"
                    disabled={khoa}
                    onClick={onPhatDung}
                    aria-label={dang ? t('nghe.dung') : t('nghe.phat')}
                    aria-keyshortcuts="Space"
                    className="grid size-[60px] shrink-0 place-items-center rounded-[20px] bg-nhan text-on-nhan transition-colors duration-200 hover:bg-nhan-strong disabled:opacity-50"
                >
                    {dang ? <Pause size={28} fill="currentColor" aria-hidden="true" /> : <Play size={28} fill="currentColor" aria-hidden="true" />}
                </button>
                <button type="button" className={NUT} disabled={khoa || nay >= tong - 1} onClick={() => onChon(nay + 1)} aria-label={t('nghe.cauSau')} aria-keyshortcuts="ArrowRight">
                    <SkipForward size={22} aria-hidden="true" />
                </button>
                <span className="flex flex-1 items-center justify-end gap-1">
                    {onLap && (
                        <button type="button" aria-pressed={lap} onClick={onLap} aria-label={t('nghe.lapCau')} aria-keyshortcuts="R" className={`${NUT} ${lap ? 'bg-nhan text-on-nhan hover:bg-nhan-strong' : ''}`}>
                            <Repeat size={20} aria-hidden="true" />
                        </button>
                    )}
                    <button
                        type="button"
                        aria-pressed={cham}
                        onClick={onCham}
                        aria-keyshortcuts="S"
                        className={`min-h-11 min-w-12 rounded-md border border-on-box/30 px-2 text-label font-bold tabular-nums transition-colors duration-200 ${cham ? 'bg-nhan text-on-nhan' : 'hover:bg-on-box/12'}`}
                    >
                        <span className="sr-only">{t('nghe.cheDoCham')}</span>
                        <span aria-hidden="true">{t('nghe.tocDoCham')}</span>
                    </button>
                </span>
            </div>
        </div>
    );
}
