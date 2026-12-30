import { choTaiVe, coOffline } from '../lib/goi';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { TuDuc } from '../components/Article';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { api, LoiApi } from '../lib/api';
import { duongVe, idBo } from '../lib/boThe';
import { useTuDau } from '../lib/duongVe';
import { guiDi } from '../lib/hangCho';
import { laCheDo, type CheDo, type PhienHoc } from '../lib/hoc';
import { nghe } from '../lib/amThanh';
import { ghiCheDo } from '../lib/cheDoGanNhat';
import { giuPhien, phamVi, phienKhiMatMang, tuTai } from '../lib/offline';
import { rung } from '../lib/rung';
import { GRADES, type Grade } from '../lib/srs';
import { tuTaiChuDe, useStore } from '../state/store';
import { useTaiKhoan } from '../state/taiKhoan';
import { useTitle } from '../lib/useTitle';
import { t } from '../i18n';
import { tGhep } from '../i18n/ghep';
import { CardL } from './hoc/CardL';
import { Empty, Header, Summary, ketQua, useGhiLuot, useMuiGio, type Done } from './hoc/chung';
import { PhienLuyen } from './hoc/PhienLuyen';

export { sessionLine } from './hoc/chung';

/** Thẻ Quên quay lại trong phiên tối đa chừng này lần (để luyện, không tính vào tiến độ). */
const MAX_REQUEUE = 2;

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
    const cacThe = theChuoi && /^\d+(,\d+){0,11}$/.test(theChuoi) ? theChuoi : null;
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

    // Đợt 27e: thoát phiên thì về màn đã mở nó (giữ bộ lọc, đường về bài đang học); không biết thì về chủ đề hay Hôm nay
    const { duong: tuDau, truoc } = useTuDau();
    const exit = useCallback(() => {
        void guiDi();
        void (truoc ? navigate(-1) : navigate(tuDau ?? duongVe(chuDe)));
    }, [navigate, chuDe, tuDau, truoc]);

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
                            {choTaiVe(toi) && (
                                <p className="mt-1 text-ink-2">
                                    {t(idBo(chuDe) !== null ? 'hoc.matMangBo' : chuDe ? 'hoc.matMangChuDe' : 'hoc.matMangChung', { nut: t('taiVe.nut') })}
                                </p>
                            )}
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

/** Một lượt trong hàng của phiên; thẻ Quên quay lại là một lượt mới (khoá khác). */
type LuotThe = { k: string; id: number };

/** Chỗ của thẻ chưa chấm đầu tiên; chấm hết rồi thì là cuối hàng (màn xong phiên). */
const chuaCham = (hang: LuotThe[], cham: Record<string, Done>) => {
    const i = hang.findIndex((x) => !cham[x.k]);
    return i < 0 ? hang.length : i;
};
/** Mũi tên tới: thẻ kế; đang ở thẻ cuối thì về thẻ chưa chấm (trả chính `pos` khi không còn thẻ nào khác). */
const ke = (hang: LuotThe[], cham: Record<string, Done>, pos: number) => (pos + 1 < hang.length ? pos + 1 : chuaCham(hang, cham));

function Phien({ phien, chuDe, chiOn, onExit }: { phien: PhienHoc; chuDe: string | null; chiOn: boolean; onExit: () => void }) {
    const { settings } = useStore();
    const muiGio = useMuiGio();
    const byId = useMemo(() => new Map(phien.cards.map((c) => [c.id, c])), [phien]);
    const [queue, setQueue] = useState<LuotThe[]>(() => phien.cards.map((c) => ({ k: `${c.id}`, id: c.id })));
    const [levels, setLevels] = useState<Record<number, number>>(() => Object.fromEntries(phien.cards.map((c) => [c.id, c.box])));
    // Chỗ đang đứng trong hàng: người học tới, lùi bằng mũi tên mà không phải chấm (30/12). Chấm hết mọi thẻ mới xong phiên.
    const [pos, setPos] = useState(0);
    const [revealed, setRevealed] = useState(false);
    const [done, setDone] = useState<Done[]>([]);
    const [daCham, setDaCham] = useState<Record<string, Done>>({});
    const [requeued, setRequeued] = useState<Record<number, number>>({});
    const [daDi, setDaDi] = useState(false);
    // Lúc thẻ đang học hiện lên (đặt trong effect bên dưới; máy chủ dùng để nhận ra chấm quá nhanh)
    const shownAt = useRef(0);

    const finished = pos >= queue.length;
    const { ghi, daGuiHet } = useGhiLuot(phien.id, 'flashcard', finished);
    const luot = finished ? undefined : queue[pos];
    // Thẻ đã chấm trong hàng: chỉ xem lại, không chấm lần nữa
    const reviewing = luot ? (daCham[luot.k] ?? null) : null;
    const card = luot ? byId.get(luot.id) : undefined;
    const level = card ? (reviewing ? reviewing.after : (levels[card.id] ?? 0)) : 0;
    // Thẻ ôn lại trong phiên (đã chấm lượt đầu): nút chấm ghi "lát nữa" / "xong" thay cho hạn ôn
    const onLai = !!card && !reviewing && done.some((d) => d.id === card.id);
    const last = done[done.length - 1];

    const tiep = ke(queue, daCham, pos);
    const coSau = !finished && tiep !== pos;
    const di = useCallback((den: number) => {
        setPos(den);
        setRevealed(false);
        setDaDi(true);
    }, []);
    const veDangHoc = useCallback(() => di(chuaCham(queue, daCham)), [di, queue, daCham]);

    useEffect(() => {
        shownAt.current = Date.now();
    }, [pos]);

    // Đợt 27k: lật thẻ thì rung nhẹ
    useEffect(() => {
        if (revealed) rung('cham');
    }, [revealed]);

    const doGrade = useCallback(
        (g: Grade) => {
            if (!card || !luot || reviewing || !revealed) return;
            const before = levels[card.id] ?? 0;
            rung('chon');
            const d = ketQua(card, g, before, ghi(card, g, shownAt.current), muiGio);
            setLevels((l) => ({ ...l, [card.id]: d.after }));
            setDone((x) => [...x, d]);
            const cham = { ...daCham, [luot.k]: d };
            setDaCham(cham);
            let hang = queue;
            const lan = requeued[card.id] ?? 0;
            if (g === 'quen' && lan < MAX_REQUEUE) {
                // Ôn lại sau ít phút: chèn thẻ vào sau vài thẻ nữa
                const at = Math.min(queue.length, pos + 4);
                hang = [...queue.slice(0, at), { k: `${card.id}-${lan + 1}`, id: card.id }, ...queue.slice(at)];
                setQueue(hang);
                setRequeued((r) => ({ ...r, [card.id]: lan + 1 }));
            }
            // Sang thẻ chưa chấm kế tiếp; hết thì quay về thẻ đã bỏ qua; chấm hết thì ra màn xong phiên
            const sau = hang.findIndex((x, i) => i > pos && !cham[x.k]);
            di(sau >= 0 ? sau : chuaCham(hang, cham));
        },
        [card, luot, reviewing, revealed, levels, ghi, daCham, queue, requeued, pos, muiGio, di],
    );

    // Gắn phím ngay khi thẻ hiện (layout effect chạy cùng lúc vẽ thẻ): bấm Space ngay lúc thẻ đầu vừa hiện không bị mất
    useLayoutEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (isTyping(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;
            const k = e.key.toLowerCase();
            if (k === 'escape') return onExit();
            if (k === 'arrowleft') return pos > 0 ? di(pos - 1) : undefined;
            if (k === 'arrowright') return coSau ? di(tiep) : undefined;
            if (!card) return;
            if (k === ' ' && onControl(e.target)) return;
            if (k === ' ' || k === 'spacebar') {
                e.preventDefault();
                if (reviewing) return veDangHoc();
                // 30/12: Space lật ra mặt sau rồi lật lại mặt trước; sang thẻ mới chỉ khi người học tự chấm hay bấm mũi tên
                return setRevealed((x) => !x);
            }
            const g = GRADES.find((x) => x.key === k);
            if (g && revealed) return doGrade(g.id);
            if (k === 'p') void nghe(card.front, { url: card.audio });
            if (k === 's') void nghe(card.front, { url: card.audio, cham: true });
            if (k === 'e' && card.example) void nghe(card.example.sentence);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [card, revealed, reviewing, doGrade, onExit, pos, coSau, tiep, di, veDangHoc]);

    // Lên mức gì thì màn xong phiên kể; giữa phiên chỉ báo khi đang xem lại thẻ đã chấm. Thẻ Quên sẽ quay lại: chỉ đọc cho trình đọc màn hình.
    const lastCard = last ? byId.get(last.id) : undefined;
    const lastRequeued = !!last && last.grade === 'quen' && queue.some((x) => x.id === last.id && !daCham[x.k]);
    let status: ReactNode = null;
    if (reviewing) {
        status = <>{t('hoc.dangXemLai', { cham: GRADES.find((g) => g.id === reviewing.grade)?.label ?? '' })}</>;
    } else if (!finished && lastCard && lastRequeued) {
        status = <span className="sr-only">{tGhep('hoc.quayLai', { tu: <TuDuc the={lastCard} /> })}</span>;
    }

    return (
        <div className="flex min-h-dvh flex-col bg-paper text-ink">
            {/* Đợt 12: màn Xong phiên có nút đóng trên ảnh, không vẽ thanh trên và dòng trạng thái */}
            {!(queue.length > 0 && finished) && (
                <>
                    <Header onExit={onExit} pos={pos} total={queue.length} finished={finished} offline={phien.offline} />
                    <p role="status" className="mx-auto min-h-6 w-full max-w-[640px] px-5 text-center text-label text-ink-2">
                        {status}
                    </p>
                </>
            )}

            {queue.length === 0 ? (
                <Empty onExit={onExit} />
            ) : finished ? (
                <Summary done={done} byId={byId} chuDe={chuDe} chiOn={chiOn} cheDo="flashcard" tenChuDe={phien.topic?.name} daGuiHet={daGuiHet} onExit={onExit} />
            ) : card ? (
                <CardL
                    key={luot?.k}
                    card={card}
                    level={level}
                    muiGio={muiGio}
                    revealed={revealed || !!reviewing}
                    reviewing={reviewing}
                    onLai={onLai}
                    focusReveal={done.length > 0 || daDi}
                    langs={settings.langs}
                    onReveal={() => setRevealed(true)}
                    onHide={() => setRevealed(false)}
                    onGrade={doGrade}
                    onBack={veDangHoc}
                    onTruoc={pos > 0 ? () => di(pos - 1) : undefined}
                    onSau={coSau ? () => di(tiep) : undefined}
                />
            ) : null}
        </div>
    );
}
