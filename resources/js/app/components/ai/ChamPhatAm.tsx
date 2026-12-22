// Nút đọc và chấm phát âm ở thẻ từ, câu ví dụ, kết quả tra từ. Azure chấm ở máy chủ (gửi WAV 16 kHz), hoặc bản dự phòng:
// trình duyệt tự nhận giọng, máy chủ so chữ. Kết quả hiện ngay dưới nút. Micro luôn được tắt sau mỗi lượt và khi rời trang.
import { Mic, Square } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MoiNangCap } from '../Goi';
import { t, type Khoa } from '../../i18n';
import { LoiApi } from '../../lib/api';
import { batDauGhi, coMicro, LoiGhiAm, sangWav16k, type LoiMicro, type PhienGhi } from '../../lib/ghiAm';
import { coNhanGiong, nhanGiong } from '../../lib/nhanGiong';
import { chamDuPhong, chamPhatAm, type KetQuaDat, type KetQuaDuPhong, type KetQuaPhatAm, type MucDoc, type TuCham } from '../../lib/phatAm';
import { sangBase64 } from '../../lib/wav';
import { useTaiKhoan } from '../../state/taiKhoan';
import { AudioButton } from '../AudioButton';
import { GhiNgheLai, NutNgheLai } from '../noi/GhiNgheLai';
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
    /** Đợt 18e: máy không chấm được (đang tắt, trình duyệt không nhận giọng) thì vẫn có nút ghi âm rồi nghe lại. */
    tuGhi?: boolean;
};

type TrangThai =
    | { o: 'san' }
    | { o: 'ghi'; giay: number }
    | { o: 'cham' }
    | { o: 'azure'; kq: KetQuaPhatAm; conLai: number; blob: Blob }
    | { o: 'duPhong'; kq: KetQuaDuPhong; nghe: string }
    | { o: 'loi'; chu: string; them?: string; api?: LoiApi };

const CHU_MICRO: Record<LoiMicro, Khoa> = { 'tu-choi': 'phatAm.tuChoiMicro', 'khong-co': 'phatAm.khongCoMicro', loi: 'phatAm.loiGhi' };

export function NutPhatAm({ cardId, exampleId, sentenceId, onKetQua, chu, url = null, nhan, tuGhi = false }: Props) {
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

    if (!muc || !pron || pron.mode === 'off') return tuGhi && coMicro() ? <TuGhi chu={chu} url={url} toiDa={toiDa} /> : null;

    const trinhDuyet = pron.mode === 'browser';
    if (trinhDuyet && !coNhanGiong()) {
        return (
            <div className="mt-2">
                <p className="text-label text-ink-2">{t('phatAm.khongNhanGiong')}</p>
                <div className="mt-2">
                    <AudioButton text={chu} url={url} />
                </div>
                {coMicro() && <TuGhi chu={chu} url={url} toiDa={toiDa} />}
            </div>
        );
    }

    const batDau = () => void (trinhDuyet ? ngheTrinhDuyet() : ghiAzure());
    const dung = () => {
        if (trinhDuyet) nghe.current?.dung();
        else void guiAzure();
    };
    const tenNut = nhan ?? t('phatAm.nut');

    return (
        <div className="mt-2">
            {tt.o === 'ghi' ? (
                <div className="flex flex-wrap items-center gap-3">
                    <button type="button" onClick={dung} className={NUT_PHU_AI}>
                        <Square size={18} aria-hidden="true" fill="currentColor" />
                        {t('phatAm.dung')}
                    </button>
                    <span role="status" className="text-label text-ink-2 tabular-nums">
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
                        <AudioButton text={chu} url={url} />
                        <button type="button" onClick={() => (setTt({ o: 'san' }), batDau())} className={NUT_PHU_AI}>
                            <Mic size={18} aria-hidden="true" />
                            {t('phatAm.docLai')}
                        </button>
                        {tt.o === 'azure' && <NutNgheLai blob={tt.blob} />}
                    </div>
                    {tt.o === 'azure' && tt.conLai >= 0 && <p className="mt-2 text-label text-ink-2">{t('phatAm.conLuot', { n: tt.conLai })}</p>}
                </>
            )}
        </div>
    );
}

/** Nút mở khối ghi âm và nghe lại (thẻ từ: đóng sẵn cho gọn). */
function TuGhi({ chu, url, toiDa }: { chu: string; url: string | null; toiDa: number }) {
    const [mo, setMo] = useState(false);
    return (
        <div className="mt-2">
            {mo ? (
                <GhiNgheLai toiDaGiay={toiDa} mau={{ chu, url }} />
            ) : (
                <button type="button" onClick={() => setMo(true)} className={NUT_PHU_AI}>
                    <Mic size={18} aria-hidden="true" />
                    {t('ghiNghe.khoi')}
                </button>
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
    const dong = [
        ['phatAm.chinhXac', kq.accuracy],
        ['phatAm.troiChay', kq.fluency],
        ['phatAm.dayDu', kq.completeness],
    ] as const;
    return (
        <div role="status" className="mt-1">
            <p>
                <span className="text-label font-semibold text-ink-2">{t('phatAm.diem')}</span>{' '}
                <span className="text-title font-bold tabular-nums">{kq.overall ?? '–'}</span>
            </p>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 text-label">
                {dong.map(([k, v]) => (
                    <div key={k} className="contents">
                        <dt className="text-ink-2">{t(k)}</dt>
                        <dd className="tabular-nums">{v ?? '–'}</dd>
                    </div>
                ))}
            </dl>
            <p className="mt-3 text-label font-semibold text-ink-2">{t('phatAm.cauMau')}</p>
            <ul lang="de" className="mt-1 flex flex-wrap gap-x-3 gap-y-2">
                {kq.words.map((w, i) => (
                    <TuAzure key={`${i}-${w.word}`} w={w} />
                ))}
            </ul>
        </div>
    );
}

function TuAzure({ w }: { w: TuCham }) {
    const [mo, setMo] = useState(false);
    const loi = w.error !== 'none' ? t(`phatAm.loi_${w.error}` as Khoa) : null;
    const noiDung = (
        <>
            <span className={loi ? 'font-semibold underline decoration-dotted underline-offset-4' : ''}>{w.word}</span>
            {loi && <span className="ml-1 text-label text-danger"> ({loi})</span>}
        </>
    );
    if (!w.phonemes?.length) return <li>{noiDung}</li>;
    return (
        <li>
            <button type="button" aria-expanded={mo} aria-label={t('phatAm.xemAm', { tu: w.word })} onClick={() => setMo(!mo)} className="rounded-sm text-left hover:bg-sunken">
                {noiDung}
            </button>
            {mo && (
                <span className="ml-1 text-label text-ink-2 tabular-nums">
                    {w.phonemes.map((p, i) => (
                        <span key={i} className="mr-2">
                            {p.p} {p.score}
                        </span>
                    ))}
                </span>
            )}
        </li>
    );
}

function KetQuaTrinhDuyet({ kq, nghe }: { kq: KetQuaDuPhong; nghe: string }) {
    return (
        <div role="status" className="mt-1">
            <p className="text-label font-semibold text-ink-2">{t('phatAm.ngheDuoc')}</p>
            <p lang="de">{nghe}</p>
            <p className="mt-3 text-label font-semibold text-ink-2">{t('phatAm.cauMau')}</p>
            <ul lang="de" className="mt-1 flex flex-wrap gap-x-3 gap-y-2">
                {kq.words.map((w, i) => (
                    <li key={`${i}-${w.word}`}>
                        <span className={w.heard ? '' : 'font-semibold underline decoration-dotted underline-offset-4'}>{w.word}</span>
                        {!w.heard && <span className="ml-1 text-label text-danger"> ({t('phatAm.chuaNgheRa')})</span>}
                    </li>
                ))}
            </ul>
            <p className="mt-2 text-label text-ink-2">{t('phatAm.duPhong')}</p>
        </div>
    );
}
