// Giao diện L, đợt 27f: ghi âm và nghe lại trong một hàng, mở ngay dưới hàng nút của thẻ từ (bản mẫu design/mau/dot-27/the-tu.html).
import { Mic, Pause, Play, Square } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { t } from '../../i18n';
import { CHU_MICRO, dongHo, gomSong, useGhiNghe } from '../noi/useGhiNghe';

const COT = 22;
const NUT_NGHE =
    'inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md border border-line-strong bg-sheet px-3 text-label font-semibold transition-colors duration-200 hover:bg-paper disabled:opacity-45';

/** Mở ra là ghi luôn (người học vừa bấm nút micro). Bấm nút màu bút để dừng; xong thì nghe lại bản mình và bài mẫu cạnh nhau. */
export function GhiGon({ mau, toiDaGiay }: { mau: { chu: string; url?: string | null }; toiDaGiay: number }) {
    const { tt, muc, may, ngheMinh, ngheMau, phan, ghi, dung, bamMinh, bamMau, audio } = useGhiNghe({ toiDaGiay, mau });
    const batDau = useRef(ghi);
    useEffect(() => batDau.current(), []);
    const dangGhi = tt.o === 'ghi';
    const song = dangGhi ? [...Array<number>(Math.max(0, COT - muc.length)).fill(0), ...muc.slice(-COT)] : gomSong(muc, COT);
    const daNghe = dangGhi ? COT : Math.round(phan * COT);

    return (
        <div role="group" aria-label={t('ghiNghe.khoi')} data-ghi-nghe={tt.o} className="rounded-md bg-sunken p-2">
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    disabled={tt.o === 'xin'}
                    onClick={dangGhi ? dung : ghi}
                    aria-label={t(dangGhi ? 'ghiNghe.dung' : tt.o === 'san' ? 'ghiNghe.nut' : 'ghiNghe.noiLai')}
                    title={t('ghiNghe.rieng')}
                    className="grid size-11 shrink-0 place-items-center rounded-md bg-pen text-paper transition-colors duration-200 hover:bg-pen/90 disabled:opacity-60"
                >
                    {dangGhi ? <Square size={18} fill="currentColor" aria-hidden="true" className="motion-safe:animate-pulse" /> : <Mic size={20} aria-hidden="true" />}
                </button>
                <span aria-hidden="true" data-song className="flex h-7 min-w-0 flex-1 items-center gap-[2px]">
                    {song.map((m, i) => (
                        <i
                            key={i}
                            className={`min-w-px flex-1 rounded-[2px] transition-[height] duration-100 motion-reduce:transition-none ${i < daNghe ? 'bg-pen' : 'bg-line-strong/60'}`}
                            style={{ height: `${Math.max(10, Math.round(m * 100))}%` }}
                        />
                    ))}
                </span>
                {dangGhi ? (
                    <span className="shrink-0 pr-1 text-label font-semibold tabular-nums">
                        {dongHo(tt.giay)} / {dongHo(toiDaGiay)}
                    </span>
                ) : (
                    <>
                        <button type="button" disabled={tt.o !== 'xong'} onClick={bamMinh} aria-label={`${t('ghiNghe.ban')}: ${t(ngheMinh ? 'ghiNghe.thoi' : 'ghiNghe.ngheCuaBan')}`} className={NUT_NGHE}>
                            {ngheMinh ? <Pause size={16} fill="currentColor" aria-hidden="true" /> : <Play size={16} fill="currentColor" aria-hidden="true" />}
                            {t('ghiNghe.ban')}
                        </button>
                        <button type="button" onClick={bamMau} aria-label={`${t('ghiNghe.mau')}: ${t(ngheMau ? 'ghiNghe.thoi' : 'ghiNghe.ngheMau')}`} className={NUT_NGHE}>
                            {ngheMau ? <Pause size={16} fill="currentColor" aria-hidden="true" /> : <Play size={16} fill="currentColor" aria-hidden="true" />}
                            {t('ghiNghe.mau')}
                        </button>
                    </>
                )}
            </div>
            {tt.o === 'xong' && <audio {...audio} src={tt.url} className="hidden" />}
            <p role="status" className={tt.o === 'xin' ? 'mt-1.5 px-1 text-label' : 'sr-only'}>
                {tt.o === 'xin' ? t('ghiNghe.xinMicro') : dangGhi ? t('ghiNghe.dangGhi') : ''}
            </p>
            {may.trangThai === 'loi' && (
                <p role="alert" className="mt-1.5 px-1 text-label text-danger-ink">
                    {t('nghe.khongCoGiong')}
                </p>
            )}
            {tt.o === 'loi' && (
                <div role="alert" className="mt-1.5 px-1 text-label">
                    <p className="font-semibold">{t(CHU_MICRO[tt.loai])}</p>
                    {tt.loai === 'tu-choi' && <p className="mt-0.5 text-ink-2">{t('ghiNghe.cachBat')}</p>}
                </div>
            )}
        </div>
    );
}
