import { CirclePause } from 'lucide-react';
import { coOffline } from '../lib/goi';
import { NutGiaiThichTu } from '../components/ai/NutGiaiThichTu';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { DongDang, tenSacThai, TuDuc } from '../components/Article';
import { AudioButton } from '../components/AudioButton';
import { GiaiThich } from '../components/GiaiThich';
import { Kbd } from '../components/Kbd';
import { LevelIcon } from '../components/LevelIcon';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { PenTick } from '../components/Vo';
import { api, LoiApi } from '../lib/api';
import { duongVe, idBo } from '../lib/boThe';
import { guiDi } from '../lib/hangCho';
import { laCheDo, type CheDo, type PhienHoc, type TheHoc } from '../lib/hoc';
import { nghe } from '../lib/amThanh';
import { suaHoacCho } from '../lib/ghiSau';
import { ghiCheDo } from '../lib/cheDoGanNhat';
import { giuPhien, phamVi, phienKhiMatMang, tamNgungTrenMay, tuTai } from '../lib/offline';
import { quenDaTai } from '../lib/useApi';
import { GRADES, formatInterval, levelName, stageName, xemTruoc, type Grade } from '../lib/srs';
import { tuTaiChuDe, useStore } from '../state/store';
import { useTaiKhoan } from '../state/taiKhoan';
import { useTitle } from '../lib/useTitle';
import { t } from '../i18n';
import { tGhep } from '../i18n/ghep';
import { Empty, Header, Summary, ketQua, useGhiLuot, useMuiGio, type Done } from './hoc/chung';
import { PhienLuyen } from './hoc/PhienLuyen';

export { sessionLine } from './hoc/chung';

/** Thẻ Quên quay lại trong phiên tối đa chừng này lần (để luyện, không tính vào tiến độ). */
const MAX_REQUEUE = 2;

const GRADE_STYLE: Record<Grade, string> = {
    quen: 'border-danger text-danger bg-sheet hover:bg-danger-tint',
    kho: 'border-warning-ink text-warning-ink bg-sheet hover:bg-sunken',
    tot: 'border-tim bg-tim text-on-tim hover:bg-tim-strong hover:border-tim-strong',
    de: 'border-tim text-tim bg-sheet hover:bg-tim-tint',
};

const isTyping = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
/** Space/Enter trên nút hay liên kết đang có tiêu điểm thì để trình duyệt bấm chính nút đó. */
const onControl = (el: EventTarget | null) => el instanceof HTMLElement && !!el.closest('button, a');

type Tai = { trangThai: 'dang-tai' } | { trangThai: 'loi'; loi: LoiApi } | { trangThai: 'mat-mang' } | { trangThai: 'xong'; phien: PhienHoc };

/**
 * Phiên học: máy chủ lập phiên (thẻ đến hạn và từ mới, xen kẽ), app chạy phiên theo chế độ đã chọn (?che-do=, mặc định Flashcard),
 * mỗi lượt chấm vào hàng chờ trên máy rồi gửi theo lô. Mất mạng giữa phiên vẫn chấm tiếp được; lượt chờ gửi khi có mạng.
 * Không gọi được máy chủ lúc mở phiên: học tiếp phiên dở cùng phạm vi, hoặc lập phiên trên máy từ chủ đề đã tải (offline.ts).
 */
export function Hoc() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    useTitle(t('hoc.tieuDe'));
    const chuDe = params.get('chu-de');
    const chiOn = params.get('on') === '1';
    const cheDoChon = params.get('che-do');
    const cheDo: CheDo = laCheDo(cheDoChon) ? cheDoChon : 'flashcard';
    // Giao diện L, đợt 4: ?the=12,34 học riêng vài thẻ (từ của ảnh mỗi ngày); sai dạng thì như không có
    const theChuoi = params.get('the');
    const cacThe = theChuoi && /^\d+(,\d+){0,2}$/.test(theChuoi) ? theChuoi : null;
    const [tai, setTai] = useState<Tai>({ trangThai: 'dang-tai' });
    const [lan, setLan] = useState(0);
    const daGoi = useRef(-1);
    const { toi } = useTaiKhoan();
    // Múi giờ của người học (để biết phiên dở có phải của hôm nay), đọc lúc mất mạng
    const muiGio = useRef<string | null>(null);
    const khach = useRef(false);
    // G4 tuần 2: gói không có học offline thì không tự tải chủ đề về máy. Phiên lập xong trước khi biết tài khoản
    // (GET toi chưa về) thì giữ thẻ lại, có tài khoản rồi mới quyết định tải hay không.
    const daBietToi = useRef(false);
    const choOffline = useRef(false);
    const choTuTai = useRef<PhienHoc['cards'] | null>(null);
    const tuTaiNeuDuoc = useCallback((cards: PhienHoc['cards']) => {
        void tuTai(cards, { bat: tuTaiChuDe() && choOffline.current, khach: khach.current });
    }, []);
    useEffect(() => {
        muiGio.current = toi?.timezone ?? null;
        khach.current = toi?.guest === true;
        choOffline.current = coOffline(toi);
        daBietToi.current = !!toi;
        if (toi && choTuTai.current) {
            tuTaiNeuDuoc(choTuTai.current);
            choTuTai.current = null;
        }
    }, [toi, tuTaiNeuDuoc]);

    // Mở trang là lập một phiên (StrictMode chạy effect hai lần: chỉ gọi một lần cho mỗi lần thử).
    // Mỗi lần mở /hoc (kể cả "Học tiếp") trang được dựng lại (App.tsx: HocRoute), nên đây luôn là phiên mới.
    useEffect(() => {
        if (daGoi.current === lan) return;
        daGoi.current = lan;
        const than = cacThe ? { cards: cacThe.split(',').map(Number), mode: cheDo } : { topic: chuDe, review_only: chiOn, mode: cheDo };
        api.gui<{ data: PhienHoc }>('/hoc/phien', than).then(
            ({ data }) => {
                if (!cacThe) {
                    void giuPhien(data, phamVi(chuDe, chiOn, cheDo));
                    ghiCheDo(cheDo);
                }
                // Tải lặng lẽ chủ đề của phiên này để học được khi mất mạng (không chờ, lỗi thì im lặng)
                if (daBietToi.current) tuTaiNeuDuoc(data.cards);
                else choTuTai.current = data.cards;
                setTai({ trangThai: 'xong', phien: data });
            },
            async (e: unknown) => {
                const loi = e instanceof LoiApi ? e : new LoiApi(0, 'mat_mang');
                if (loi.trangThai !== 0) return setTai({ trangThai: 'loi', loi });
                if (cacThe) return setTai({ trangThai: 'mat-mang' });
                const kq = await phienKhiMatMang(chuDe, { cheDo, chiOn, now: Math.floor(Date.now() / 1000) }, muiGio.current);
                if (kq) ghiCheDo(cheDo);
                setTai(kq ? { trangThai: 'xong', phien: kq.phien } : { trangThai: 'mat-mang' });
            },
        );
    }, [chuDe, chiOn, cheDo, cacThe, lan, tuTaiNeuDuoc]);

    const exit = useCallback(() => {
        void guiDi();
        navigate(duongVe(chuDe));
    }, [navigate, chuDe]);

    const thuLai = () => {
        setTai({ trangThai: 'dang-tai' });
        setLan((n) => n + 1);
    };

    if (tai.trangThai !== 'xong') {
        return (
            <div className="flex min-h-dvh flex-col bg-paper text-ink">
                <Header onExit={exit} pos={0} total={0} />
                <main className="mx-auto w-full max-w-[640px] flex-1 px-5">
                    <h1 className="sr-only">{t('hoc.tieuDe')}</h1>
                    {tai.trangThai === 'dang-tai' ? (
                        <DangTai />
                    ) : tai.trangThai === 'mat-mang' ? (
                        <LoiTai loi={new LoiApi(0, 'mat_mang')} taiLai={thuLai}>
                            <p className="mt-1 text-ink-2">
                                {t(idBo(chuDe) !== null ? 'hoc.matMangBo' : chuDe ? 'hoc.matMangChuDe' : 'hoc.matMangChung', { nut: t('taiVe.nut') })}
                            </p>
                            {chuDe && (
                                <Link to={duongVe(chuDe)} className="mt-2 inline-flex min-h-11 items-center font-semibold text-tim underline-offset-2 hover:underline">
                                    {t(idBo(chuDe) !== null ? 'boThe.veBo' : 'chuDe.veChuDe')}
                                </Link>
                            )}
                        </LoiTai>
                    ) : (
                        <LoiTai loi={tai.loi} taiLai={thuLai} />
                    )}
                </main>
            </div>
        );
    }

    return tai.phien.mode === 'flashcard' ? (
        <Phien phien={tai.phien} chuDe={chuDe} chiOn={chiOn} onExit={exit} />
    ) : (
        <PhienLuyen phien={tai.phien} chuDe={chuDe} chiOn={chiOn} onExit={exit} />
    );
}

function Phien({ phien, chuDe, chiOn, onExit }: { phien: PhienHoc; chuDe: string | null; chiOn: boolean; onExit: () => void }) {
    const { settings } = useStore();
    const muiGio = useMuiGio();
    const byId = useMemo(() => new Map(phien.cards.map((c) => [c.id, c])), [phien]);
    const [queue, setQueue] = useState<number[]>(() => phien.cards.map((c) => c.id));
    const [levels, setLevels] = useState<Record<number, number>>(() => Object.fromEntries(phien.cards.map((c) => [c.id, c.box])));
    const [pos, setPos] = useState(0);
    const [revealed, setRevealed] = useState(false);
    const [done, setDone] = useState<Done[]>([]);
    const [requeued, setRequeued] = useState<Record<number, number>>({});
    const [lookBack, setLookBack] = useState(0); // 0: thẻ đang học; n: xem lại thẻ đã chấm thứ n tính từ cuối
    // Lúc thẻ đang học hiện lên (đặt trong effect bên dưới; máy chủ dùng để nhận ra chấm quá nhanh)
    const shownAt = useRef(0);

    const finished = pos >= queue.length;
    const { ghi, daGuiHet } = useGhiLuot(phien.id, 'flashcard', finished);
    const reviewing = lookBack > 0 ? done[done.length - lookBack] : null;
    const card = reviewing ? byId.get(reviewing.id) : finished ? undefined : byId.get(queue[pos]);
    const level = card ? (reviewing ? reviewing.after : (levels[card.id] ?? 0)) : 0;
    // Thẻ ôn lại trong phiên (đã chấm lượt đầu): nút chấm ghi "lát nữa" / "xong" thay cho hạn ôn
    const onLai = !!card && !reviewing && done.some((d) => d.id === card.id);
    const last = done[done.length - 1];

    useEffect(() => {
        shownAt.current = Date.now();
    }, [pos]);

    const { toi } = useTaiKhoan();
    const [baoNgung, setBaoNgung] = useState<ReactNode>(null);
    const coTamNgung = !phien.offline && !!toi && !toi.guest;
    const tamNgung = useCallback(async () => {
        if (!card || reviewing) return;
        const the = card;
        let r: unknown;
        try {
            // Mất mạng thì cất vào hàng ghi sau ('cho'), vẫn bỏ thẻ khỏi phiên như khi có mạng
            r = await suaHoacCho(`/the/${the.id}/tam-ngung`, { suspended: true });
        } catch {
            setBaoNgung(t('theTu.luuLoi'));
            return;
        }
        void tamNgungTrenMay(the.id, true);
        if (r !== 'cho') quenDaTai();
        // Bỏ thẻ khỏi phần còn lại của hàng (không ghi lượt chấm); vị trí giữ nguyên nên thẻ kế hiện ra
        setQueue((q) => [...q.slice(0, pos), ...q.slice(pos).filter((id) => id !== the.id)]);
        setRevealed(false);
        setBaoNgung(tGhep('hoc.daTamNgung', { tu: <TuDuc the={the} /> }));
    }, [card, reviewing, pos]);

    const doGrade = useCallback(
        (g: Grade) => {
            if (!card || reviewing || !revealed) return;
            const before = levels[card.id] ?? 0;
            const d = ketQua(card, g, before, ghi(card, g, shownAt.current), muiGio);
            setLevels((l) => ({ ...l, [card.id]: d.after }));
            setDone((x) => [...x, d]);
            if (g === 'quen' && (requeued[card.id] ?? 0) < MAX_REQUEUE) {
                // Ôn lại sau ít phút: chèn thẻ vào sau vài thẻ nữa
                setQueue((q) => {
                    const at = Math.min(q.length, pos + 4);
                    return [...q.slice(0, at), card.id, ...q.slice(at)];
                });
                setRequeued((r) => ({ ...r, [card.id]: (r[card.id] ?? 0) + 1 }));
            }
            setPos((p) => p + 1);
            setRevealed(false);
            setBaoNgung(null);
        },
        [card, reviewing, revealed, levels, ghi, requeued, pos, muiGio],
    );

    // Gắn phím ngay khi thẻ hiện (layout effect chạy cùng lúc vẽ thẻ): bấm Space ngay lúc thẻ đầu vừa hiện không bị mất
    useLayoutEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (isTyping(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;
            const k = e.key.toLowerCase();
            if (k === 'escape') return onExit();
            if (k === 'arrowleft') return setLookBack((n) => Math.min(done.length, n + 1));
            if (k === 'arrowright') return setLookBack((n) => Math.max(0, n - 1));
            if (!card) return;
            if ((k === ' ' || k === 'enter') && onControl(e.target)) return;
            if (k === ' ' || k === 'spacebar') {
                e.preventDefault();
                if (reviewing) return setLookBack(0);
                return revealed ? doGrade('tot') : setRevealed(true);
            }
            const g = GRADES.find((x) => x.key === k);
            if (g && revealed) return doGrade(g.id);
            if (k === 'p') void nghe(card.front, { url: card.audio });
            if (k === 's') void nghe(card.front, { url: card.audio, cham: true });
            if (k === 'e' && card.example) void nghe(card.example.sentence);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [card, revealed, reviewing, doGrade, onExit, done.length]);

    const lastCard = last ? byId.get(last.id) : undefined;
    const lastRequeued = !!last && last.grade === 'quen' && queue.indexOf(last.id, pos) >= pos;
    let status: ReactNode = null;
    if (baoNgung && !reviewing) {
        status = baoNgung;
    } else if (reviewing) {
        status = <>{t('hoc.dangXemLai', { cham: GRADES.find((g) => g.id === reviewing.grade)?.label ?? '' })}</>;
    } else if (!finished && lastCard && last && last.after > last.before) {
        status = (
            <span className="inline-flex items-center gap-1">
                {tGhep('hoc.lenMuc', { tu: <TuDuc the={lastCard} />, muc: levelName(last.after) })}
                <span className="lb-grow inline-flex">
                    <LevelIcon level={last.after} size={20} className="text-tim" />
                </span>
            </span>
        );
    } else if (!finished && lastCard && lastRequeued) {
        status = <>{tGhep('hoc.quayLai', { tu: <TuDuc the={lastCard} /> })}</>;
    }

    return (
        <div className="flex min-h-dvh flex-col bg-paper text-ink">
            <Header onExit={onExit} pos={pos} total={queue.length} finished={finished} offline={phien.offline} />
            <p role="status" className="mx-auto min-h-6 w-full max-w-[640px] px-5 text-center text-label text-ink-2">
                {status}
            </p>

            {queue.length === 0 ? (
                <Empty onExit={onExit} />
            ) : finished && !reviewing ? (
                <Summary done={done} byId={byId} chuDe={chuDe} chiOn={chiOn} cheDo="flashcard" tenChuDe={phien.topic?.name} daGuiHet={daGuiHet} />
            ) : card ? (
                <Card
                    key={`${card.id}-${pos}-${lookBack}`}
                    card={card}
                    level={level}
                    muiGio={muiGio}
                    revealed={revealed || !!reviewing}
                    reviewing={reviewing}
                    onLai={onLai}
                    focusReveal={done.length > 0}
                    langs={settings.langs}
                    onReveal={() => setRevealed(true)}
                    onGrade={doGrade}
                    onBack={() => setLookBack(0)}
                    onSuspend={coTamNgung && !reviewing ? () => void tamNgung() : undefined}
                />
            ) : null}
        </div>
    );
}

function Card(props: {
    card: TheHoc;
    level: number;
    muiGio: string;
    revealed: boolean;
    reviewing: Done | null;
    /** Thẻ quay lại sau khi Quên: lượt này chỉ để luyện, không đổi mức. */
    onLai: boolean;
    /** Sau khi chấm, nút vừa bấm biến mất: đặt tiêu điểm vào nút Lật thẻ của thẻ mới (thẻ đầu phiên thì không). */
    focusReveal: boolean;
    langs: { vi: boolean; en: boolean; zh: boolean };
    onReveal: () => void;
    onGrade: (g: Grade) => void;
    onBack: () => void;
    /** Tạm ngưng thẻ đang học (G3 tuần 5); không có thì không hiện nút (xem lại, phiên trên máy, khách). */
    onSuspend?: () => void;
}) {
    const { card, level, revealed, reviewing, focusReveal, langs } = props;
    // Giờ để tính hạn ôn ghi trên nút: lấy một lần khi thẻ hiện (mỗi thẻ dựng lại Card theo key)
    const [bayGio] = useState(() => Math.floor(Date.now() / 1000));
    const example = card.example;
    const revealRef = useRef<HTMLButtonElement>(null);
    const answerRef = useRef<HTMLDivElement>(null);
    const wasRevealed = useRef(revealed);
    const nghia = (['vi', 'en', 'zh'] as const).filter((l) => langs[l] && card.meanings[l]);

    // Giữ tiêu điểm trong phiên: thẻ mới đặt vào nút Lật thẻ, lật xong đặt vào phần đáp án để trình đọc màn hình đọc tiếp.
    useEffect(() => {
        const lost = !document.activeElement || document.activeElement === document.body;
        if (!revealed && focusReveal && lost) revealRef.current?.focus();
    }, [revealed, focusReveal]);
    useEffect(() => {
        if (revealed && !wasRevealed.current && !reviewing) answerRef.current?.focus();
        wasRevealed.current = revealed;
    }, [revealed, reviewing]);
    return (
        <>
            <main className="mx-auto flex w-full max-w-[640px] flex-1 flex-col px-4 pt-6 pb-48">
                {/* Thẻ rút từ hộp: hai thẻ chờ phía sau, tai thẻ ghi mức thuộc */}
                <div className="relative">
                    <span aria-hidden="true" className="absolute inset-x-4 -top-2 h-4 rounded-t-md border border-b-0 border-line bg-sheet" />
                    <span aria-hidden="true" className="absolute inset-x-2 -top-1 h-4 rounded-t-md border border-b-0 border-line bg-sheet" />
                    <article className="relative flex min-h-[min(56vh,30rem)] flex-col rounded-md border border-line bg-sheet shadow-sheet">
                        <p
                            className="absolute -top-6 right-4 flex h-6 items-center gap-1 rounded-t-md px-2.5 text-label font-semibold"
                            style={{ background: `var(--color-level-${level})`, color: `var(--color-on-level-${level})` }}
                        >
                            <LevelIcon level={level} size={16} title="" className="text-tim" />
                            {level === 0 ? t('hoc.tuMoi') : `${stageName(level)} · ${levelName(level)}`}
                        </p>
                        <div className="relative flex-1 py-6 pr-5 pl-14 md:pl-16">
                            <span aria-hidden="true" className="absolute inset-y-0 left-10 w-[1.5px] bg-pen opacity-45 md:left-12" />
                            {reviewing && (reviewing.grade === 'tot' || reviewing.grade === 'de') && (
                                <span className="absolute top-7 left-2.5 md:left-3.5">
                                    <PenTick size={22} />
                                </span>
                            )}
                            {(card.topic || props.onLai || card.register) && (
                                <p className="mb-3 flex flex-wrap gap-x-3 text-label text-ink-2">
                                    {card.topic && <span>{card.topic.name}</span>}
                                    {card.register && <span>{tenSacThai(card)}</span>}
                                    {props.onLai && <span className="font-semibold text-danger">{t('hoc.onLai')}</span>}
                                </p>
                            )}
                            <h1 className="max-w-full text-study-word font-extrabold break-words">
                                <TuDuc the={card} />
                            </h1>
                            <p className="mt-1 text-ink-2">
                                <DongDang the={card} />
                            </p>
                            <div className="mt-4 flex gap-2">
                                <AudioButton text={card.front} url={card.audio} shortcut="P" iconOnly />
                                <AudioButton text={card.front} url={card.audio} slow shortcut="S" iconOnly />
                            </div>

                            {revealed && (
                                <div ref={answerRef} tabIndex={-1} aria-label={t('hoc.dapAn')} className="lb-reveal mt-6 border-t border-dashed border-line-strong pt-5">
                                    {nghia.map((l, i) => (
                                        <p key={l} lang={l} className={i === 0 ? 'text-title font-bold' : `mt-1 text-ink-2 ${l === 'zh' ? 'font-zh' : ''}`}>
                                            {card.meanings[l]}
                                        </p>
                                    ))}
                                    {nghia.length === 0 && <p className="text-ink-2">{t('hoc.tatNghia')}</p>}
                                    <GiaiThich chu={card.explain} />
                                    {example && (
                                        <div className="mt-5 flex items-start gap-3">
                                            <AudioButton text={example.sentence} label={t('nghe.viDu')} shortcut="E" iconOnly />
                                            <p>
                                                <span lang="de" className="block font-semibold">{example.sentence}</span>
                                                {langs.vi && example.translations.vi && <span className="block text-ink-2">{example.translations.vi}</span>}
                                            </p>
                                        </div>
                                    )}
                                    <NutGiaiThichTu cardId={card.id} />
                                </div>
                            )}
                        </div>
                        {!revealed && (
                            <p className="border-t border-dashed border-line-strong py-3 pr-5 pl-14 text-label text-ink-2 md:pl-16">{t('hoc.tuNho')}</p>
                        )}
                    </article>
                    {props.onSuspend && (
                        <p className="mt-3 text-center">
                            <button
                                type="button"
                                onClick={props.onSuspend}
                                className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-3 text-label font-semibold text-ink-2 underline-offset-2 hover:text-ink hover:underline"
                            >
                                <CirclePause size={16} aria-hidden="true" />
                                {t('hoc.tamNgung')}
                            </button>
                        </p>
                    )}
                </div>
            </main>

            <footer className="fixed inset-x-0 bottom-0 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)]">
                <div className="mx-auto max-w-[640px] px-4 py-3">
                    {reviewing ? (
                        <button type="button" onClick={props.onBack} className="flex min-h-14 w-full items-center justify-center gap-3 rounded-md border border-line-strong bg-sheet font-semibold hover:bg-sunken">
                            {t('hoc.veTheDangHoc')} <Kbd>→</Kbd>
                        </button>
                    ) : !revealed ? (
                        <button
                            ref={revealRef}
                            type="button"
                            onClick={props.onReveal}
                            className="flex min-h-14 w-full items-center justify-center gap-3 rounded-md bg-tim text-title font-bold text-on-tim transition-colors duration-200 hover:bg-tim-strong"
                        >
                            {t('hoc.latThe')} <Kbd>{t('phim.space')}</Kbd>
                        </button>
                    ) : (
                        <div role="group" aria-label={t('hoc.tuCham')} className="grid grid-cols-4 gap-2">
                            {GRADES.map((g) => (
                                <button
                                    key={g.id}
                                    type="button"
                                    onClick={() => props.onGrade(g.id)}
                                    aria-keyshortcuts={g.key}
                                    className={`flex min-h-14 flex-col items-center justify-center rounded-md border-[1.5px] px-1 transition-colors duration-200 ${GRADE_STYLE[g.id]}`}
                                >
                                    <span className="font-bold">{g.label}</span>
                                    <span className="text-label tabular-nums">
                                        {props.onLai ? (g.id === 'quen' ? t('hoc.latNua') : t('hoc.xong')) : formatInterval(xemTruoc({ ...card, box: level }, g.id, bayGio, props.muiGio).intervalDays)}{' '}
                                        <Kbd>{g.key}</Kbd>
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </footer>
        </>
    );
}
