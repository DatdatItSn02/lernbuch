// Giao diện L, đợt 18e (docs/viec-giao-dien-l-dot-18.md mục 7, 2b.5): ghi âm bằng micro rồi nghe lại, cạnh bài mẫu đọc bằng giọng
// của máy. Bản ghi chỉ ở trong bộ nhớ trình duyệt: không gửi đi, không lưu; gỡ màn thì tắt micro và thu hồi địa chỉ blob.
import { Mic, Pause, Play, Square } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { nghe as ngheChu, dungPhat } from '../../lib/amThanh';
import { useGiongMay } from '../../lib/docDong';
import { batDauGhi, coMicro, LoiGhiAm, type LoiMicro, type PhienGhi } from '../../lib/ghiAm';
import { t, type Khoa } from '../../i18n';

export const SO_COT = 44;
const CHU_MICRO: Record<LoiMicro, Khoa> = { 'tu-choi': 'phatAm.tuChoiMicro', 'khong-co': 'phatAm.khongCoMicro', loi: 'phatAm.loiGhi' };
const dongHo = (giay: number) => `${Math.floor(giay / 60)}:${String(Math.floor(giay) % 60).padStart(2, '0')}`;

type TrangThai = { o: 'san' } | { o: 'xin' } | { o: 'ghi'; giay: number } | { o: 'xong'; url: string; giay: number } | { o: 'loi'; loai: LoiMicro };

/** Gom dãy mức âm về đúng SO_COT cột (lấy mức cao nhất của mỗi khoảng). */
export function gomSong(muc: number[], cot = SO_COT): number[] {
    if (muc.length === 0) return Array<number>(cot).fill(0);
    return Array.from({ length: cot }, (_, i) => {
        const a = Math.floor((i * muc.length) / cot);
        return Math.max(...muc.slice(a, Math.max(a + 1, Math.floor(((i + 1) * muc.length) / cot))));
    });
}

/** Chia bài mẫu thành câu: giọng của máy đọc từng câu (đoạn dài bị một số trình duyệt cắt giữa chừng). */
export const tachCau = (chu: string) =>
    chu
        .split(/(?<=[.!?…])\s+|\n+/)
        .map((x) => x.trim())
        .filter(Boolean);

function DaiSong({ muc, phan }: { muc: number[]; /** Phần đã nghe (0 đến 1); không có thì mọi cột cùng màu. */ phan?: number }) {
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

export function GhiNgheLai({ toiDaGiay, mau = null, onGhiXong }: { toiDaGiay: number; /** Bài mẫu; null: chưa cho xem hay không có. url: file âm thanh có sẵn. */ mau?: { chu: string; url?: string | null } | null; onGhiXong?: () => void }) {
    const [tt, setTt] = useState<TrangThai>({ o: 'san' });
    const [muc, setMuc] = useState<number[]>([]);
    const [ngheMinh, setNgheMinh] = useState(false);
    const [phan, setPhan] = useState(0);
    const [ngheFile, setNgheFile] = useState(false);
    const phien = useRef<PhienGhi | null>(null);
    const luot = useRef(0);
    const giay = useRef(0);
    const url = useRef<string | null>(null);
    const audio = useRef<HTMLAudioElement>(null);
    const nutChinh = useRef<HTMLButtonElement>(null);
    const mauChu = mau?.chu ?? '';
    const cauMau = useMemo(() => tachCau(mauChu).map((text) => ({ text })), [mauChu]);
    const may = useGiongMay(cauMau);

    const boUrl = () => {
        if (url.current) URL.revokeObjectURL(url.current);
        url.current = null;
    };
    useEffect(
        () => () => {
            luot.current++;
            phien.current?.huy();
            phien.current = null;
            boUrl();
            dungPhat();
        },
        [],
    );

    const imHet = () => {
        audio.current?.pause();
        may.dung();
        dungPhat();
        setNgheFile(false);
    };

    const xong = async (ma: number) => {
        const p = phien.current;
        if (!p || ma !== luot.current) return;
        phien.current = null;
        try {
            const blob = await p.dung();
            if (ma !== luot.current) return;
            boUrl();
            url.current = URL.createObjectURL(blob);
            setPhan(0);
            setTt({ o: 'xong', url: url.current, giay: Math.max(1, giay.current) });
            onGhiXong?.();
        } catch {
            if (ma === luot.current) setTt({ o: 'loi', loai: 'loi' });
        }
    };

    const ghi = async () => {
        imHet();
        const ma = ++luot.current;
        giay.current = 0;
        setMuc([]);
        setTt({ o: 'xin' });
        try {
            const p = await batDauGhi({
                toiDaGiay,
                onGiay: (g) => {
                    giay.current = g;
                    if (ma === luot.current) setTt((cu) => (cu.o === 'ghi' ? { o: 'ghi', giay: g } : cu));
                },
                onTuDung: () => void xong(ma),
                onMuc: (m) => {
                    if (ma === luot.current) setMuc((cu) => [...cu, m]);
                },
            });
            if (ma !== luot.current) return p.huy();
            phien.current = p;
            setTt({ o: 'ghi', giay: 0 });
        } catch (e) {
            if (ma === luot.current) setTt({ o: 'loi', loai: e instanceof LoiGhiAm ? e.loai : 'loi' });
        }
    };

    const bamMinh = () => {
        const a = audio.current;
        if (!a) return;
        if (ngheMinh) return a.pause();
        imHet();
        void a.play().catch(() => setNgheMinh(false));
    };
    const bamMau = async () => {
        if (may.dangPhat || ngheFile) return imHet();
        imHet();
        if (!mau?.url) return may.phatTu(0);
        setNgheFile(true);
        await ngheChu(mau.chu, { url: mau.url });
        setNgheFile(false);
    };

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
                            <audio
                                ref={audio}
                                src={tt.url}
                                preload="auto"
                                onPlay={() => setNgheMinh(true)}
                                onPause={() => setNgheMinh(false)}
                                onEnded={() => {
                                    setNgheMinh(false);
                                    setPhan(1);
                                }}
                                // Bản ghi của Chrome không có độ dài trong file: tính theo số giây đã ghi
                                onTimeUpdate={(e) => setPhan(Math.min(1, e.currentTarget.currentTime / tt.giay))}
                                className="hidden"
                            />
                        </DongNghe>
                    )}
                    {mau && cauMau.length > 0 && (
                        <DongNghe ten={t('ghiNghe.baiMau')} nhan={t('ghiNghe.ngheMau')} dang={may.dangPhat || ngheFile} onBam={() => void bamMau()}>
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
                ref={nutChinh}
                type="button"
                disabled={tt.o === 'xin'}
                onClick={() => void (dangGhi ? xong(luot.current) : ghi())}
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
export function NutNgheLai({ blob }: { blob: Blob }) {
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
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken"
            >
                {dang ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
                {t(dang ? 'ghiNghe.thoi' : 'ghiNghe.ngheLaiBai')}
            </button>
            <audio ref={audio} src={url} onPlay={() => setDang(true)} onPause={() => setDang(false)} onEnded={() => setDang(false)} className="hidden" />
        </>
    );
}
