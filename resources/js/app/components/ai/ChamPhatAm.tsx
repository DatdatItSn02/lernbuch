// Nút đọc và chấm phát âm ở thẻ từ, câu ví dụ, kết quả tra từ. Azure chấm ở máy chủ (gửi WAV 16 kHz), hoặc bản dự phòng:
// trình duyệt tự nhận giọng, máy chủ so chữ. Kết quả hiện ngay dưới nút. Micro luôn được tắt sau mỗi lượt và khi rời trang.
import { ChevronDown, Mic, Square } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { MoiNangCap } from '../Goi';
import { ngonNgu, t, type Khoa } from '../../i18n';
import { LoiApi } from '../../lib/api';
import { batDauGhi, coMicro, LoiGhiAm, sangWav16k, type LoiMicro, type PhienGhi } from '../../lib/ghiAm';
import { coNhanGiong, nhanGiong } from '../../lib/nhanGiong';
import { chamDuPhong, chamPhatAm, type KetQuaDat, type KetQuaDuPhong, type KetQuaPhatAm, type MucDoc, type TuCham } from '../../lib/phatAm';
import { sangBase64 } from '../../lib/wav';
import { useTaiKhoan } from '../../state/taiKhoan';
import { AudioButton } from '../AudioButton';
import { NutNgheLai } from '../noi/GhiNgheLai';
import { chuLoi } from './CongAi';
import { gioMoi, NUT_PHU_AI } from './KetQuaAi';

type Props = {
    cardId?: number;
    exampleId?: number;
    /** Đức–Anh đợt 6: câu đọc theo; kết quả có dòng đạt, chưa đạt và báo lên qua onKetQua. */
    sentenceId?: number;
    onKetQua?: (kq: KetQuaDat) => void;
    chu: string;
    url?: string | null;
    nhan?: string;
    /** Đợt 27f: người học vừa bấm nút micro để mở khung này, nên mở ra là ghi luôn. */
    batDauNgay?: boolean;
};

type TrangThai =
    | { o: 'san' }
    | { o: 'ghi'; giay: number }
    | { o: 'cham' }
    | { o: 'azure'; kq: KetQuaPhatAm; conLai: number; blob: Blob }
    | { o: 'duPhong'; kq: KetQuaDuPhong; nghe: string }
    | { o: 'loi'; chu: string; them?: string; api?: LoiApi };

const NUT_DUNG = 'inline-flex min-h-11 items-center gap-2 rounded-md bg-pen px-4 font-bold text-paper transition-colors duration-200 hover:bg-pen/90';

const CHU_MICRO: Record<LoiMicro, Khoa> = { 'tu-choi': 'phatAm.tuChoiMicro', 'khong-co': 'phatAm.khongCoMicro', loi: 'phatAm.loiGhi' };

export function NutPhatAm({ cardId, exampleId, sentenceId, onKetQua, chu, url = null, nhan, batDauNgay = false }: Props) {
    const { toi, taiLaiToi } = useTaiKhoan();
    const ai = toi?.ai;
    const pron = ai?.state === 'ready' ? ai.pron : undefined;
    const [tt, setTt] = useState<TrangThai>({ o: 'san' });
    const phien = useRef<PhienGhi | null>(null);
    const nghe = useRef<ReturnType<typeof nhanGiong> | null>(null);
    const dem = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
    const conSong = useRef(true);
    const dangXong = useRef(false);

    const muc: MucDoc | null = sentenceId ? { sentence_id: sentenceId } : exampleId ? { example_id: exampleId } : cardId ? { card_id: cardId } : null;
    const toiDa = pron?.max_seconds ?? 15;

    const donDep = useCallback(() => {
        if (dem.current !== undefined) clearInterval(dem.current);
        dem.current = undefined;
        phien.current?.huy();
        phien.current = null;
        nghe.current?.huy();
        nghe.current = null;
    }, []);

    useEffect(() => {
        conSong.current = true;
        return () => {
            conSong.current = false;
            donDep();
        };
    }, [donDep]);

    const datTt = (v: TrangThai) => {
        if (conSong.current) setTt(v);
    };

    const baoLoiApi = (e: unknown) => {
        if (e instanceof LoiApi && e.trangThai === 409) void taiLaiToi();
        const resetAt = e instanceof LoiApi && typeof e.than.reset_at === 'number' ? e.than.reset_at : null;
        datTt({ o: 'loi', chu: chuLoi(e), them: e instanceof LoiApi && e.ma === 'phat_am_het_luot' && resetAt !== null ? t('ai.coLuotMoiLuc', { gio: gioMoi(resetAt, toi?.timezone) }) : undefined, api: e instanceof LoiApi ? e : undefined });
    };

    // --- Azure: ghi, đổi sang WAV 16 kHz, gửi
    const guiAzure = async () => {
        const p = phien.current;
        if (!p || !muc || dangXong.current) return;
        dangXong.current = true;
        phien.current = null;
        datTt({ o: 'cham' });
        try {
            const blob = await p.dung();
            const wav = await sangWav16k(blob);
            const r = await chamPhatAm(muc, sangBase64(wav));
            datTt({ o: 'azure', kq: r.data, conLai: r.meta.remaining, blob });
            if (r.data.pass && conSong.current) onKetQua?.(r.data.pass);
        } catch (e) {
            if (e instanceof LoiGhiAm) datTt({ o: 'loi', chu: t(CHU_MICRO[e.loai]) });
            else baoLoiApi(e);
        } finally {
            dangXong.current = false;
        }
    };

    const ghiAzure = async () => {
        if (!coMicro()) return datTt({ o: 'loi', chu: t('phatAm.khongCoMicro') });
        try {
            datTt({ o: 'ghi', giay: 0 });
            phien.current = await batDauGhi({
                toiDaGiay: toiDa,
                onGiay: (g) => datTt({ o: 'ghi', giay: g }),
                onTuDung: () => void guiAzure(),
            });
            if (!conSong.current) donDep();
        } catch (e) {
            phien.current = null;
            datTt({ o: 'loi', chu: t(CHU_MICRO[e instanceof LoiGhiAm ? e.loai : 'loi']) });
        }
    };

    // --- Bản dự phòng: trình duyệt nghe, máy chủ so chữ
    const ngheTrinhDuyet = async () => {
        if (!muc) return;
        const n = nhanGiong({ toiDaGiay: toiDa });
        nghe.current = n;
        datTt({ o: 'ghi', giay: 0 });
        let g = 0;
        dem.current = setInterval(() => {
            g = Math.min(toiDa, g + 1);
            datTt({ o: 'ghi', giay: g });
        }, 1000);
        const kq = await n.ketQua;
        if (dem.current !== undefined) clearInterval(dem.current);
        dem.current = undefined;
        if (nghe.current !== n) return; // đã huỷ
        nghe.current = null;
        if ('loi' in kq) {
            return datTt({ o: 'loi', chu: t(kq.loi === 'tu-choi' ? 'phatAm.tuChoiMicro' : kq.loi === 'khong-nghe' ? 'phatAm.im' : 'phatAm.loiGhi') });
        }
        datTt({ o: 'cham' });
        try {
            const r = await chamDuPhong(muc, kq.text);
            datTt({ o: 'duPhong', kq: r.data, nghe: kq.text });
            if (r.data.pass && conSong.current) onKetQua?.(r.data.pass);
        } catch (e) {
            baoLoiApi(e);
        }
    };

    const dungDuoc = !!muc && !!pron && (pron.mode === 'azure' || (pron.mode === 'browser' && coNhanGiong()));
    const trinhDuyet = pron?.mode === 'browser';
    const batDau = () => void (trinhDuyet ? ngheTrinhDuyet() : ghiAzure());
    const luotDau = useRef(batDauNgay && dungDuoc ? batDau : null);
    useEffect(() => luotDau.current?.(), []);

    if (!muc || !pron || pron.mode === 'off') return null;
    if (trinhDuyet && !coNhanGiong()) {
        return (
            <div className="mt-2">
                <p className="text-label text-ink-2">{t('phatAm.khongNhanGiong')}</p>
                <div className="mt-2">
                    <AudioButton text={chu} url={url} />
                </div>
            </div>
        );
    }

    const dung = () => {
        if (trinhDuyet) nghe.current?.dung();
        else void guiAzure();
    };
    const tenNut = nhan ?? t('phatAm.nut');

    return (
        <div className="mt-2">
            {tt.o === 'ghi' ? (
                <div className="flex flex-wrap items-center gap-3">
                    <button type="button" onClick={dung} className={NUT_DUNG}>
                        <Square size={16} aria-hidden="true" fill="currentColor" className="motion-safe:animate-pulse" />
                        {t('phatAm.dung')}
                    </button>
                    <span role="status" className="text-label font-semibold tabular-nums">
                        {t(trinhDuyet ? 'phatAm.dangNghe' : 'phatAm.dangGhi', { n: tt.giay, toiDa })}
                    </span>
                </div>
            ) : (
                tt.o === 'san' && (
                    <button type="button" onClick={batDau} className={NUT_PHU_AI}>
                        <Mic size={18} aria-hidden="true" />
                        {tenNut}
                    </button>
                )
            )}

            {tt.o === 'cham' && (
                <p role="status" className="text-ink-2">
                    {t('phatAm.dangCham')}
                </p>
            )}

            {tt.o === 'loi' && (
                <div role="alert">
                    <p className="font-semibold">{tt.chu}</p>
                    {tt.them && <p className="mt-1 text-ink-2">{tt.them}</p>}
                    <MoiNangCap loi={tt.api} hienGio={false} />
                </div>
            )}

            {(tt.o === 'azure' || tt.o === 'duPhong') && tt.kq.status === 'ok' && tt.kq.pass && <DongDat kq={tt.kq.pass} />}
            {tt.o === 'azure' && <KetQuaAzure kq={tt.kq} />}
            {tt.o === 'duPhong' && <KetQuaTrinhDuyet kq={tt.kq} nghe={tt.nghe} />}

            {(tt.o === 'azure' || tt.o === 'duPhong' || tt.o === 'loi') && (
                <>
                    <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" onClick={() => (setTt({ o: 'san' }), batDau())} className={`${NUT_PHU_AI} bg-sheet`}>
                            <Mic size={18} aria-hidden="true" />
                            {t('phatAm.docLai')}
                        </button>
                        {tt.o === 'azure' && <NutNgheLai blob={tt.blob} gon />}
                        <AudioButton text={chu} url={url} label={t('ghiNghe.mau')} />
                    </div>
                    {tt.o === 'azure' && tt.conLai >= 0 && <p className="mt-2 text-label text-ink-2">{t('phatAm.conLuot', { n: tt.conLai })}</p>}
                </>
            )}
        </div>
    );
}

/** Có máy chấm phát âm dùng được ở trình duyệt này không (Azure cần micro, bản dự phòng cần nhận giọng). */
export function useCoMayCham(): boolean {
    const ai = useTaiKhoan().toi?.ai;
    const pron = ai?.state === 'ready' ? ai.pron : undefined;
    return !!pron && (pron.mode === 'azure' ? coMicro() : pron.mode === 'browser' && coNhanGiong());
}

/** Dòng đạt hay chưa đạt của câu đọc theo (Đức–Anh đợt 6). */
function DongDat({ kq }: { kq: KetQuaDat }) {
    return (
        <p role="status" className={`mb-2 font-semibold ${kq.passed ? 'text-success-ink' : ''}`}>
            {t(kq.passed ? 'docTheo.dat' : 'docTheo.chuaDat', { x: kq.matched, n: kq.total })}
        </p>
    );
}

function KetQuaAzure({ kq }: { kq: KetQuaPhatAm }) {
    if (kq.status === 'empty') {
        return (
            <p role="alert" className="font-semibold">
                {t(kq.reason === 'noise' ? 'phatAm.on' : 'phatAm.im')}
            </p>
        );
    }
    return <BangDiem kq={kq} />;
}

/** Âm dưới ngần này điểm thì tô màu để người học biết đọc lại chỗ nào. */
const AM_YEU = 60;

/** Đợt 27f: điểm chung là số lớn trong một ô, ba điểm thành phần trên một dòng, từng từ là một nhãn (từ sai có màu và chữ nói sai gì); bấm một từ thì xem điểm từng âm ở hàng dưới. */
function BangDiem({ kq }: { kq: KetQuaPhatAm }) {
    const id = useId();
    const [mo, setMo] = useState<number | null>(null);
    const dong = [
        ['phatAm.chinhXac', kq.accuracy],
        ['phatAm.troiChay', kq.fluency],
        ['phatAm.dayDu', kq.completeness],
    ] as const;
    const am = mo === null ? null : kq.words[mo]?.phonemes;
    return (
        <div role="status">
            <div className="flex items-center gap-3">
                <p className="grid h-14 min-w-14 shrink-0 place-items-center rounded-md border border-line bg-sheet px-2 font-display text-headline leading-none font-extrabold tabular-nums">{kq.overall ?? '–'}</p>
                <div className="min-w-0">
                    <p className="font-bold">{t('phatAm.diem')}</p>
                    <dl className="flex flex-wrap gap-x-3 text-label text-ink-2">
                        {dong.map(([k, v]) => (
                            <div key={k} className="flex gap-1">
                                <dt>{t(k)}</dt>
                                <dd className="font-semibold text-ink tabular-nums">{v ?? '–'}</dd>
                            </div>
                        ))}
                    </dl>
                </div>
            </div>
            <ul lang="de" aria-label={t('phatAm.cauMau')} className="mt-2.5 flex flex-wrap gap-1.5">
                {kq.words.map((w, i) => (
                    <TuAzure key={`${i}-${w.word}`} w={w} mo={mo === i} hang={`${id}-am`} onBam={() => setMo((cu) => (cu === i ? null : i))} />
                ))}
            </ul>
            {am && (
                <ul id={`${id}-am`} lang="de-fonipa" className="lb-doi mt-2 flex flex-wrap gap-1 text-label tabular-nums">
                    {am.map((p, i) => (
                        <li key={i} className={`rounded-[6px] px-1.5 py-1 ${p.score < AM_YEU ? 'bg-danger-tint font-semibold text-danger-ink' : 'border border-line bg-sheet'}`}>
                            {p.p} {p.score}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

const NHAN_TU = 'inline-flex min-h-9 flex-wrap items-center gap-x-1.5 rounded-[8px] border px-2.5 py-1';

function TuAzure({ w, mo, hang, onBam }: { w: TuCham; mo: boolean; hang: string; onBam: () => void }) {
    const loi = w.error !== 'none' ? t(`phatAm.loi_${w.error}` as Khoa) : null;
    const lop = `${NHAN_TU} ${loi ? 'border-transparent bg-danger-tint' : 'border-line bg-sheet'}`;
    const noiDung = (
        <>
            <span className={loi ? 'font-bold' : ''}>{w.word}</span>
            {loi && <span lang={ngonNgu()} className="text-label text-danger-ink">({loi})</span>}
        </>
    );
    if (!w.phonemes?.length) return <li className={lop}>{noiDung}</li>;
    return (
        <li>
            <button type="button" aria-expanded={mo} aria-controls={mo ? hang : undefined} aria-label={t('phatAm.xemAm', { tu: w.word })} onClick={onBam} className={`${lop} min-h-11 text-left ${mo ? 'border-ink' : 'hover:border-line-strong'}`}>
                {noiDung}
                <ChevronDown size={16} aria-hidden="true" className={`shrink-0 transition-transform duration-200 ${mo ? 'rotate-180' : ''}`} />
            </button>
        </li>
    );
}

function KetQuaTrinhDuyet({ kq, nghe }: { kq: KetQuaDuPhong; nghe: string }) {
    return (
        <div role="status">
            <p className="text-label font-semibold text-ink-2">{t('phatAm.ngheDuoc')}</p>
            <p lang="de">{nghe}</p>
            <ul lang="de" aria-label={t('phatAm.cauMau')} className="mt-2.5 flex flex-wrap gap-1.5">
                {kq.words.map((w, i) => (
                    <li key={`${i}-${w.word}`} className={`${NHAN_TU} ${w.heard ? 'border-line bg-sheet' : 'border-transparent bg-danger-tint'}`}>
                        <span className={w.heard ? '' : 'font-bold'}>{w.word}</span>
                        {!w.heard && <span lang={ngonNgu()} className="text-label text-danger-ink">({t('phatAm.chuaNgheRa')})</span>}
                    </li>
                ))}
            </ul>
            <p className="mt-2 text-label text-ink-2">{t('phatAm.duPhong')}</p>
        </div>
    );
}
