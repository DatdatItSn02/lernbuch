// Giao diện L, đợt 18e (docs/viec-giao-dien-l-dot-18.md mục 7, 2b.5): ghi âm bằng micro rồi nghe lại, cạnh bài mẫu đọc bằng giọng
// của máy. Bản ghi chỉ ở trong bộ nhớ trình duyệt: không gửi đi, không lưu; gỡ màn thì tắt micro và thu hồi địa chỉ blob.
import { Mic, Pause, Play, Square } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { coMicro } from '../../lib/ghiAm';
import { t } from '../../i18n';
import { CHU_MICRO, dongHo, gomSong, SO_COT, useGhiNghe, type BaiMau } from './useGhiNghe';

export { gomSong, SO_COT, tachCau } from './useGhiNghe';

/** Dải sóng: mỗi cột một mức âm (0 đến 1). Cũng dùng ở khối ghi âm của Bài nói (25/12). */
export function DaiSong({ muc, phan }: { muc: number[]; /** Phần đã nghe (0 đến 1); không có thì mọi cột cùng màu. */ phan?: number }) {
    return (
        <span aria-hidden="true" data-song className="flex h-full min-w-0 flex-1 items-center gap-[3px]">
            {muc.map((m, i) => (
                <i
                    key={i}
                    className={`min-w-px flex-1 rounded-[2px] transition-[height] duration-100 motion-reduce:transition-none ${phan === undefined || i < phan * muc.length ? 'bg-nhan' : 'bg-on-box/30'}`}
                    style={{ height: `${Math.max(6, Math.round(m * 100))}%` }}
                />
            ))}
        </span>
    );
}

function DongNghe({ ten, nhan, dang, onBam, children }: { ten: string; nhan: string; dang: boolean; onBam: () => void; children: ReactNode }) {
    return (
        <div className="flex items-center gap-3">
            <button
                type="button"
                onClick={onBam}
                aria-label={dang ? t('ghiNghe.thoi') : nhan}
                className="grid size-12 shrink-0 place-items-center rounded-md bg-on-box text-box transition-colors duration-200 hover:bg-on-box/85"
            >
                {dang ? <Pause size={20} fill="currentColor" aria-hidden="true" /> : <Play size={20} fill="currentColor" aria-hidden="true" />}
            </button>
            <div className="min-w-0 flex-1">
                <p className="text-label font-semibold">{ten}</p>
                <div className="mt-1 flex h-7">{children}</div>
            </div>
        </div>
    );
}

export function GhiNgheLai({ toiDaGiay, mau = null, onGhiXong }: { toiDaGiay: number; mau?: BaiMau; onGhiXong?: () => void }) {
    const { tt, muc, cauMau, may, ngheMinh, ngheMau, phan, ghi, dung, bamMinh, bamMau, audio } = useGhiNghe({ toiDaGiay, mau, onGhiXong });

    if (!coMicro()) return <p className="max-w-prose text-ink-2">{t('ghiNghe.khongHoTro')}</p>;

    const dangGhi = tt.o === 'ghi';
    const song = dangGhi ? [...Array<number>(Math.max(0, SO_COT - muc.length)).fill(0), ...muc.slice(-SO_COT)] : gomSong(muc);
    const cauNay = may.nay.i;

    return (
        <div role="group" aria-label={t('ghiNghe.khoi')} data-ghi-nghe={tt.o} className="max-w-[34rem] rounded-[20px] bg-box p-4 text-on-box sm:p-5">
            <div className="flex items-baseline justify-between gap-3">
                <p className="font-display leading-none font-extrabold tabular-nums">
                    <span className="text-[2.25rem]">{dongHo(tt.o === 'ghi' || tt.o === 'xong' ? tt.giay : 0)}</span>
                    <span className="text-on-box-2"> / {dongHo(toiDaGiay)}</span>
                </p>
                <p role="status" className="flex items-center gap-2 text-label font-semibold">
                    {dangGhi && (
                        <>
                            <span aria-hidden="true" className="size-2.5 rounded-[2px] bg-nhan motion-safe:animate-pulse" />
                            {t('ghiNghe.dangGhi')}
                        </>
                    )}
                    {tt.o === 'xin' && t('ghiNghe.xinMicro')}
                </p>
            </div>

            {tt.o !== 'xong' && (
                <div className="mt-3 flex h-16">
                    <DaiSong muc={song} phan={dangGhi ? undefined : 0} />
                </div>
            )}
            {(tt.o === 'xong' || mau) && (
                <div className="mt-4 space-y-3">
                    {tt.o === 'xong' && (
                        <DongNghe ten={t('ghiNghe.cuaBan')} nhan={t('ghiNghe.ngheCuaBan')} dang={ngheMinh} onBam={bamMinh}>
                            <DaiSong muc={song} phan={phan} />
                            <audio {...audio} src={tt.url} className="hidden" />
                        </DongNghe>
                    )}
                    {mau && cauMau.length > 0 && (
                        <DongNghe ten={t('ghiNghe.baiMau')} nhan={t('ghiNghe.ngheMau')} dang={ngheMau} onBam={bamMau}>
                            <span aria-hidden="true" className="flex min-w-0 flex-1 items-center gap-1">
                                {cauMau.map((c, i) => (
                                    <span key={i} className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-sm bg-on-box/20">
                                        <span className="block h-full bg-nhan" style={{ width: `${Math.round(100 * (i < cauNay ? 1 : i > cauNay ? 0 : may.nay.kyTu / Math.max(1, c.text.length)))}%` }} />
                                    </span>
                                ))}
                            </span>
                        </DongNghe>
                    )}
                </div>
            )}
            {may.trangThai === 'loi' && (
                <p role="alert" className="mt-3 text-label">
                    {t('nghe.khongCoGiong')}
                </p>
            )}
            {tt.o === 'loi' && (
                <div role="alert" className="mt-3">
                    <p className="font-semibold">{t(CHU_MICRO[tt.loai])}</p>
                    {tt.loai === 'tu-choi' && <p className="mt-1 text-label text-on-box-2">{t('ghiNghe.cachBat')}</p>}
                </div>
            )}

            <button
                type="button"
                disabled={tt.o === 'xin'}
                onClick={dangGhi ? dung : ghi}
                className={`mt-4 flex min-h-14 w-full items-center justify-center gap-2.5 rounded-md px-5 text-title font-bold transition-colors duration-200 disabled:opacity-60 ${
                    dangGhi ? 'bg-on-box text-box hover:bg-on-box/85' : 'bg-nhan text-on-nhan hover:bg-nhan-strong'
                }`}
            >
                {dangGhi ? <Square size={20} fill="currentColor" aria-hidden="true" /> : <Mic size={22} aria-hidden="true" />}
                {t(dangGhi ? 'ghiNghe.dung' : tt.o === 'xong' ? 'ghiNghe.noiLai' : 'ghiNghe.nut')}
            </button>
            <p className="mt-2.5 text-label text-on-box-2">{t('ghiNghe.rieng')}</p>
        </div>
    );
}

/** Nghe lại bản vừa ghi ở luồng chấm phát âm (Azure): máy vẫn chấm như cũ, người học nghe lại giọng mình. */
export function NutNgheLai({ blob, gon = false }: { blob: Blob; /** Đợt 27f: chữ ngắn "Bạn" (đứng cạnh nút "Mẫu"), tên đọc vẫn đủ. */ gon?: boolean }) {
    const [url, setUrl] = useState<string | null>(null);
    const [dang, setDang] = useState(false);
    const audio = useRef<HTMLAudioElement>(null);
    useEffect(() => {
        const u = URL.createObjectURL(blob);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- địa chỉ blob phải tạo và thu hồi theo vòng đời của màn
        setUrl(u);
        return () => URL.revokeObjectURL(u);
    }, [blob]);
    if (!url) return null;
    return (
        <>
            <button
                type="button"
                onClick={() => (dang ? audio.current?.pause() : void audio.current?.play().catch(() => setDang(false)))}
                aria-label={gon ? `${t('ghiNghe.ban')}: ${t(dang ? 'ghiNghe.thoi' : 'ghiNghe.ngheLaiBai')}` : undefined}
                className={
                    gon
                        ? 'inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-sheet px-3 text-label font-semibold transition-colors duration-200 hover:border-line-strong hover:bg-sunken'
                        : 'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken'
                }
            >
                {dang ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
                {t(gon ? 'ghiNghe.ban' : dang ? 'ghiNghe.thoi' : 'ghiNghe.ngheLaiBai')}
            </button>
            <audio ref={audio} src={url} onPlay={() => setDang(true)} onPause={() => setDang(false)} onEnded={() => setDang(false)} className="hidden" />
        </>
    );
}
