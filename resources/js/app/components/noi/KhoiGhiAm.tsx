// Khối ghi âm (đề thi thử đợt 26, mục 4b): khối mực như "Ghi và nghe lại" của Đọc theo. Đồng hồ lớn, dải sóng 44 cột theo mức âm
// của micro, và ô "App nghe được" hiện chữ nhận được từng đoạn trong lúc nói, để người nói biết app có đang ghi nhận đúng không.
// Dùng ở chế độ thi (ghi một lần, AI chấm sau) và, từng mảnh, ở màn Bài nói. Bản ghi chỉ ở trong bộ nhớ trình duyệt.
import { Check, Mic, Pause, Play, Square } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { batDauGhi, coMicro, LoiGhiAm, type LoiMicro, type PhienGhi } from '../../lib/ghiAm';
import { giamChuyenDong } from '../../lib/chang';
import { taoNgheTam, type NgheTam } from '../../lib/ngheTam';
import { t } from '../../i18n';
import { DaiSong } from './GhiNgheLai';
import { CHU_MICRO, dongHo, gomSong, SO_COT } from './useGhiNghe';

/** Khối mực chứa đồng hồ, dải sóng, nút và ô chữ. scroll-mb: cuộn vào màn thì nằm trên thanh dưới. */
export const KHUNG_GHI = 'grid max-w-[34rem] scroll-mt-28 scroll-mb-24 gap-3 rounded-[20px] bg-box px-3.5 pt-3.5 pb-4 text-on-box';
const NUT_SANG = 'inline-flex min-h-13 w-full items-center justify-center gap-2.5 rounded-md bg-on-box px-5 text-[1.0625rem] font-bold text-box transition-colors duration-200 hover:bg-on-box/85 focus-visible:outline-on-box';
const NUT_MO = 'inline-flex min-h-13 w-full items-center justify-center gap-2.5 rounded-md bg-nhan px-5 text-[1.0625rem] font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong focus-visible:outline-on-box disabled:opacity-60';
const NUT_VIEN_TOI = 'inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-md border border-on-box/40 px-4 font-semibold transition-colors duration-200 hover:bg-on-box/12 focus-visible:outline-on-box';

export type NhanMuc = (muc: number) => void;

/** Đồng hồ của lượt ghi: số giây đã ghi trên số giây tối đa; đang ghi thì có nhãn nhấp nháy. */
export function DauGhi({ giay, toiDa, dangGhi = false }: { giay: number; toiDa: number; dangGhi?: boolean }) {
    return (
        <div aria-hidden="true" className="flex items-baseline justify-between gap-3">
            <p className="font-display leading-none font-extrabold tabular-nums">
                <span className="text-[2rem] tracking-[-0.02em]">{dongHo(giay)}</span>
                <span className="text-on-box-2"> / {dongHo(toiDa)}</span>
            </p>
            {dangGhi && (
                <p className="flex items-center gap-2 text-label font-bold">
                    <span className="lb-thi-nhay size-2.5 rounded-[2px] bg-nhan" />
                    {t('ghiNghe.dangGhi')}
                </p>
            )}
        </div>
    );
}

/** Dải sóng của lượt đang ghi: 44 mức gần nhất. Tự giữ dãy mức âm, để mười lần mỗi giây chỉ vẽ lại dải này, không vẽ lại cả màn. */
export function SongDangGhi({ nguonRef, onMuc }: { nguonRef: RefObject<NhanMuc | null>; onMuc?: NhanMuc }) {
    const [muc, setMuc] = useState<number[]>([]);
    const bao = useRef(onMuc);
    useEffect(() => {
        bao.current = onMuc;
    });
    useLayoutEffect(() => {
        nguonRef.current = (m) => {
            bao.current?.(m);
            setMuc((cu) => [...cu.slice(1 - SO_COT), m]);
        };
        return () => {
            nguonRef.current = null;
        };
    }, [nguonRef]);
    return (
        <div className="flex h-12">
            <DaiSong muc={[...Array<number>(Math.max(0, SO_COT - muc.length)).fill(0), ...muc]} />
        </div>
    );
}

/** Dải sóng đứng yên: chưa ghi (phẳng) hay của cả lượt đã ghi. */
export function SongTinh({ muc }: { muc: number[] }) {
    return (
        <div aria-hidden="true" data-song-tinh className="flex h-11 min-w-0 flex-1 items-center gap-[3px]">
            {(muc.length === SO_COT ? muc : gomSong(muc)).map((m, k) => (
                <i key={k} className="min-w-px flex-1 rounded-[2px] bg-on-box/25" style={{ height: `${Math.max(7, Math.round(m * 100))}%` }} />
            ))}
        </div>
    );
}

/**
 * Ô "App nghe được". Đang ghi: cao cố định ba dòng, chữ mới hiện ở cuối, chữ cũ cuộn lên và mờ ở mép trên, để nút Dừng không đổi
 * chỗ khi chữ dài ra. Ghi xong: hiện đủ chữ. loi: máy chủ không nhận chữ được nữa (app vẫn ghi âm).
 */
export function ONgheDuoc({ chu, o, loi = false, lang = 'de' }: { chu: string; o: 'ghi' | 'xong'; loi?: boolean; lang?: string }) {
    const dong = useRef<HTMLParagraphElement>(null);
    const [tran, setTran] = useState(false);
    useLayoutEffect(() => {
        const e = dong.current;
        if (!e || o !== 'ghi') return;
        e.scrollTop = e.scrollHeight;
        setTran(e.scrollHeight > e.clientHeight + 1);
    }, [chu, o]);
    const trong = chu.trim() === '';
    return (
        <div data-nghe-duoc className="rounded-md bg-box-2 px-3.5 pt-2.5 pb-3">
            <h3 className="text-[0.8125rem] leading-[1.4] font-bold text-on-box-2">{t('thi.noi.ngheDuoc')}</h3>
            {o === 'ghi' ? (
                <p
                    ref={dong}
                    aria-live="polite"
                    lang={trong ? undefined : lang}
                    className={`mt-1 h-[4.78rem] overflow-hidden leading-normal ${trong ? 'text-[0.9375rem] text-on-box-2' : 'text-[1.0625rem]'} ${tran ? '[mask-image:linear-gradient(to_bottom,transparent,#000_1.5rem)]' : ''}`}
                >
                    {trong ? (loi ? t('thi.noi.chuTamLoi') : t('thi.noi.dangNghe')) : chu}
                    {!trong && <i aria-hidden="true" className="lb-thi-nhay ml-1 inline-block h-[1.05em] w-0.5 rounded-[1px] bg-nhan align-[-0.16em]" />}
                    {!trong && loi && <span className="block text-[0.9375rem] text-on-box-2">{t('thi.noi.chuTamLoi')}</span>}
                </p>
            ) : (
                <p lang={trong ? undefined : lang} className={`mt-1 leading-normal ${trong ? 'text-[0.9375rem] text-on-box-2' : 'text-[1.0625rem]'}`}>
                    {trong ? t('thi.noi.khongNghe') : chu}
                </p>
            )}
        </div>
    );
}

/** Nút nghe lại bản vừa ghi (chỉ có khi bản ghi còn trong bộ nhớ). */
function NgheLai({ url }: { url: string }) {
    const audio = useRef<HTMLAudioElement>(null);
    const [dang, setDang] = useState(false);
    return (
        <>
            <audio ref={audio} src={url} preload="auto" onPlay={() => setDang(true)} onPause={() => setDang(false)} onEnded={() => setDang(false)} className="hidden" />
            <button
                type="button"
                aria-label={t(dang ? 'thi.noi.dungNghe' : 'thi.noi.ngheLai')}
                onClick={() => {
                    const a = audio.current;
                    if (!a) return;
                    if (dang) a.pause();
                    else void a.play().catch(() => setDang(false));
                }}
                className="grid size-12 shrink-0 place-items-center rounded-md bg-on-box text-box transition-colors duration-200 hover:bg-on-box/85 focus-visible:outline-on-box"
            >
                {dang ? <Pause size={20} fill="currentColor" aria-hidden="true" /> : <Play size={20} fill="currentColor" aria-hidden="true" />}
            </button>
        </>
    );
}

/** Một lượt đã ghi: số giây, chữ app nghe được, dải sóng của cả lượt; im: app không nghe được chữ nào (được ghi lại). */
export type LuotGhi = { giay: number; chu: string; song: number[]; im: boolean };

/**
 * Kết quả vừa ghi xong: du là chữ có đủ mọi đoạn (không lỗi, không bỏ đoạn nào), cần cho bài nói dài dùng chữ làm lời chép.
 * im: app chắc chắn không thu được tiếng nói nào (được ghi lại): micro không lên mức âm nào, hoặc mọi đoạn có tiếng gửi lên đều
 * không ra chữ. Máy chủ từ chối nhận chữ, hay máy không cắt đoạn được, thì không coi là im: lượt chấm tự nhận chữ cả bài.
 */
export type VuaGhi = { blob: Blob; giay: number; chu: string; du: boolean; im: boolean; song: number[] };

/** Mức âm (0 đến 1, như onMuc của lib/ghiAm) từ đó coi là micro có thu được tiếng; thấp hơn nữa thì máy chủ cũng coi là im lặng. */
export const MUC_CO_TIENG = 0.03;
/** Số lần đo tối thiểu (mười lần mỗi giây) để dám nói "micro không thu được tiếng nào". */
const SO_DO_TOI_THIEU = 5;

type TrangThai = { o: 'san' } | { o: 'xin' } | { o: 'ghi'; giay: number } | { o: 'xuLy'; giay: number } | { o: 'loi'; loai: LoiMicro };

/** Chờ chữ của các đoạn cuối tối đa ngần này (ms) sau khi dừng ghi. */
const CHO_CHU_MS = 8000;

/**
 * Khối ghi âm trọn vẹn của chế độ thi: sẵn sàng → đang ghi → đã ghi. Mỗi Teil ghi một lần; chỉ được ghi lại khi app không nghe được
 * chữ nào, lượt ghi dưới 3 giây, hoặc micro lỗi. deNoi: mã đề nói để lấy chữ từ máy chủ; null thì chỉ có dải sóng (tài khoản không
 * dùng được AI). Mỗi lúc khối chỉ có một nút: Ghi âm (màu mơ), rồi Dừng (sáng); ghi xong thì việc chính là nút Tiếp của màn.
 */
export function KhoiGhiAm({
    toiDaGiay,
    toiThieuGiay = null,
    deNoi,
    giuHet = false,
    da,
    url,
    ghiChu,
    onXong,
    onDangGhi,
    onKhongMicro,
    buocDung = false,
    children,
}: {
    toiDaGiay: number;
    toiThieuGiay?: number | null;
    deNoi: number | null;
    giuHet?: boolean;
    da: LuotGhi | null;
    url: string | null;
    /** Dòng dưới cùng: lúc sẵn sàng, và sau khi ghi xong. */
    ghiChu: { san: string; xong: string };
    onXong: (kq: VuaGhi) => void;
    onDangGhi?: (dang: boolean) => void;
    /** Micro bị từ chối hay không có: người học vẫn nói và tự chấm được. */
    onKhongMicro?: () => void;
    /** Hết giờ của phần thi: đang ghi thì khép bản ghi lại ngay (vẫn giữ lượt ghi). */
    buocDung?: boolean;
    children?: ReactNode;
}) {
    const [tt, setTt] = useState<TrangThai>({ o: 'san' });
    const [chu, setChu] = useState('');
    const [loiChu, setLoiChu] = useState(false);
    const khung = useRef<HTMLDivElement>(null);
    const nutDung = useRef<HTMLButtonElement>(null);
    const phien = useRef<PhienGhi | null>(null);
    const nghe = useRef<NgheTam | null>(null);
    const baoMuc = useRef<NhanMuc | null>(null);
    const muc = useRef<number[]>([]);
    const giay = useRef(0);
    const luot = useRef(0);
    const dangDung = useRef(false);
    const baoDang = useRef(onDangGhi);
    const baoXong = useRef(onXong);
    useEffect(() => {
        baoDang.current = onDangGhi;
        baoXong.current = onXong;
    });

    useEffect(
        () => () => {
            luot.current++;
            phien.current?.huy();
            phien.current = null;
            nghe.current?.huy();
            nghe.current = null;
        },
        [],
    );

    const dangGhi = tt.o === 'ghi' || tt.o === 'xin' || tt.o === 'xuLy';
    useEffect(() => {
        baoDang.current?.(dangGhi);
    }, [dangGhi]);

    useEffect(() => {
        if (tt.o !== 'ghi' || tt.giay !== 0) return;
        nutDung.current?.focus({ preventScroll: true });
        khung.current?.scrollIntoView?.({ block: 'nearest', behavior: giamChuyenDong() ? 'auto' : 'smooth' });
    }, [tt]);

    const dung = async (ma: number) => {
        const p = phien.current;
        if (!p || ma !== luot.current || dangDung.current) return;
        dangDung.current = true;
        phien.current = null;
        const g = Math.max(1, giay.current);
        setTt({ o: 'xuLy', giay: g });
        try {
            const blob = await p.dung();
            const n = nghe.current;
            nghe.current = null;
            // Đoạn cuối vừa được cắt lúc dừng ghi: chờ chữ của nó, nhưng không chờ mãi
            const chuaCo = { chu: '', du: false, soDoan: 0 };
            const kq = n ? await Promise.race([n.ket(), new Promise<typeof chuaCo>((tra) => setTimeout(() => tra(chuaCo), CHO_CHU_MS))]) : chuaCo;
            n?.huy();
            if (ma !== luot.current) return;
            // Im lặng: máy đo có chạy (đủ nửa giây số đo) mà không lần nào lên mức có tiếng, hoặc mọi đoạn có tiếng đều không ra
            // chữ. Máy đo không chạy được (trình duyệt giữ AudioContext ở trạng thái tạm dừng) thì không kết luận gì: bản ghi vẫn
            // được tính, máy chủ (hay người học lúc tự chấm) là nơi xét tiếp.
            const doDuoc = muc.current.length >= SO_DO_TOI_THIEU;
            const coTieng = muc.current.some((m) => m >= MUC_CO_TIENG);
            const im = kq.chu.trim() === '' && ((doDuoc && !coTieng) || (kq.du && kq.soDoan > 0));
            baoXong.current({ blob, giay: g, chu: kq.chu, du: kq.du, im, song: gomSong(muc.current).map((x) => Math.round(x * 100) / 100) });
            setTt({ o: 'san' });
        } catch (e) {
            if (ma === luot.current) setTt({ o: 'loi', loai: e instanceof LoiGhiAm ? e.loai : 'loi' });
        } finally {
            dangDung.current = false;
        }
    };

    const ghi = async () => {
        const ma = ++luot.current;
        giay.current = 0;
        muc.current = [];
        setChu('');
        setLoiChu(false);
        setTt({ o: 'xin' });
        const n = deNoi !== null ? taoNgheTam(deNoi, { onChu: (c) => ma === luot.current && setChu(c), onLoi: () => ma === luot.current && setLoiChu(true), giuHet }) : null;
        nghe.current = n;
        try {
            const p = await batDauGhi({
                toiDaGiay,
                onGiay: (g) => {
                    giay.current = g;
                    if (ma === luot.current) setTt((cu) => (cu.o === 'ghi' ? { o: 'ghi', giay: g } : cu));
                },
                onTuDung: () => void dung(ma),
                onMuc: (m) => {
                    muc.current.push(m);
                    baoMuc.current?.(m);
                },
                onDoan: n ? (wav, k) => n.nhan(wav, k) : undefined,
            });
            if (ma !== luot.current) return p.huy();
            phien.current = p;
            setTt({ o: 'ghi', giay: 0 });
        } catch (e) {
            n?.huy();
            nghe.current = null;
            if (ma === luot.current) setTt({ o: 'loi', loai: e instanceof LoiGhiAm ? e.loai : 'loi' });
        }
    };

    const dungRef = useRef(dung);
    useEffect(() => {
        dungRef.current = dung;
    });
    useEffect(() => {
        if (buocDung) void dungRef.current(luot.current);
    }, [buocDung]);

    const nutGhi = (nhan: string) => (
        <button type="button" onClick={() => void ghi()} disabled={tt.o === 'xin'} className={NUT_MO}>
            <Mic size={20} aria-hidden="true" />
            {nhan}
        </button>
    );

    if (tt.o === 'ghi' || tt.o === 'xuLy') {
        return (
            <div ref={khung} data-khoi-ghi data-o="ghi" className={KHUNG_GHI}>
                <p role="status" className="sr-only">
                    {tt.o === 'xuLy' ? t('thi.noi.dangXuLy') : t('phatAm.dangGhi', { n: tt.giay, toiDa: toiDaGiay })}
                </p>
                <DauGhi giay={tt.giay} toiDa={toiDaGiay} dangGhi={tt.o === 'ghi'} />
                <SongDangGhi nguonRef={baoMuc} />
                <button ref={nutDung} type="button" onClick={() => void dung(luot.current)} disabled={tt.o === 'xuLy'} className={`${NUT_SANG} disabled:opacity-60`}>
                    <Square size={18} fill="currentColor" aria-hidden="true" />
                    {tt.o === 'xuLy' ? t('thi.noi.dangXuLy') : t('thi.noi.dung')}
                </button>
                {toiThieuGiay !== null && tt.giay < toiThieuGiay && <p className="text-label text-on-box-2">{t('thi.noi.itNhat', { x: dongHo(toiThieuGiay) })}</p>}
                {deNoi !== null && <ONgheDuoc chu={chu} o="ghi" loi={loiChu} />}
            </div>
        );
    }

    if (tt.o === 'loi') {
        return (
            <div ref={khung} data-khoi-ghi data-o="loi" className={KHUNG_GHI}>
                <p role="alert" className="font-semibold">
                    {t(CHU_MICRO[tt.loai])}
                </p>
                {nutGhi(t('thi.noi.thuLai'))}
                {onKhongMicro && (
                    <button type="button" onClick={onKhongMicro} className={NUT_VIEN_TOI}>
                        {t('thi.noi.daNoiXong')}
                    </button>
                )}
            </div>
        );
    }

    if (da) {
        const duocGhiLai = da.im || da.giay < 3;
        return (
            <div ref={khung} data-khoi-ghi data-o="xong" className={KHUNG_GHI}>
                <p className="flex items-center gap-2 font-display text-[1.2rem] leading-tight font-extrabold tabular-nums">
                    <Check size={20} strokeWidth={3} aria-hidden="true" className="text-nhan" />
                    {t('thi.noi.daGhi', { x: dongHo(da.giay) })}
                </p>
                <div className="flex items-center gap-3">
                    {url && <NgheLai url={url} />}
                    <SongTinh muc={da.song} />
                </div>
                {deNoi !== null ? <ONgheDuoc chu={da.chu} o="xong" /> : da.im && <p className="font-semibold">{t('thi.noi.khongTieng')}</p>}
                {duocGhiLai ? nutGhi(t('thi.noi.ghiLai')) : <p className="text-label text-on-box-2">{ghiChu.xong}</p>}
                {children}
            </div>
        );
    }

    return (
        <div ref={khung} data-khoi-ghi data-o="san" className={KHUNG_GHI}>
            <DauGhi giay={0} toiDa={toiDaGiay} />
            <SongTinh muc={[]} />
            {coMicro() ? (
                nutGhi(t('thi.noi.ghiAm'))
            ) : (
                <>
                    <p className="font-semibold">{t('phatAm.khongCoMicro')}</p>
                    {onKhongMicro && (
                        <button type="button" onClick={onKhongMicro} className={NUT_VIEN_TOI}>
                            {t('thi.noi.daNoiXong')}
                        </button>
                    )}
                </>
            )}
            <p className="text-label text-on-box-2">{ghiChu.san}</p>
            {children}
        </div>
    );
}
