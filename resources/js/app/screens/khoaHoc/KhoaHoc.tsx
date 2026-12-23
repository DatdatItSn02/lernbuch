import { ArrowRight, Check, ChevronDown, ChevronRight, Flag, FlagTriangleRight, Lock } from 'lucide-react';
import { useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useSearchParams } from 'react-router';
import { AnhBia } from '../../components/AnhBia';
import { KhungXuong, Xuong } from '../../components/KhungXuong';
import { NutCap, PhieuTrinhDo } from '../../components/PhieuTrinhDo';
import { LoiTai } from '../../components/TaiNoiDung';
import { ThanhDoan } from '../../components/ThanhDoan';
import { TranNgang } from '../../components/TranNgang';
import { biaChuong } from '../../lib/bia';
import { capMacDinh, chiaGiaiDoan, datTrinhDo, soChuong, trangThaiChuong, type ChuongTomTat, type DanhSachKhoaHoc, type GiaiDoan } from '../../lib/khoaHoc';
import { useTaiKhoan } from '../../state/taiKhoan';
import { TEN_CAP } from '../../lib/noiDung';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t, type Khoa } from '../../i18n';
import { NutLink } from '../luyenTap/chung';
import { ChonTrinhDo } from './ChonTrinhDo';

export const LE = 'px-5 md:px-8';
export const LINK_VE = 'inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink';

const tenCap = (l: number) => TEN_CAP[l] ?? String(l);
const lenDau = () => window.scrollTo({ top: 0 });

/**
 * Lộ trình học (đợt 27, người dùng 23/12): mở thẳng chặng đang học, không còn dãy A1 … C2 (nút Đổi mở phiếu), không còn chữ nhỏ tả
 * số chương, số giờ. Giai đoạn đang học mở sẵn, mỗi chương một dòng: ảnh, số, tên tiếng Đức, trạng thái; giai đoạn khác gập lại
 * thành dãy ảnh nhỏ. Cuối chặng là dòng Về đích có nút mũi tên sang chặng kế.
 */
export function KhoaHoc() {
    useTitle(t('khoaHoc.tieuDeLoTrinh'));
    const uid = useId();
    const { toi } = useTaiKhoan();
    const khach = toi?.guest === true;
    const [params, setParams] = useSearchParams();
    const { duLieu, loi, taiLai } = useApi<DanhSachKhoaHoc>('/khoa-hoc');
    const [moPhieu, datMoPhieu] = useState(false);
    const [doiCap, datDoiCap] = useState<'yen' | 'dang' | 'loi'>('yen');
    const nut = useRef<HTMLButtonElement>(null);

    const meta = duLieu?.meta;
    const chapters = useMemo(() => duLieu?.data.chapters ?? [], [duLieu]);
    const next = meta?.next ?? null;
    // Chặng của người học; ?cap= chỉ để xem chặng khác, không lưu (giá trị lạ rơi về chặng của người học)
    const capMinh = meta ? capMacDinh(meta, chapters) : null;
    const capSo = (meta?.levels ?? []).find((l) => tenCap(l) === params.get('cap')) ?? capMinh;

    const khoaCap = useMemo(() => {
        const ra = new Set<number>();
        for (const l of meta?.levels ?? []) {
            const ds = chapters.filter((c) => c.level === l);
            if (ds.length > 0 && ds.every((c) => c.locked)) ra.add(l);
        }
        return ra;
    }, [chapters, meta]);

    const cuaChang = useMemo(() => chapters.filter((c) => c.level === capSo), [chapters, capSo]);
    const giaiDoan = useMemo(() => chiaGiaiDoan(cuaChang), [cuaChang]);

    if (!duLieu || !meta) {
        return loi ? (
            <div className={`${LE} pt-6`}>
                <h1 className="sr-only">{t('khoaHoc.tieuDeLoTrinh')}</h1>
                <LoiTai loi={loi} taiLai={taiLai} />
            </div>
        ) : (
            <DangTaiLoTrinh />
        );
    }
    if (chapters.length === 0 || capSo === null) {
        return (
            <div className={`${LE} pt-6 pb-10`}>
                <h1 className="text-headline font-bold">{t('khoaHoc.tieuDeLoTrinh')}</h1>
                <p className="mt-2 text-ink-2">{t('khoaHoc.chuaCo')}</p>
            </div>
        );
    }

    const veChangMinh = () => setParams({}, { replace: true });
    const xemChang = (l: number) => {
        datDoiCap('yen');
        if (l === capMinh) veChangMinh();
        else setParams({ cap: tenCap(l) }, { replace: true });
        lenDau();
    };

    // Người mới: chưa chọn trình độ, chưa học gì: chỉ hỏi trình độ
    if (!khach && meta.level === null && Object.keys(meta.done).length === 0) {
        return (
            <div className={`${LE} pt-6 pb-10 md:pt-2`}>
                <h1 className="sr-only">{t('khoaHoc.tieuDeLoTrinh')}</h1>
                <ChonTrinhDo
                    cac={meta.levels}
                    khoaCap={khoaCap}
                    onXong={() => {
                        veChangMinh();
                        taiLai();
                    }}
                />
            </div>
        );
    }

    /** Lưu chặng đang xem làm trình độ của mình rồi tải lại (Học tiếp chuyển sang chặng đó). */
    const hocTuDay = async () => {
        datDoiCap('dang');
        try {
            await datTrinhDo(capSo);
            datDoiCap('yen');
            veChangMinh();
            taiLai();
        } catch {
            datDoiCap('loi');
        }
    };

    const tuCap = meta.level !== null ? chapters.filter((c) => c.level >= (meta.level ?? 0)) : [];
    const biKhoa = !next && meta.level !== null && tuCap.length > 0 && tuCap.every((c) => c.locked);
    const capMo = chapters.find((c) => !c.locked)?.level;
    const capKe = meta.levels[meta.levels.indexOf(capSo) + 1];
    const tt = (c: ChuongTomTat) => trangThaiChuong(c, Math.min(meta.done[c.code] ?? 0, c.blocks), next);
    const giaiDoanMo = Math.max(0, next ? giaiDoan.findIndex((g) => g.ds.some((c) => c.code === next.chapter)) : 0);
    const xongChang = cuaChang.map((c) => tt(c) === 'xong');

    return (
        <div data-lo-trinh>
            <TranNgang aria-label={t('khoaHoc.tieuDeLoTrinh')} className="bg-box py-4.5 text-on-box md:py-6">
                <div className="flex items-center justify-between gap-3">
                    <h1 className="text-headline leading-tight font-bold md:text-[calc(2.1rem*var(--type-scale))]">
                        {tenCap(capSo)} · {t(`khoaHoc.capTen.${capSo}` as Khoa)}
                    </h1>
                    <NutCap ref={nut} toi onClick={() => datMoPhieu(true)} aria-label={t('khoaHoc.doiChangXem')}>
                        {t('khoaHoc.doi')}
                    </NutCap>
                </div>
                {capMinh !== null && capSo !== capMinh && (
                    <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
                        <button type="button" onClick={() => xemChang(capMinh)} className="min-h-11 text-label font-semibold text-nhan underline underline-offset-3">
                            {t('khoaHoc.veChangMinh', { cap: tenCap(capMinh) })}
                        </button>
                        {!khach && !khoaCap.has(capSo) && (
                            <button
                                type="button"
                                disabled={doiCap === 'dang'}
                                onClick={() => void hocTuDay()}
                                className="inline-flex min-h-11 items-center gap-2 rounded-md bg-nhan px-4 font-bold text-on-nhan hover:bg-nhan-strong disabled:opacity-60"
                            >
                                {t('khoaHoc.hocTuChang', { cap: tenCap(capSo) })}
                                <ArrowRight size={18} aria-hidden="true" />
                            </button>
                        )}
                        {doiCap === 'loi' && (
                            <p role="alert" className="basis-full text-label font-semibold">
                                {t('khoaHoc.khongLuuDuoc')}
                            </p>
                        )}
                    </div>
                )}
                <ThanhDoan
                    xong={xongChang}
                    dang={next ? cuaChang.findIndex((c) => c.code === next.chapter) : undefined}
                    nen="toi"
                    nhan={t('khoaHoc.xongChuong', { x: so(xongChang.filter(Boolean).length), n: so(cuaChang.length) })}
                    className="mt-3.5"
                />
            </TranNgang>

            <div className={`${LE} lb-doi grid gap-4 pt-5 pb-10`} key={capSo}>
                {biKhoa && (
                    <div className="rounded-lg border border-line bg-sheet p-4.5 shadow-sheet md:p-6">
                        <p className="font-semibold">{t('khoaHoc.capBiKhoa', { cap: tenCap(meta.level ?? 0) })}</p>
                        <div className="mt-3 flex flex-wrap gap-2">
                            <NutLink chinh to="/goi">
                                {t('goi.xemChiTiet')}
                            </NutLink>
                            {capMo !== undefined && <NutLink to={`/khoa-hoc?cap=${tenCap(capMo)}`}>{t('khoaHoc.xemChuongMo')}</NutLink>}
                        </div>
                    </div>
                )}
                {!next && !biKhoa && Object.keys(meta.done).length > 0 && <p className="font-semibold">{t('khoaHoc.hocHet')}</p>}

                {giaiDoan.map((g, gi) => (
                    <KhoiGiaiDoan key={g.ten ?? gi} id={`${uid}-gd${gi}`} thu={gi + 1} g={g} mo={gi === giaiDoanMo} moc={gi < giaiDoan.length - 1} next={next} tt={tt} done={meta.done} />
                ))}

                <VeDich cap={tenCap(capSo)} ke={capKe !== undefined ? tenCap(capKe) : null} khoa={capKe !== undefined && khoaCap.has(capKe)} />
            </div>

            {moPhieu && (
                <PhieuTrinhDo
                    tieuDe={t('khoaHoc.xemChang')}
                    cac={meta.levels.map((l) => ({
                        cap: l,
                        khoa: khoaCap.has(l),
                        phu:
                            l === capMinh
                                ? t('khoaHoc.dangHocCap')
                                : khoaCap.has(l)
                                  ? 'Premium'
                                  : t('khoaHoc.nChuong', { n: chapters.filter((c) => c.level === l).length }),
                    }))}
                    chon={capSo}
                    onChon={xemChang}
                    onDong={() => datMoPhieu(false)}
                    nut={nut}
                >
                    {/* Lộ trình học đợt 4: khách không lưu trình độ nhưng làm được bài kiểm tra */}
                    <h3 className="mt-5 text-label font-semibold text-ink-2">{t('khoaHoc.chuaChac')}</h3>
                    <Link to="/khoa-hoc/xep-trinh-do" className="lb-hang -mx-2 mt-1 flex min-h-12 items-center justify-between gap-3 rounded-md px-2 font-bold hover:bg-sunken">
                        {t('khoaHoc.lamBaiXep')}
                        <ArrowRight size={20} aria-hidden="true" className="shrink-0 text-ink-2" />
                    </Link>
                </PhieuTrinhDo>
            )}
        </div>
    );
}

/** Một giai đoạn (nửa cấp). mo: giai đoạn đang học, luôn mở; còn lại là khối gập có dãy ảnh nhỏ của các chương. */
function KhoiGiaiDoan({
    id,
    thu,
    g,
    mo,
    moc,
    next,
    tt,
    done,
}: {
    id: string;
    thu: number;
    g: GiaiDoan;
    mo: boolean;
    moc: boolean;
    next: DanhSachKhoaHoc['meta']['next'];
    tt: (c: ChuongTomTat) => 'xong' | 'dang' | 'chua';
    done: Record<string, number>;
}) {
    const xong = g.ds.map((c) => tt(c) === 'xong');
    const khung = 'overflow-hidden rounded-lg border border-line bg-sheet shadow-sheet';
    const ten = (
        <h2 id={id} className="flex items-center gap-2.5 text-title font-bold whitespace-nowrap">
            {t('khoaHoc.giaiDoanSo', { n: so(thu) })}
            {g.ten && <span className="rounded-sm bg-sunken px-2 py-0.5 font-body text-label font-semibold">{g.ten}</span>}
        </h2>
    );
    const thanh = (
        <ThanhDoan
            xong={xong}
            dang={next ? g.ds.findIndex((c) => c.code === next.chapter) : undefined}
            nhan={t('khoaHoc.xongChuong', { x: so(xong.filter(Boolean).length), n: so(g.ds.length) })}
            className="ml-auto max-w-36 flex-1"
        />
    );
    const hang = Math.ceil(g.ds.length / 2);
    // Giai đoạn chưa chương nào có ảnh bìa: ô bìa đã ghi số chương nên không ghi số lần nữa
    const coAnh = g.ds.some((c) => biaChuong(c.code) !== null);
    const ds = (
        <ol aria-labelledby={id} className="lg:grid lg:grid-flow-col lg:grid-cols-2 lg:grid-rows-[repeat(var(--hang),auto)]" style={{ '--hang': hang } as CSSProperties}>
            {g.ds.map((c, i) => (
                <DongChuong key={c.code} c={c} coSo={coAnh} tt={tt(c)} next={next?.chapter === c.code ? next : null} da={done[c.code] ?? 0} className={i < hang && g.ds.length > 1 ? 'lg:border-r' : ''} />
            ))}
        </ol>
    );
    const LOP_DAU = 'flex min-h-15 items-center gap-3 px-4 py-2 md:px-6';
    return (
        <>
            {mo ? (
                <section aria-labelledby={id} className={khung}>
                    <header className={LOP_DAU}>
                        {ten}
                        {thanh}
                    </header>
                    {ds}
                </section>
            ) : (
                <details className={`group ${khung}`}>
                    <summary className={`${LOP_DAU} cursor-pointer list-none hover:bg-sunken`}>
                        {ten}
                        <span aria-hidden="true" className="ml-auto flex gap-1 group-open:hidden">
                            {g.ds.map((c, i) => (
                                <AnhBia key={c.code} b={biaChuong(c.code)} chu={null} className={`size-7.5 rounded-sm ${i > 3 ? 'hidden md:block' : i > 2 ? 'max-[24rem]:hidden' : i > 0 ? 'max-[22rem]:hidden' : ''}`} />
                            ))}
                        </span>
                        <span className="ml-auto hidden flex-1 group-open:flex">{thanh}</span>
                        <ChevronDown size={20} aria-hidden="true" className="shrink-0 text-ink-2 transition-transform duration-200 group-open:rotate-180" />
                    </summary>
                    {ds}
                </details>
            )}
            {moc && (
                <p className="flex items-center gap-2.5 text-label font-bold text-ink-2 before:flex-1 before:border-t-2 before:border-dashed before:border-line-strong/50 after:flex-1 after:border-t-2 after:border-dashed after:border-line-strong/50">
                    <Flag size={18} aria-hidden="true" className="text-pen" />
                    {t('khoaHoc.mocNgan', { ten: g.ten ?? so(thu) })}
                </p>
            )}
        </>
    );
}

/** Một chương trên lộ trình. Cả dòng mở trang chương; dòng đang học có thêm nút Học tiếp vào thẳng bài. */
function DongChuong({
    c,
    coSo,
    tt,
    next,
    da,
    className,
}: {
    c: ChuongTomTat;
    coSo: boolean;
    tt: 'xong' | 'dang' | 'chua';
    next: DanhSachKhoaHoc['meta']['next'];
    da: number;
    className: string;
}) {
    const n = soChuong(c.code);
    const chu = c.locked ? t('goi.khoa') : tt === 'xong' ? t('khoaHoc.daXong') : tt === 'dang' ? t('khoaHoc.dangHocCap') : null;
    return (
        <li aria-current={next ? 'step' : undefined} className={`relative flex items-center gap-x-3 border-t border-line px-4 py-2 md:gap-x-4 md:px-6 ${next ? 'flex-wrap bg-tim-tint sm:flex-nowrap' : 'hover:bg-sunken'} ${className}`}>
            <AnhBia b={biaChuong(c.code)} chu={n} className={`size-14 rounded-[10px] lg:size-16 ${c.locked ? 'opacity-60' : ''}`} />
            {coSo && (
                <span aria-hidden="true" className={`w-[1.6em] text-right font-display font-bold tabular-nums ${next ? 'text-ink' : 'text-ink-2'}`}>
                    {so(n)}
                </span>
            )}
            {/* after: phủ cả dòng để bấm chỗ nào cũng mở chương */}
            <Link to={`/khoa-hoc/${c.code}`} className="lb-yen min-w-0 flex-1 basis-32 font-display leading-tight font-bold after:absolute after:inset-0 after:content-['']">
                <span className="sr-only">{t('khoaHoc.chuongSo', { n: so(n) })}:</span>{' '}
                <span lang="de" className="text-[calc(1.0625rem*var(--type-scale))]">
                    {c.title_de}
                </span>
                {chu && <span className="sr-only">, {chu}</span>}
            </Link>
            {next ? (
                <Link
                    to={`/khoa-hoc/${next.chapter}/${next.section}/hoc`}
                    // Điện thoại: nút xuống dòng dưới, thẳng với tên chương, để tên dài không bị ép còn vài chữ
                    className={`relative z-[1] my-1.5 inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md bg-nhan px-4 font-bold text-on-nhan hover:bg-nhan-strong sm:my-0 sm:ml-0 ${coSo ? 'ml-[calc(5rem+1.6em)]' : 'ml-[4.25rem]'}`}
                >
                    {t('khoaHoc.hocTiep')}
                    <ArrowRight size={18} aria-hidden="true" />
                </Link>
            ) : c.locked ? (
                <Lock size={18} aria-hidden="true" className="shrink-0 text-ink-2" />
            ) : tt === 'xong' ? (
                <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-gp-meo-nen text-success-ink">
                    <Check size={16} strokeWidth={3} />
                </span>
            ) : (
                <span aria-hidden="true" className="flex shrink-0 items-center gap-2">
                    {tt === 'dang' && (
                        <span className="h-1.5 w-10 overflow-hidden rounded-sm bg-line">
                            <span className="block h-full bg-nhan-strong" style={{ width: `${Math.round((da / Math.max(1, c.blocks)) * 100)}%` }} />
                        </span>
                    )}
                    <ChevronRight size={20} className="text-line-strong" />
                </span>
            )}
        </li>
    );
}

/** Cuối chặng: cờ, "Về đích A1" và nút mũi tên sang chặng kế (cần gói thì ổ khoá, tới màn Gói); chặng cuối không có nút. */
function VeDich({ cap, ke, khoa }: { cap: string; ke: string | null; khoa: boolean }) {
    const lop = 'grid min-h-19 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3.5 rounded-lg border-2 border-dashed border-line-strong py-3 pr-3 pl-4';
    const than = (
        <>
            <span aria-hidden="true" className="grid size-11 place-items-center rounded-md bg-sunken text-pen">
                <FlagTriangleRight size={24} />
            </span>
            <b className="font-display text-title font-bold">{t('khoaHoc.veDichChang', { cap })}</b>
        </>
    );
    if (ke === null) return <p className={lop}>{than}</p>;
    return (
        <Link to={khoa ? '/goi' : `/khoa-hoc?cap=${ke}`} onClick={khoa ? undefined : lenDau} className={`group ${lop} hover:border-ink hover:bg-tim-tint`}>
            {than}
            <span className="inline-flex min-h-13 items-center gap-2 rounded-md bg-ink px-4 font-display text-title font-bold text-paper transition-[translate] duration-200 group-hover:translate-x-0.5">
                <span className="sr-only">, {t(khoa ? 'khoaHoc.changCanGoi' : 'khoaHoc.sangChang', { cap: ke })}</span>
                <span aria-hidden="true">{ke}</span>
                {khoa ? <Lock size={20} aria-hidden="true" /> : <ArrowRight size={22} aria-hidden="true" />}
            </span>
        </Link>
    );
}

function DangTaiLoTrinh() {
    return (
        <KhungXuong>
            <TranNgang className="bg-box py-6">
                <Xuong className="h-8 w-64 bg-box-2" />
                <Xuong className="mt-4 h-1.5 w-full bg-box-2" />
            </TranNgang>
            <div className={`${LE} pt-5 pb-10`}>
                <div className="rounded-lg border border-line bg-sheet p-4 md:px-6">
                    <Xuong className="h-7 w-44" />
                    <div className="mt-4 grid gap-4 lg:grid-cols-2">
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                            <span key={i} className="flex items-center gap-4">
                                <Xuong className="size-14" />
                                <Xuong className="h-5 w-40" />
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </KhungXuong>
    );
}
