// Kết quả một lượt làm đề ở chế độ thi (đề thi thử đợt 26), đường /de-luyen/:id/ket-qua/:luot: dấu đạt hay chưa đạt, điểm lớn,
// thước có vạch ngưỡng, từng phần thi một dòng; rồi xem lại bài làm. Bài làm phần Nghe, Đọc, biểu mẫu chỉ giữ ở máy đã làm (máy chủ
// không lưu từng lựa chọn); phần AI chấm thì lấy từ lượt nộp ở máy chủ nên máy nào cũng xem được.
import { BookOpen, Check, ChevronDown, Eye, Headphones, Mic, PencilLine, RotateCcw, TriangleAlert, X, type LucideIcon } from 'lucide-react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { NutVe } from '../../components/NutVe';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import type { DeChiTiet, KetQuaCauThi, KetQuaOThi, KyNang, LuotDe, PhanLuot } from '../../lib/deLuyen';
import { apiNoi, type LuotNoi } from '../../lib/noi';
import { CHUA_DAT, DAT, TEN_PHAN_THI } from '../../lib/thi/cauLenh';
import { loaiTuDo, tenDeNgan, type DeThi, type PhanThi, type PhanTuDo } from '../../lib/thi/deThi';
import { taiDeThi } from '../../lib/thi/taiDe';
import { docKetQua, type KetQuaLuu } from '../../lib/thi/trangThai';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { apiViet, type BaiNop, type KetQuaCauVietLai } from '../../lib/viet';
import { ngonNgu, so, t } from '../../i18n';
import { useTaiKhoan } from '../../state/taiKhoan';
import { KhongThay } from '../KhongThay';
import { CauXemLai } from '../thi/CauThi';
import { NUT_GIAY_CHINH, NUT_GIAY_VIEN } from '../thi/KhungThi';
import { tenTeil } from '../thi/ManPhu';
import { XemVietLai } from '../thi/VietLai';

const ICON: Record<KyNang, LucideIcon> = { listen: Headphones, read: BookOpen, write: PencilLine, speak: Mic };
const KHUNG = 'mx-auto w-full max-w-[40rem] px-5';
const TO = 'rounded-[18px] bg-sheet shadow-sheet';
const NHAN_O = 'text-label font-bold text-ink-2';
const KHUNG_BAI = 'rounded-[10px] border-[1.5px] px-3.5 py-3 leading-[1.55] whitespace-pre-line';
const SO = /^[1-9]\d{0,17}$/;

export function KetQuaThi() {
    const { id = '', luot = '' } = useParams();
    if (!SO.test(id) || !SO.test(luot)) return <KhongThay />;
    return <Tai key={`${id}/${luot}`} id={Number(id)} luot={Number(luot)} />;
}

function Tai({ id, luot }: { id: number; luot: number }) {
    const de = useApi<{ data: DeChiTiet }>(`/de-luyen/${id}`);
    const kq = useApi<{ data: LuotDe }>(`/de-luyen/luot/${luot}`);
    useTitle(de.duLieu ? `${t('thi.kq.tieuDe')}: ${de.duLieu.data.title}` : t('thi.kq.tieuDe'));
    const loi = de.loi ?? kq.loi;

    if (!de.duLieu || !kq.duLieu) {
        if (loi?.trangThai === 404) return <KhongThay />;
        return (
            <div className={`${KHUNG} py-6`}>
                {loi ? (
                    <LoiTai
                        loi={loi}
                        taiLai={() => {
                            de.taiLai();
                            kq.taiLai();
                        }}
                    />
                ) : (
                    <DangTai />
                )}
            </div>
        );
    }
    const l = kq.duLieu.data;
    if (l.set_id !== id) return <KhongThay />;
    // Lượt còn đang làm: về trang bìa (ở đó có "Làm tiếp")
    if (l.status !== 'done') return <Navigate to={`/de-luyen/${id}`} replace />;
    return <KetQua de={de.duLieu.data} luot={l} />;
}

function ngayNgan(luc: number): string {
    return new Intl.DateTimeFormat(ngonNgu(), { dateStyle: 'short' }).format(new Date(luc * 1000));
}

function KetQua({ de, luot }: { de: DeChiTiet; luot: LuotDe }) {
    const { toi } = useTaiKhoan();
    const tieuDe = useRef<HTMLHeadingElement>(null);
    const [xem, setXem] = useState(false);
    const [thi, setThi] = useState<DeThi | null>(null);
    const [loiTai, setLoiTai] = useState(false);
    const [luu] = useState<KetQuaLuu | null>(() => docKetQua(de.id, luot.id));
    const vungXem = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        tieuDe.current?.focus({ preventScroll: true });
    }, []);

    // Xem lại cần tờ đề (câu hỏi, bài mẫu): tải khi bấm (vừa làm xong thì đã có sẵn trong bộ nhớ)
    useEffect(() => {
        if (!xem || thi) return;
        let con = true;
        taiDeThi(de).then(
            (d) => con && setThi(d),
            () => con && setLoiTai(true),
        );
        return () => {
            con = false;
        };
    }, [xem, thi, de]);
    useEffect(() => {
        if (xem && thi) vungXem.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }, [xem, thi]);

    const diem = luot.scaled ? luot.scaled.score : (luot.percent ?? 0);
    const max = luot.scaled ? luot.scaled.max : 100;
    const nguong = luot.scaled ? luot.scaled.pass_points : de.pass_percent;
    const pc = Math.max(0, Math.min(100, (diem * 100) / Math.max(1, max)));
    const pcNguong = nguong !== null ? Math.max(0, Math.min(100, (nguong * 100) / Math.max(1, max))) : null;
    const thuTu = de.format?.modules.map((m) => m.skill) ?? luot.skills.map((k) => k.skill);
    const kyNang = [...new Set(thuTu)].map((k) => luot.skills.find((x) => x.skill === k)).filter((x): x is LuotDe['skills'][number] => x !== undefined);
    // Các kỹ năng có phần do AI chấm (để dòng ghi chú nói đúng: Viết và Nói, chỉ bài viết, chỉ bài nói)
    const aiCham = loaiTuDo(luot.parts.filter((p) => p.done && !p.detail?.self && (p.detail?.submission_id !== undefined || p.detail?.attempt_id !== undefined)).map((p) => p.skill));
    const soTuCham = luot.parts.filter((p) => p.detail?.self && (p.detail.done ?? 0) > 0).length;
    // Khách dùng chung: các lượt khác của tài khoản là của những người xem thử khác, không liệt kê
    const khac = toi?.shared === true ? [] : de.attempts.filter((a) => a.id !== luot.id);

    return (
        <div className={`${KHUNG} pt-5 pb-10 md:pt-10`}>
            <NutVe macDinh={`/de-luyen/${de.id}`} nhan={tenDeNgan(de.title)} />
            <h1 ref={tieuDe} tabIndex={-1} className="font-display text-[1.75rem] leading-[1.12] font-extrabold tracking-[-0.02em] outline-none">
                {t('thi.kq.tieuDe')}
            </h1>

            <section data-to-kq className={`${TO} mt-3 px-5 pt-[22px] pb-5`}>
                {luot.passed !== null && (
                    <p
                        data-dau-kq={luot.passed ? 'dat' : 'rot'}
                        className={`inline-flex -rotate-3 items-center gap-2 rounded-[8px] border-[2.5px] border-current py-[5px] pr-3 pl-[9px] font-display font-extrabold tracking-[0.06em] uppercase ${luot.passed ? 'text-success-ink' : 'text-danger-ink'}`}
                    >
                        {luot.passed ? <Check size={20} aria-hidden="true" /> : <X size={20} aria-hidden="true" />}
                        <span lang="de">{luot.passed ? DAT : CHUA_DAT}</span>
                        <span className="sr-only">{`(${luot.passed ? t('deLuyen.dat') : t('deLuyen.chuaDat')})`}</span>
                    </p>
                )}
                <p data-diem-lon className="mt-3.5 font-display text-[4rem] leading-none font-extrabold tracking-[-0.04em] tabular-nums md:text-[5rem]">
                    {so(diem)}
                    <small className="text-[1.4rem] font-bold tracking-normal text-ink-2">{luot.scaled ? ` /${so(max)}` : '%'}</small>
                </p>
                <div role="img" aria-label={nguong !== null ? t('thi.kq.thuoc', { x: so(diem), m: so(max), n: so(nguong) }) : t('thi.kq.thuocKhong', { x: so(diem), m: so(max) })} className="relative mt-4 h-3 rounded-[4px] bg-sunken">
                    <i className="block h-full rounded-[4px] bg-tim" style={{ width: `${pc}%` }} />
                    {pcNguong !== null && <em className="absolute -top-[5px] -bottom-[5px] w-[2.5px] rounded-[1px] bg-ink" style={{ left: `${pcNguong}%` }} />}
                </div>
                {pcNguong !== null && nguong !== null && (
                    <p aria-hidden="true" className="relative mt-1.5 h-[22px] text-[0.8125rem] font-semibold text-ink-2">
                        <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${Math.max(14, Math.min(86, pcNguong))}%` }}>
                            {t('thi.kq.datTu', { n: so(nguong) })}
                        </span>
                    </p>
                )}
                <ul data-kq-phan className="mt-3.5 border-t border-line">
                    {kyNang.map((k) => {
                        const Icon = ICON[k.skill];
                        const boNghe = k.skill === 'listen' && luu?.boNghe === true;
                        return (
                            <li key={k.skill} className="grid grid-cols-[24px_5.6rem_minmax(0,1fr)_auto] items-center gap-2.5 border-b border-line py-[11px]">
                                <Icon size={20} aria-hidden="true" className="text-ink-2" />
                                <b lang="de" className="font-display font-bold">
                                    {TEN_PHAN_THI[k.skill]}
                                </b>
                                <span aria-hidden="true" className="block h-2 overflow-hidden rounded-[3px] bg-sunken">
                                    <i className="block h-full rounded-[3px] bg-nhan-strong" style={{ width: `${k.max > 0 ? (k.score * 100) / k.max : 0}%` }} />
                                </span>
                                <em className="font-bold tabular-nums not-italic">{boNghe ? t('thi.bia.khongLam') : `${so(k.score)}/${so(k.max)}`}</em>
                            </li>
                        );
                    })}
                </ul>
                {luot.groups && luot.groups.some((g) => !g.passed) && (
                    <ul data-nhom className="mt-3 grid gap-1">
                        {luot.groups.map((g) => (
                            <li key={g.skills.join()} className="flex items-center gap-2 text-label tabular-nums">
                                {g.passed ? <Check size={18} strokeWidth={2.6} aria-hidden="true" className="shrink-0 text-success-ink" /> : <X size={18} strokeWidth={2.6} aria-hidden="true" className="shrink-0 text-danger-ink" />}
                                <span>
                                    {t('deLuyen.nhom', { ten: g.skills.map((k) => t(`deLuyen.kyNang.${k}`)).join(' + '), x: so(g.percent), m: so(g.min) })}
                                    <span className="sr-only">, {g.passed ? t('deLuyen.dat') : t('deLuyen.chuaDat')}</span>
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            <div className="mt-5 grid gap-2">
                {!xem && (
                    <button type="button" onClick={() => setXem(true)} className={NUT_GIAY_CHINH}>
                        <Eye size={20} aria-hidden="true" />
                        {t('thi.kq.xemLai')}
                    </button>
                )}
                <div className="grid grid-cols-2 gap-2">
                    <Link to={`/de-luyen/${de.id}`} className={NUT_GIAY_VIEN}>
                        <RotateCcw size={20} aria-hidden="true" />
                        {t('thi.kq.lamLai')}
                    </Link>
                    <Link to="/de-luyen" className={NUT_GIAY_VIEN}>
                        {t('thi.kq.deKhac')}
                    </Link>
                </div>
            </div>
            <p className="mt-3.5 text-center text-label text-ink-2">
                {[aiCham ? t(`thi.kq.aiThamKhao.${aiCham}`) : null, soTuCham > 0 ? t('deLuyen.soTuCham', { n: soTuCham }) : null, luot.scaled ? t('deLuyen.luyenTapThoi') : null].filter(Boolean).join(' ')}
            </p>

            {xem && (
                <div ref={vungXem} className="scroll-mt-20">
                    {!thi ? (
                        loiTai ? (
                            <p role="alert" className="mt-6 font-semibold">
                                {t('thi.bia.loiTai')}
                            </p>
                        ) : (
                            <div className="mt-6">
                                <DangTai />
                            </div>
                        )
                    ) : (
                        <>
                            {!luu && <p className="mt-6 rounded-md bg-gp-nho-nen px-3.5 py-3 text-[0.9375rem] font-semibold text-gp-nho">{t('thi.kq.mayKhac')}</p>}
                            {thi.moDun.map((m) => {
                                const Icon = ICON[m.skill];
                                return (
                                    <section key={m.skill + m.phan.join()} data-xem-phan={m.skill} className="mt-[26px]">
                                        <h2 lang="de" className="flex items-center gap-2.5 font-display text-[1.3rem] leading-tight font-extrabold tracking-[-0.02em]">
                                            <Icon size={20} aria-hidden="true" />
                                            {TEN_PHAN_THI[m.skill]}
                                        </h2>
                                        {m.phan.map((pi) => {
                                            const p = thi.phan[pi];
                                            const pl = luot.parts.find((x) => x.id === p.id);
                                            return pl ? <XemTeil key={p.id} p={p} pl={pl} luu={luu} /> : null;
                                        })}
                                    </section>
                                );
                            })}
                        </>
                    )}
                </div>
            )}

            {khac.length > 0 && (
                <section className="mt-8 border-t border-line pt-4">
                    <h2 className={NHAN_O}>{t('deLuyen.cacLuot')}</h2>
                    <ul className="mt-2 grid gap-1.5">
                        {khac.map((a) => (
                            <li key={a.id}>
                                <Link to={`/de-luyen/${de.id}/ket-qua/${a.id}`} className="flex min-h-11 items-center rounded-md border border-line px-3.5 text-label font-semibold tabular-nums transition-colors duration-200 hover:bg-sunken">
                                    {a.passed === null
                                        ? t('deLuyen.luotKhongKq', { n: a.no, x: so(a.percent), ngay: ngayNgan(a.finished_at) })
                                        : t('deLuyen.luot', { n: a.no, x: so(a.percent), kq: a.passed ? t('deLuyen.dat') : t('deLuyen.chuaDat'), ngay: ngayNgan(a.finished_at) })}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </div>
    );
}

/** Một Teil ở phần xem lại. */
function XemTeil({ p, pl, luu }: { p: PhanThi; pl: PhanLuot; luu: KetQuaLuu | null }) {
    const tl = luu?.tl[p.id] ?? {};
    const review = luu?.kq[p.id]?.review ?? null;
    const laAi = pl.done && !pl.detail?.self && (pl.detail?.submission_id !== undefined || pl.detail?.attempt_id !== undefined);
    const tuCham = pl.detail?.self !== undefined;
    return (
        <article data-xem-teil={p.id} className={`${TO} mt-3 px-4 pt-4 pb-[18px]`}>
            <header className="flex items-baseline justify-between gap-2.5">
                <b lang="de" className="min-w-0 font-display text-[1.05rem] font-extrabold">
                    {tenTeil(p)}
                </b>
                <em className="shrink-0 font-bold whitespace-nowrap tabular-nums not-italic">
                    {laAi && <span className="mr-2 rounded-sm bg-sunken px-[7px] py-0.5 align-[2px] text-[0.75rem] font-bold text-ink-2">{t('thi.kq.aiCham')}</span>}
                    {tuCham && (pl.detail?.done ?? 0) > 0 && <span className="mr-2 rounded-sm bg-sunken px-[7px] py-0.5 align-[2px] text-[0.75rem] font-bold text-ink-2">{t('deLuyen.tuCham')}</span>}
                    {`${so(pl.score ?? 0)}/${so(pl.points)}`}
                </em>
            </header>
            {(p.skill === 'read' || p.skill === 'listen') && review && (
                <ol className="mt-3.5 grid gap-[18px]">
                    {p.cau.map((c) => (
                        <CauXemLai key={c.id} c={c} chon={tl[c.id]} kq={(review as KetQuaCauThi[]).find((r) => r.question_id === c.id)} />
                    ))}
                </ol>
            )}
            {p.skill === 'write' && p.kieu === 'form' && review && (
                <div className="mt-3.5 grid gap-1.5">
                    {(review as KetQuaOThi[]).map((o) => (
                        <p key={o.id} data-o={o.correct ? 'dung' : 'sai'} className={`grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-2.5 rounded-[10px] border-[1.5px] px-3 py-2 ${o.correct ? 'border-success-ink bg-gp-meo-nen' : 'border-danger-ink bg-danger-tint'}`}>
                            <span className="min-w-0">
                                <span lang="de" className="block text-label text-ink-2">
                                    {o.label}
                                </span>
                                <b lang={o.value ? 'de' : undefined}>{o.value || t('thi.kq.boTrong')}</b>
                            </span>
                            <small className={`inline-flex items-center gap-1 text-[0.8125rem] font-bold whitespace-nowrap ${o.correct ? 'text-success-ink' : 'text-danger-ink'}`}>
                                {o.correct ? <Check size={16} strokeWidth={3} aria-hidden="true" /> : <X size={16} strokeWidth={3} aria-hidden="true" />}
                                {o.correct ? t('thi.kq.dung') : <span lang="de">{o.key}</span>}
                            </small>
                        </p>
                    ))}
                </div>
            )}
            {p.skill === 'write' && p.kieu === 'rewrite' && <XemVietLai p={p} review={review as KetQuaCauVietLai[] | null} />}
            {((p.skill === 'write' && p.kieu === 'free') || p.skill === 'speak') &&
                (laAi ? (
                    <XemAi p={p} pl={pl} />
                ) : (
                    <div className="mt-3.5 grid gap-3.5">
                        {p.skill === 'write' && luu && (
                            <div>
                                <h3 className={`${NHAN_O} mb-2`}>{t('thi.cham.baiCuaBan')}</h3>
                                <p lang={tl.text?.trim() ? 'de' : undefined} className={`${KHUNG_BAI} border-line`}>
                                    {tl.text?.trim() || t('thi.cham.chuaViet')}
                                </p>
                            </div>
                        )}
                        {p.mau && (
                            <div>
                                <h3 className={`${NHAN_O} mb-2`}>{t('tuChamDe.baiMau')}</h3>
                                <p lang="de" className={`${KHUNG_BAI} border-success-ink bg-gp-meo-nen`}>
                                    {p.mau}
                                </p>
                            </div>
                        )}
                    </div>
                ))}
        </article>
    );
}

type MucAi = { ten: string; pc: number; de?: boolean };

/** Phần AI chấm: bài viết hoặc chữ app nghe được, các mức điểm thành phần, một chỗ cần sửa, bài mẫu gập lại. */
function XemAi({ p, pl }: { p: PhanTuDo; pl: PhanLuot }) {
    const [bai, setBai] = useState<BaiNop | LuotNoi | null>(null);
    const [loi, setLoi] = useState(false);
    const ma = p.skill === 'write' ? pl.detail?.submission_id : pl.detail?.attempt_id;
    useEffect(() => {
        if (ma === undefined) return;
        let con = true;
        const viec: Promise<{ data: BaiNop | LuotNoi }> = p.skill === 'write' ? apiViet.bai(p.contentId, ma) : apiNoi.luot(p.contentId, ma);
        viec.then(
            (r) => con && setBai(r.data),
            () => con && setLoi(true),
        );
        return () => {
            con = false;
        };
    }, [ma, p.contentId, p.skill]);

    const mau = p.mau;
    const khoiMau = mau && (
        <details className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-bold [&::-webkit-details-marker]:hidden">
                <ChevronDown size={20} aria-hidden="true" className="transition-transform duration-200 group-open:rotate-180" />
                {t('tuChamDe.baiMau')}
            </summary>
            <p lang="de" className={`${KHUNG_BAI} border-success-ink bg-gp-meo-nen`}>
                {mau}
            </p>
        </details>
    );
    if (!bai) {
        return (
            <div className="mt-3.5 grid gap-3.5">
                {loi ? <p role="alert">{t('thi.kq.loiNhanXet')}</p> : <DangTai />}
                {khoiMau}
            </div>
        );
    }

    const laViet = !('transcript' in bai);
    const chu = 'transcript' in bai ? bai.transcript : bai.text;
    const muc: MucAi[] =
        'transcript' in bai && !bai.criteria
            ? (
                  [
                      [t('thi.kq.phatAm'), bai.scores.pron],
                      [t('thi.kq.troiChay'), bai.scores.fluency],
                      [t('thi.kq.tuVung'), bai.scores.vocab],
                      [t('thi.kq.nguPhap'), bai.scores.grammar],
                  ] as [string, number | null][]
              ).flatMap(([ten, x]) => (x === null ? [] : [{ ten, pc: x }]))
            : (bai.criteria ?? []).map((c) => ({ ten: c.name, pc: c.max > 0 ? Math.round((c.score * 100) / c.max) : 0, de: true }));
    const sua = bai.errors[0];
    const meo = bai.tips[0];

    return (
        <div data-xem-ai className="mt-3.5 grid gap-3.5">
            <div>
                <h3 className={`${NHAN_O} mb-2`}>{laViet ? t('thi.cham.baiCuaBan') : t('thi.noi.ngheDuoc')}</h3>
                <p lang="de" className={`${KHUNG_BAI} border-line`}>
                    {chu}
                </p>
            </div>
            {muc.length > 0 && (
                <ul className="grid gap-2">
                    {muc.map((m) => (
                        <li key={m.ten} className="grid grid-cols-[minmax(5.4rem,auto)_minmax(0,1fr)_1.8rem] items-center gap-2.5 text-label font-semibold">
                            <span lang={m.de ? 'de' : undefined}>{m.ten}</span>
                            <span aria-hidden="true" className="block h-2 overflow-hidden rounded-[3px] bg-sunken">
                                <i className="block h-full rounded-[3px] bg-nhan-strong" style={{ width: `${Math.max(0, Math.min(100, m.pc))}%` }} />
                            </span>
                            <em className="text-right font-bold tabular-nums not-italic">{so(m.pc)}</em>
                        </li>
                    ))}
                </ul>
            )}
            {(sua || meo) && (
                <p className="grid grid-cols-[20px_minmax(0,1fr)] gap-2.5 rounded-[10px] bg-gp-chu-y-nen px-3 py-2.5 text-[0.9375rem] font-semibold text-gp-chu-y">
                    <TriangleAlert size={20} aria-hidden="true" className="mt-px" />
                    {sua ? (
                        <span>
                            <span lang="de">
                                <s className="font-normal">{sua.wrong}</s>
                                {' → '}
                                {sua.right}
                            </span>
                            {sua.why && <span className="block font-normal">{sua.why}</span>}
                        </span>
                    ) : (
                        <span>{meo}</span>
                    )}
                </p>
            )}
            {khoiMau}
            <Link to={p.skill === 'write' ? `/viet/${p.contentId}` : `/noi/${p.contentId}`} className="inline-flex min-h-11 w-fit items-center text-label font-semibold underline underline-offset-[3px]">
                {t('thi.kq.xemDu')}
            </Link>
        </div>
    );
}
