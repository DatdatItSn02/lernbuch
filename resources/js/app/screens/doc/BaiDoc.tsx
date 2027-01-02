import { ArrowLeft, ArrowRight, Volume2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router';
import { CauBamDuoc } from '../../components/CauBamDuoc';
import { CauToTu, type KhiSao } from '../../components/CauToTu';
import { BiaLon } from '../../components/chuDe/BiaLon';
import { CauHoiCaTrang } from '../../components/CauHoiCaTrang';
import { CauHoiTungCau } from '../../components/CauHoiTungCau';
import { NutVe, LinkVe } from '../../components/NutVe';
import { Sheet } from '../../components/Shell';
import { MayPhatCaBai, NutNgheCaBai, useNgheCaBai } from '../../components/nghe/NgheCaBai';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { LoiApi } from '../../lib/api';
import { bia, biaBaiDoc } from '../../lib/bia';
import { apiDoc, laMucTo, type BaiDocChiTiet, type MucTo, type MucTuDoc } from '../../lib/doc';
import { MAN_HOC, useKhopMan } from '../../lib/khopMan';
import { chiaTrang } from '../../lib/xepPhan';
import { tiengDich } from '../../lib/soanMd';
import { useNghe } from '../../lib/useNghe';
import { cauCuaBaiDoc } from '../../lib/vanBanDoc';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';
import { giamChuyenDong } from '../../state/store';
import { useTaiKhoan } from '../../state/taiKhoan';
import { KhongThay } from '../KhongThay';
import { CauHoiMo } from './CauHoiMo';

const LE = 'px-5 md:px-8';
const NUT_VIEN =
    'inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-4 font-semibold transition-colors duration-200 hover:bg-sunken disabled:opacity-60';

const NUT_CHINH = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-nhan px-5 font-bold text-on-nhan transition-colors duration-200 hover:bg-nhan-strong';

const la404 = (x: unknown) => x instanceof LoiApi && x.trangThai === 404;

/** Một bài đọc (G5 tuần 5): thân bài bấm chữ để tra, đánh dấu đã đọc, câu hỏi đọc hiểu chấm ở máy chủ. */
export function BaiDoc() {
    const { id = '' } = useParams();
    if (!/^[1-9]\d{0,17}$/.test(id)) return <KhongThay />;
    return <TaiBai key={id} id={Number(id)} />;
}

function TaiBai({ id }: { id: number }) {
    const { duLieu, loi, taiLai, sua } = useApi<{ data: BaiDocChiTiet }>(`/doc/${id}`);
    const bai = duLieu?.data;
    useTitle(bai?.title ?? t('doc.tieuDe'));

    if (!bai) {
        if (loi?.trangThai === 404) return <KhongThay />;
        return (
            <Sheet className={LE}>
                {loi ? (
                    <LoiTai loi={loi} taiLai={taiLai}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('doc.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai />
                )}
            </Sheet>
        );
    }
    // Lưu một từ vào sổ tay ngay trong bài: mọi chỗ tô của từ đó đổi theo
    const khiSao: KhiSao = (the, starred) =>
        sua((cu) => ({ ...cu, data: { ...cu.data, glossary: cu.data.glossary?.map((m) => (m.card?.id === the ? { ...m, card: { id: the, starred } } : m)) } }));
    return <DocBai bai={bai} khiSao={khiSao} />;
}

type Chang = 'tu' | 'bai' | 'hoi';
type Sang = { doan: number; tu: number; den: number };

/**
 * Một bài đọc, mỗi lúc một việc (30/12, người dùng: "nhiều thông tin trong một trang thế này thì quá ngộp"): từ cần biết, rồi bài đọc, rồi
 * câu hỏi. Chặng nằm trên địa chỉ (?chang=). Máy tính: bài dài chia thành trang vừa màn, chặng câu hỏi có bài bên trái và mỗi lúc vài câu.
 * Điện thoại: chặng câu hỏi là bài với ngăn kéo từng câu.
 */
function DocBai({ bai, khiSao }: { bai: BaiDocChiTiet; khiSao: KhiSao }) {
    const khach = useTaiKhoan().toi?.guest === true;
    const [daDoc, setDaDoc] = useState(bai.read);
    const [dangGhi, setDangGhi] = useState(false);
    // Bài vừa bị gỡ (da-doc hay tra-loi trả 404): thay cả thân bằng câu báo
    const [daGo, setDaGo] = useState(false);
    // Đức–Anh đợt 4: câu chứng minh đang tô sáng (đoạn, vị trí đầu, cuối)
    const [sang, setSang] = useState<Sang | null>(null);
    const [tim, datTim] = useSearchParams();
    const { state } = useLocation();
    const rong = useKhopMan(MAN_HOC);
    const dau = useRef<HTMLHeadingElement>(null);
    const cauDong = bai.questions.filter((q) => q.type !== 'open');
    const cauMo = bai.questions.filter((q) => q.type === 'open');
    const coTu = (bai.glossary?.length ?? 0) > 0;
    const coHoi = bai.questions.length > 0;
    const cac: Chang[] = [...(coTu ? (['tu'] as const) : []), 'bai', ...(coHoi ? (['hoi'] as const) : [])];
    const xin = tim.get('chang') as Chang | null;
    const nay: Chang = xin && cac.includes(xin) ? xin : coTu && !bai.read ? 'tu' : 'bai';
    // Đã mở câu hỏi thì giữ khung đó (ẩn đi) khi lật về bài: không mất câu đã làm
    const [daMoHoi, setDaMoHoi] = useState(false);
    if (nay === 'hoi' && !daMoHoi) setDaMoHoi(true);

    const sangChang = (c: Chang) => {
        datTim(
            (cu) => {
                const moi = new URLSearchParams(cu);
                moi.set('chang', c);
                return moi;
            },
            { replace: true, state: state as unknown },
        );
        window.scrollTo(0, 0);
        dau.current?.focus({ preventScroll: true });
    };

    const xemDanChung = (cau: string) => {
        for (const [i, d] of bai.paragraphs.entries()) {
            const goc = laTieuDePhu(d) ? d.slice(3) : d;
            const vt = goc.indexOf(cau);
            if (vt < 0) continue;
            setSang({ doan: i, tu: vt, den: vt + cau.length });
            return;
        }
    };

    const doiDaDoc = async () => {
        const moi = !daDoc;
        setDangGhi(true);
        setDaDoc(moi);
        try {
            const r = await apiDoc.daDoc(bai.id, moi);
            setDaDoc(r.data.read);
        } catch (x) {
            setDaDoc(!moi);
            if (la404(x)) setDaGo(true);
        } finally {
            setDangGhi(false);
        }
    };

    const nhan = (c: Chang) => (c === 'tu' ? t('doc.changTu') : c === 'bai' ? t('doc.changBai') : `${t('doc.cauHoi')} · ${so(cauDong.length || bai.questions.length)}`);
    const dauBai = (
        <header className={`flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-3 ${nay === 'tu' ? 'md:px-0' : 'border-b border-line lg:px-6'}`}>
            <NutVe macDinh="/doc" nhan={t('doc.veDanhSach')} />
            <div className="min-w-0 flex-1 basis-60">
                <h1 ref={dau} tabIndex={-1} lang="de" className="text-title leading-tight font-bold break-words hyphens-auto outline-none">
                    {bai.title}
                </h1>
            </div>
            {!daGo && cac.length > 1 && (
                <nav aria-label={t('doc.cacChang')} className="max-md:w-full">
                    <ol className={`flex ${nay === 'tu' ? 'gap-2' : 'gap-0.5 rounded-md bg-sunken p-1'}`}>
                        {cac.map((c) => (
                            <li key={c} className="flex-auto">
                                <button
                                    type="button"
                                    aria-current={c === nay ? 'step' : undefined}
                                    onClick={() => sangChang(c)}
                                    className={`min-h-11 w-full rounded-sm px-3.5 text-label font-bold whitespace-nowrap tabular-nums transition-colors duration-200 ${c === nay ? (nay === 'tu' ? 'text-pen' : 'bg-sheet shadow-sheet') : 'text-ink-2 hover:text-ink'}`}
                                >
                                    {nhan(c)}
                                </button>
                            </li>
                        ))}
                    </ol>
                </nav>
            )}
        </header>
    );
    const KHUNG = 'mx-auto w-full max-w-[60rem] bg-sheet md:rounded-lg md:border md:border-line md:shadow-sheet';

    if (daGo) {
        return (
            <div className={KHUNG}>
                {dauBai}
                <div role="alert" className={`${LE} py-5`}>
                    <p>{t('doc.daGo')}</p>
                    <LinkVe macDinh="/doc" nhan={t('doc.veDanhSach')} className={`${NUT_VIEN} mt-3`} />
                </div>
            </div>
        );
    }

    const KhungHoi = rong ? CauHoiCaTrang : CauHoiTungCau;
    return (
        <>
            <div className={`${nay === 'tu' ? 'mx-auto w-full max-w-[60rem]' : nay === 'hoi' && rong ? KHUNG.replace('60rem', 'var(--lam-max)') : KHUNG} ${nay === 'hoi' ? 'lb-chua-ngan' : ''}`}>
                {dauBai}
                {nay === 'tu' && bai.glossary && (
                    <ChangTu bai={bai} ds={bai.glossary} khiVaoBai={() => sangChang('bai')} />
                )}
                {nay === 'bai' && (
                    <ChangBai bai={bai} rong={rong} khiSao={khiSao}>
                        <Nguon bai={bai} />
                        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
                            {!khach && (
                                <button type="button" aria-pressed={daDoc} disabled={dangGhi} onClick={() => void doiDaDoc()} className={`${NUT_VIEN} min-h-12 max-lg:w-full max-lg:justify-center`}>
                                    {daDoc ? t('doc.boDanhDau') : t('doc.danhDau')}
                                </button>
                            )}
                            {coHoi && (
                                <button type="button" onClick={() => sangChang('hoi')} className={`${NUT_CHINH} max-lg:w-full`}>
                                    {t('doc.lamCauHoi')}
                                    <ArrowRight size={18} aria-hidden="true" />
                                </button>
                            )}
                        </div>
                    </ChangBai>
                )}
                {(nay === 'hoi' || (daMoHoi && rong)) &&
                    (cauDong.length === 0 ? (
                        nay === 'hoi' && <CauHoiMo cauHoi={cauMo} />
                    ) : (
                        <div data-hai-khung hidden={nay !== 'hoi'} className={nay === 'hoi' ? 'md:grid md:grid-cols-[minmax(0,1fr)_minmax(19rem,1fr)] lg:min-h-[min(38rem,calc(100dvh-14rem))]' : ''}>
                            <article aria-label={bai.title} className="min-w-0 px-5 py-5 lg:border-r lg:border-line lg:px-6">
                                <CacTrang doan={bai.paragraphs} tu={bai.glossary} khiSao={khiSao} tru={300} rong={rong} sang={sang} />
                            </article>
                            <KhungHoi
                                {...(rong ? { tran: true } : { kin: true })}
                                cauHoi={cauDong}
                                khiXemDanChung={xemDanChung}
                                khiLamLai={() => setSang(null)}
                                lanTruoc={bai.quiz}
                                kiem={(tl) => apiDoc.kiemCau(bai.id, tl)}
                                nop={async (answers) => (await apiDoc.traLoi(bai.id, answers)).data}
                                khiGo={() => setDaGo(true)}
                                khiNop={() => setDaDoc(true)}
                                sauKetQua={
                                    <>
                                        <LinkVe macDinh="/doc" nhan={t('doc.baiKhac')} className={`${NUT_VIEN} mt-5`} />
                                        {cauMo.length > 0 && (
                                            <div className="-mx-5 mt-5 md:-mx-6">
                                                <CauHoiMo cauHoi={cauMo} />
                                            </div>
                                        )}
                                    </>
                                }
                            />
                        </div>
                    ))}
            </div>
        </>
    );
}

/**
 * Chặng từ cần biết: ảnh của bài đứng bên trái, cao cố định. Mở hết bảng từ thì ảnh nhường chỗ, danh sách trải cả bề ngang khung
 * (30/12: trước đó ảnh bị kéo dãn theo danh sách).
 */
function ChangTu({ bai, ds, khiVaoBai }: { bai: BaiDocChiTiet; ds: MucTuDoc[]; khiVaoBai: () => void }) {
    const [het, datHet] = useState(false);
    return (
        <div className={`lb-doi ${het ? '' : 'lg:grid lg:grid-cols-[18rem_minmax(0,1fr)]'}`}>
            {!het && (
                <div className="relative h-40 overflow-hidden md:rounded-lg lg:h-full lg:min-h-96">
                    <BiaLon b={biaBaiDoc(bai.code) ?? bia('lt-doc')} nhan="" sizes="(min-width: 64rem) 18rem, 100vw" uuTien />
                </div>
            )}
            <div className={`flex flex-col p-5 md:px-0 ${het ? '' : 'lg:py-0 lg:pr-0 lg:pl-8'}`}>
                <TuTruocKhiDoc ds={ds} het={het} datHet={datHet} />
                <button type="button" onClick={khiVaoBai} className={`${NUT_CHINH} mt-5 self-end max-lg:w-full`}>
                    {t('doc.vaoBai')}
                    <ArrowRight size={18} aria-hidden="true" />
                </button>
            </div>
        </div>
    );
}

/** Chặng đọc bài: nút nghe cả bài; đang nghe thì câu đang đọc tô sáng, tự lật sang trang có câu đó, máy phát nằm ở đáy. */
function ChangBai({ bai, rong, khiSao, children }: { bai: BaiDocChiTiet; rong: boolean; khiSao: KhiSao; children: ReactNode }) {
    const cau = useMemo(() => cauCuaBaiDoc(bai.paragraphs), [bai.paragraphs]);
    const may = useNgheCaBai(cau.map((c) => c.text));
    const { dangPhat, daPhat } = may;
    const nay = dangPhat || (daPhat && may.trangThai === 'dung') ? cau[may.nay.i] : undefined;
    // Giữ nguyên đối tượng khi vẫn ở câu đó: CacTrang chỉ lật trang và cuộn lúc đổi câu
    const sang = useMemo(() => (nay ? { doan: nay.doan, tu: nay.tu, den: nay.den } : null), [nay]);
    return (
        <article aria-label={bai.title} className="lb-doi [--day-may:calc(4rem+env(safe-area-inset-bottom))] md:[--day-may:0px]">
            <div className="px-5 py-5 lg:px-8">
                {bai.intro && <p className="mb-3 text-ink-2">{bai.intro}</p>}
                <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <NutNgheCaBai may={may} nhan={t('nghe.ngheBaiDoc')} />
                </div>
                <CacTrang doan={bai.paragraphs} tu={bai.glossary} khiSao={khiSao} tru={bai.intro ? 410 : 350} rong={rong} sang={sang} theoGiong phim />
                {children}
            </div>
            <MayPhatCaBai may={may} />
        </article>
    );
}

/** Đoạn tiêu đề phụ của bài nhập (bắt đầu bằng "## "). */
const laTieuDePhu = (d: string) => d.startsWith('## ');

/**
 * Thân bài. Máy tính: đo từng đoạn rồi chia thành trang vừa phần còn lại của màn (tru: phần đã có thứ khác, px), lật bằng nút hay phím ← →;
 * câu chứng minh ở trang nào thì lật tới trang đó. Điện thoại: cả bài nối liền. Chưa đo được thì hiện cả bài.
 * Bảng từ có chỗ tô (mark) thì chỉ các chỗ đó chạm được; bài không có chỗ nào thì chữ nào có nghĩa cũng bấm được.
 */
function CacTrang({ doan, tu, khiSao, tru, rong, sang, phim = false, theoGiong = false }: { doan: string[]; tu?: MucTuDoc[]; khiSao?: KhiSao; tru: number; rong: boolean; sang?: Sang | null; phim?: boolean; /** sang là câu đang nghe: chỉ cuộn khi câu ra khỏi màn, giữ ở giữa. */ theoGiong?: boolean }) {
    const to: MucTo[] = (tu ?? []).filter(laMucTo);
    const than = useRef<HTMLDivElement>(null);
    const [trang, datTrang] = useState<number[][] | null>(null);
    const [chon, datChon] = useState<{ i: number; theo: Sang | null }>({ i: 0, theo: null });

    useLayoutEffect(() => {
        if (!rong || trang !== null) return;
        const cao = [...(than.current?.children ?? [])].map((x) => x.getBoundingClientRect().height);
        if (cao.every((x) => x === 0)) return;
        // Đo một lần sau khi vẽ cả bài rồi chia trang trước khi trình duyệt kịp hiện: không thấy nháy
        datTrang(chiaTrang(cao, Math.min(560, Math.max(260, window.innerHeight - tru)), doan.map(laTieuDePhu)));
    }, [rong, trang, tru, doan]);

    const cac = rong && trang ? trang : [doan.map((_, i) => i)];
    // Vừa bấm "Xem trong bài" thì trang của câu đó thắng; lật tay thì theo tay
    const i = sang && chon.theo !== sang ? Math.max(0, cac.findIndex((g) => g.includes(sang.doan))) : Math.min(chon.i, cac.length - 1);
    const den = (k: number) => datChon({ i: Math.max(0, Math.min(cac.length - 1, k)), theo: sang ?? null });
    const lat = useRef(den);
    useEffect(() => {
        lat.current = (d) => den(i + d);
    });
    useEffect(() => {
        if (!phim || cac.length < 2) return;
        const nghePhim = (e: KeyboardEvent) => {
            if (e.altKey || e.ctrlKey || e.metaKey || (e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [role="group"]'))) return;
            if (e.key === 'ArrowLeft') lat.current(-1);
            if (e.key === 'ArrowRight') lat.current(1);
        };
        window.addEventListener('keydown', nghePhim);
        return () => window.removeEventListener('keydown', nghePhim);
    }, [phim, cac.length]);
    // Đưa câu chứng minh lên nửa trên của màn: nửa dưới là ngăn kéo câu hỏi (điện thoại)
    useEffect(() => {
        const cho = sang && than.current?.querySelector('[data-sang]');
        if (!cho) return;
        if (theoGiong) {
            const o = cho.getBoundingClientRect();
            if (o.top > window.innerHeight * 0.15 && o.bottom < window.innerHeight * 0.65) return;
        }
        cho.scrollIntoView?.({ block: theoGiong ? 'center' : rong ? 'nearest' : 'start', behavior: giamChuyenDong() ? 'auto' : 'smooth' });
    }, [sang, rong, theoGiong]);

    const NUT = 'grid size-11 place-items-center rounded-md border border-line-strong transition-colors duration-200 hover:bg-sunken disabled:opacity-35';
    return (
        <>
            <div ref={than} lang="de" key={trang ? i : 'do'} className={`space-y-4 leading-[1.7] ${trang ? 'lb-doi' : ''}`}>
                {cac[i].map((k) =>
                    laTieuDePhu(doan[k]) ? (
                        <h2 key={k} data-doan={k} className="pt-1 font-bold">
                            {doan[k].slice(3)}
                        </h2>
                    ) : (
                        <div key={k} data-doan={k}>
                            {to.length > 0 ? (
                                <CauToTu cau={doan[k]} to={to.filter((m) => m.mark.p === k)} sang={sang?.doan === k ? [sang.tu, sang.den] : undefined} khiSao={khiSao} />
                            ) : (
                                <CauBamDuoc cau={doan[k]} className="block" sang={sang?.doan === k ? [sang.tu, sang.den] : undefined} />
                            )}
                        </div>
                    ),
                )}
            </div>
            {cac.length > 1 && (
                <nav aria-label={t('doc.cacTrang')} className="mt-4 flex items-center justify-center gap-3">
                    <button type="button" disabled={i === 0} onClick={() => den(i - 1)} aria-label={t('hocBai.trangTruoc')} className={NUT}>
                        <ArrowLeft size={18} aria-hidden="true" />
                    </button>
                    <span role="status" className="text-label font-semibold text-ink-2 tabular-nums">
                        {t('hocBai.trang', { x: so(i + 1), n: so(cac.length) })}
                    </span>
                    <button type="button" disabled={i === cac.length - 1} onClick={() => den(i + 1)} aria-label={t('doc.trangSau')} className={NUT}>
                        <ArrowRight size={18} aria-hidden="true" />
                    </button>
                </nav>
            )}
        </>
    );
}

/** Số từ hiện sẵn trước bài đọc; còn lại sau một nút. */
const TU_SAN = 10;

/** Từ của bài, xem trước khi đọc. Từ trọng tâm đứng trước; bấm một dòng là nghe. Định nghĩa tiếng Đức chỉ hiện khi mở hết. */
function TuTruocKhiDoc({ ds, het, datHet }: { ds: MucTuDoc[]; het: boolean; datHet: (x: boolean) => void }) {
    const { dang, phat, loi } = useNghe();
    const xep = [...ds.filter((m) => m.focus), ...ds.filter((m) => !m.focus)];
    const con = xep.length - TU_SAN;
    return (
        <section aria-label={t('doc.tuCuaBai', { n: so(ds.length) })} data-tu-truoc className="flex-1">
            <div className="flex min-h-11 items-center justify-between gap-3">
                <h2 className="font-bold">{t('doc.tuCanBiet')}</h2>
                {con > 0 && (
                    <button type="button" aria-expanded={het} onClick={() => datHet(!het)} className="min-h-11 rounded-md px-2 text-label font-bold underline underline-offset-2">
                        {het ? t('doc.thuTu') : t('doc.hienHetTu', { n: so(ds.length) })}
                    </button>
                )}
            </div>
            <ul className={`grid gap-x-6 sm:grid-cols-2 ${het ? 'lg:grid-cols-3' : ''}`}>
                {(het ? xep : xep.slice(0, TU_SAN)).map((m) => (
                    <li key={m.de} className="border-t border-line">
                        <button
                            type="button"
                            onClick={() => void phat(m.de)}
                            className={`flex min-h-12 w-full items-center gap-2 py-1.5 text-left leading-tight transition-colors duration-200 ${dang === m.de ? 'text-pen' : 'hover:text-pen'}`}
                        >
                            <span className="min-w-0 flex-1">
                                <span className="sr-only">{t('nguPhap.ngheCau', { cau: '' })}</span>
                                <span lang="de" className="block font-bold break-words">
                                    {m.de}
                                </span>{' '}
                                <span lang={tiengDich(m.en)} className="block text-label break-words text-ink-2">
                                    {m.en}
                                </span>
                                {het && m.def && (
                                    <span lang="de" className="mt-0.5 block text-label leading-snug break-words text-ink-2">
                                        {m.def}
                                    </span>
                                )}
                            </span>
                            <Volume2 size={17} aria-hidden="true" className="shrink-0 text-ink-2" />
                        </button>
                    </li>
                ))}
            </ul>
            {loi && (
                <p role="status" className="mt-2 text-label text-danger-ink">
                    {loi}
                </p>
            )}
        </section>
    );
}

/**
 * Chân bài. Dòng "Nguồn: tên · giấy phép" đã bỏ (người dùng 25/12): bài tự soạn không cần, tên nguồn vẫn có ở trang Nguồn công khai.
 * Chỉ còn hai thứ buộc phải có: lời ghi công của nguồn mà giấy phép đòi ghi công (bài tự soạn không có), và link bài gốc của bài
 * tin viết lại. Không có cả hai thì không có chân bài.
 */
function Nguon({ bai }: { bai: BaiDocChiTiet }) {
    const ghiCong = bai.source?.attribution?.trim() || null;
    const baiGoc = bai.kind === 'news' ? bai.source_url : null;
    if (!ghiCong && !baiGoc) return null;
    return (
        <footer lang="vi" className="mt-6 border-t border-line pt-3 text-label text-ink-2">
            {ghiCong && <p>{ghiCong}</p>}
            {baiGoc && (
                <p className={ghiCong ? 'mt-1' : undefined}>
                    <a href={baiGoc} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-tim underline underline-offset-2">
                        {t('doc.baiGoc')}
                    </a>
                </p>
            )}
        </footer>
    );
}
