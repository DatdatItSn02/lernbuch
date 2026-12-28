import { ArrowRight, Check, ChevronLeft, ChevronRight, Table2 } from 'lucide-react';
import { useId, useRef } from 'react';
import { Link, useParams } from 'react-router';
import { BiaLon } from '../../components/chuDe/BiaLon';
import { KhungXuong, Xuong } from '../../components/KhungXuong';
import { NutDinh } from '../../components/NutDinh';
import { LoiTai } from '../../components/TaiNoiDung';
import { ThanhDoan } from '../../components/ThanhDoan';
import { TranNgang } from '../../components/TranNgang';
import { biaChuong } from '../../lib/bia';
import { gomBuoc, maCuoi, nhomPhan, phanDangHoc, soChuong, tenPhu, trangThaiPhan, type ChuongChiTiet } from '../../lib/khoaHoc';
import { TEN_CAP } from '../../lib/noiDung';
import { duongOnSai, tenBuoc, tongKetQua, trangThaiTuKiem } from '../../lib/hocBai';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { ngonNgu, so, t, type Khoa } from '../../i18n';
import { KhongThay } from '../KhongThay';
import { LE } from './KhoaHoc';
import { NutLink } from '../luyenTap/chung';

export const MA_CHUONG = /^K\d{2,3}$/;

type Phan = ChuongChiTiet['data']['sections'][number];

const NUT_CHINH = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-nhan px-5 font-bold text-on-nhan hover:bg-nhan-strong';

/**
 * Một chương (đợt 27, người dùng 23/12; đầu trang làm lại 28/12 vì còn nhiều chỗ trống): ảnh của chương, tên chương với tiến độ và nút
 * học tiếp, các điểm ngữ pháp; trên máy tính ba phần cao bằng nhau, thẳng mép trên và mép dưới; bên dưới bốn chặng nhỏ của chương, mỗi bài một dòng, bài đang học có dãy bước.
 */
export function ChuongKhoaHoc() {
    const { chuong = '' } = useParams();
    if (!MA_CHUONG.test(chuong)) return <KhongThay />;
    return <TaiChuong key={chuong} ma={chuong} />;
}

function TaiChuong({ ma }: { ma: string }) {
    const uid = useId();
    const nutTiep = useRef<HTMLAnchorElement>(null);
    const { duLieu, loi, taiLai } = useApi<ChuongChiTiet>(`/khoa-hoc/${ma}`);
    const c = duLieu?.data;
    useTitle(c ? `${t('khoaHoc.chuongSo', { n: soChuong(c.code) })} · ${c.title_de}` : t('khoaHoc.tieuDe'));

    if (!c || !duLieu) {
        if (loi?.trangThai === 404) return <KhongThay />;
        return loi ? (
            <div className={`${LE} py-6`}>
                <LoiTai loi={loi} taiLai={taiLai} />
            </div>
        ) : (
            <DangTaiChuong />
        );
    }

    const xong = new Set(duLieu.meta.done);
    const tt = trangThaiPhan(c.sections, xong);
    const dang = phanDangHoc(c.sections, xong);
    // Một "bài" là một phần có nội dung để làm (Überblick chỉ có lời dẫn thì không tính), như dòng "bài 3 trên 8" ở Hôm nay
    const bai = c.sections.filter((p) => p.blocks.length > 0);
    const baiXong = bai.map((p) => tt[p.code] === 'xong');
    const iDang = bai.findIndex((p) => p.code === dang);
    const phanDang = bai[iDang];
    const hetChuong = bai.length > 0 && dang === null;
    const after = duLieu.meta.after ?? null;
    const cap = TEN_CAP[c.level] ?? String(c.level);
    const phu = tenPhu(c, ngonNgu());
    const sets = duLieu.meta.sets;
    const kqChuong = tongKetQua(sets);
    const nhom = ([1, 2, 3, 4] as const).map((n) => ({ n, ds: c.sections.filter((p) => nhomPhan(p.kind) === n) })).filter((g) => g.ds.length > 0);
    const duongHoc = (p: Phan) => `/khoa-hoc/${c.code}/${maCuoi(p.code)}/hoc`;

    const tiep = phanDang
        ? { to: duongHoc(phanDang), chu: t(baiXong.some(Boolean) || xong.size > 0 ? 'khoaHoc.hocTiepBai' : 'khoaHoc.batDauBai', { n: so(iDang + 1) }) }
        : hetChuong && after
          ? { to: `/khoa-hoc/${after.code}`, chu: t('khoaHoc.sangChuong', { n: so(soChuong(after.code)) }) }
          : null;

    return (
        <div data-chuong>
            <TranNgang aria-label={t('khoaHoc.chuongSo', { n: so(soChuong(c.code)) })} className="bg-box pt-1.5 pb-5 text-on-box md:pt-3 md:pb-7">
                <Link to={`/khoa-hoc?cap=${cap}`} className="-ml-1.5 inline-flex min-h-11 items-center gap-0.5 pr-2 text-label font-semibold text-nhan">
                    <ChevronLeft size={20} aria-hidden="true" />
                    {t('khoaHoc.veChangNgan', { cap })}
                </Link>
                <div className={`mt-1 grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 gap-y-4 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-x-6 ${c.grammar.length > 0 ? 'lg:grid-cols-[17rem_minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-x-7' : 'lg:grid-cols-[17rem_minmax(0,1fr)]'}`}>
                    <div className="relative min-h-26 overflow-hidden rounded-md md:min-h-52 md:rounded-lg">
                        <BiaLon b={biaChuong(c.code)} nhan={so(soChuong(c.code))} sizes="(min-width: 64rem) 17rem, 13rem" uuTien />
                        <span aria-hidden="true" className="absolute top-2 left-2 grid h-8 min-w-8 place-items-center rounded-[9px] bg-nhan px-1.5 font-display font-extrabold text-on-nhan tabular-nums md:top-3 md:left-3 md:h-9 md:min-w-9 md:text-title">
                            {so(soChuong(c.code))}
                        </span>
                    </div>
                    {/* Điện thoại: tên cạnh ảnh, tiến độ và nút xuống hàng dưới hết bề ngang */}
                    <div className="contents md:flex md:min-w-0 md:flex-col md:items-start">
                        <div className="min-w-0 self-center md:self-auto">
                            <h1 lang="de" className="text-headline leading-tight font-bold break-words hyphens-auto md:text-[calc(2rem*var(--type-scale))]">
                                {c.title_de}
                            </h1>
                            {phu && <p className="mt-1 leading-snug text-on-box-2 md:mt-1.5">{phu}</p>}
                        </div>
                        <div className="col-span-2 md:mt-auto md:w-full md:pt-5">
                            {bai.length > 0 && (
                                <div className="flex w-full items-center gap-2.5 text-label font-bold text-on-box-2">
                                    <ThanhDoan
                                        xong={baiXong}
                                        dang={iDang}
                                        nen="toi"
                                        nhan={t('khoaHoc.xongBai', { x: so(baiXong.filter(Boolean).length), n: so(bai.length) })}
                                        className="flex-1"
                                    />
                                    <span aria-hidden="true" className="whitespace-nowrap tabular-nums">
                                        {t('khoaHoc.baiXong', { x: so(baiXong.filter(Boolean).length), n: so(bai.length) })}
                                    </span>
                                </div>
                            )}
                            {(tiep || hetChuong) && (
                                <div className="mt-3.5 flex flex-wrap gap-2.5">
                                    {tiep && (
                                        <Link ref={nutTiep} to={tiep.to} className={`${NUT_CHINH} flex-1 whitespace-nowrap`}>
                                            {tiep.chu}
                                            <ArrowRight size={20} aria-hidden="true" />
                                        </Link>
                                    )}
                                    {hetChuong && (
                                        <Link to={duongHoc(bai[0])} className="inline-flex min-h-12 flex-1 items-center justify-center rounded-md border-[1.5px] border-on-box/40 px-5 font-bold whitespace-nowrap text-on-box hover:bg-box-2">
                                            {t('khoaHoc.onChuong')}
                                        </Link>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                    {c.grammar.length > 0 && <ONguPhap ds={c.grammar} />}
                </div>
            </TranNgang>

            {/* Máy tính: hai cột, đọc hết cột trái (khởi động, học) rồi sang cột phải (luyện, kiểm tra) */}
            <div className={`${LE} grid items-start gap-6 pt-6 pb-10 lg:grid-cols-2`}>
                {[nhom.filter((g) => g.n <= 2), nhom.filter((g) => g.n > 2)].map(
                    (cot, k) =>
                        cot.length > 0 && (
                            <div key={k} className="grid gap-6">
                                {cot.map((g) => {
                                    const het = g.ds.every((p) => tt[p.code] === 'xong');
                                    return (
                                        <section key={g.n} aria-labelledby={`${uid}-n${g.n}`} data-nhom={g.n}>
                                            <h2 id={`${uid}-n${g.n}`} className="flex items-center gap-2.5 text-title font-bold">
                                                <span aria-hidden="true" className={`grid size-7 place-items-center rounded-[8px] text-label ${het ? 'bg-gp-meo-nen text-success-ink' : 'bg-ink text-paper'}`}>
                                                    {het ? <Check size={17} strokeWidth={3} /> : g.n}
                                                </span>
                                                {t(`khoaHoc.nhomPhanNgan.${g.n}` as Khoa)}
                                                {het && <span className="sr-only">, {t('khoaHoc.daXong')}</span>}
                                            </h2>
                                            <ul className="mt-2.5 grid gap-2.5">
                                                {g.ds.map((p) => (
                                                    <li key={p.code} aria-current={p.code === dang ? 'step' : undefined}>
                                                        <DongBai p={p} to={duongHoc(p)} dang={p.code === dang} xong={tt[p.code] === 'xong'} da={xong} diem={nhanTuKiem(p, sets)} />
                                                    </li>
                                                ))}
                                            </ul>
                                        </section>
                                    );
                                })}
                            </div>
                        ),
                )}
            </div>

            {kqChuong.wrong > 0 && (
                <div className={`${LE} pb-8`}>
                    <NutLink to={duongOnSai(kqChuong.slugSai, `/khoa-hoc/${c.code}`)}>{t('hocBai.onSaiChuong', { k: so(kqChuong.wrong) })}</NutLink>
                </div>
            )}

            {(c.prev || c.next) && (
                <nav aria-label={t('khoaHoc.tieuDe')} className={`${LE} flex justify-between gap-2.5 pb-10`}>
                    {c.prev && (
                        <NutLink to={`/khoa-hoc/${c.prev}`}>
                            <ChevronLeft size={18} aria-hidden="true" />
                            {t('khoaHoc.chuongSo', { n: so(soChuong(c.prev)) })}
                        </NutLink>
                    )}
                    {c.next && (
                        <NutLink to={`/khoa-hoc/${c.next}`} className="ml-auto">
                            {t('khoaHoc.chuongSo', { n: so(soChuong(c.next)) })}
                            <ChevronRight size={18} aria-hidden="true" />
                        </NutLink>
                    )}
                </nav>
            )}

            {tiep && (
                <NutDinh goc={nutTiep}>
                    <Link to={tiep.to} tabIndex={-1} className={`${NUT_CHINH} w-full`}>
                        {tiep.chu}
                        <ArrowRight size={20} aria-hidden="true" />
                    </Link>
                </NutDinh>
            )}
        </div>
    );
}

/** Các điểm ngữ pháp của chương, mỗi điểm một dòng (trước là một câu dài nối bằng dấu phẩy). */
function ONguPhap({ ds }: { ds: string[] }) {
    return (
        <section aria-labelledby="ch-np" className="col-span-2 border-t border-on-box/15 pt-3.5 lg:col-span-1 lg:rounded-lg lg:border-0 lg:bg-box-2 lg:px-5 lg:py-4">
            <h2 id="ch-np" className="flex items-center gap-2 font-bold text-nhan">
                <Table2 size={18} aria-hidden="true" className="shrink-0" />
                {t('khoaHoc.nguPhapO')}
            </h2>
            <ul lang="de" className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-2 md:grid-cols-3 lg:grid-cols-2">
                {ds.map((x) => (
                    <li key={x} className="flex gap-2 text-label leading-snug font-semibold">
                        <i aria-hidden="true" className="mt-[0.42em] size-1.5 shrink-0 rounded-[2px] bg-nhan" />
                        <span className="min-w-0 break-words hyphens-auto">{x}</span>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** Lộ trình học đợt 3: điểm của bài tự kiểm ("Đạt 8/10"), chỉ có khi bài có mức đạt. */
function nhanTuKiem(p: Phan, sets: ChuongChiTiet['meta']['sets']): string | null {
    if (p.kind !== 'selftest') return null;
    const k = p.blocks.map((b) => sets?.[b.code]).find((x) => x?.need !== undefined);
    const tt = trangThaiTuKiem(k);
    if (!k || tt === 'khong') return null;
    const so2 = { x: so(k.correct), n: so(k.scored), need: so(k.need ?? 0) };
    return tt === 'dat' ? t('hocBai.datNgan', so2) : tt === 'chua-dat' ? t('hocBai.chuaDatNgan', so2) : t('hocBai.canDatNgan', so2);
}

const BUOC = { xong: 'bg-gp-meo-nen text-success-ink', dang: 'bg-ink text-paper', chua: 'bg-sunken text-ink-2' } as const;

/** Một bài của chương: cả dòng là link vào trình học. Bài đang học có viền đậm và dãy bước. */
function DongBai({ p, to, dang, xong, da, diem }: { p: Phan; to: string; dang: boolean; xong: boolean; da: Set<string>; diem: string | null }) {
    const buoc = dang ? gomBuoc(p.blocks, da) : [];
    const b = buoc.findIndex((x) => x.tt === 'dang');
    return (
        <Link
            to={to}
            className={`lb-hang block rounded-md border bg-sheet px-4 py-3 ${dang ? 'border-ink shadow-raised' : 'border-line hover:border-line-strong hover:bg-sunken'}`}
        >
            <span className="flex min-h-7 items-center gap-3">
                <span className="min-w-0 flex-1">
                    <span lang="de" className="block leading-snug font-bold">
                        {p.title_de}
                    </span>
                    {diem && <span className="mt-0.5 block text-label font-semibold text-ink-2">{diem}</span>}
                </span>
                {xong && <span className="sr-only">, {t('khoaHoc.daXong')}</span>}
                {xong ? (
                    <Check size={20} strokeWidth={3} aria-hidden="true" className="shrink-0 text-success-ink" />
                ) : dang ? (
                    <ArrowRight size={20} aria-hidden="true" className="shrink-0" />
                ) : (
                    <ChevronRight size={20} aria-hidden="true" className="shrink-0 text-line-strong" />
                )}
            </span>
            {buoc.length > 0 && (
                <>
                    <span className="sr-only">{t('khoaHoc.buocThu', { x: so(b + 1), n: so(buoc.length), ten: tenBuoc(buoc[b]?.kind ?? '') })}</span>
                    <span aria-hidden="true" className="mt-2 flex flex-wrap gap-1.5">
                        {buoc.map((x, k) => (
                            <span key={k} data-buoc={x.tt} className={`inline-flex min-h-6.5 items-center gap-1 rounded-sm px-2 text-label font-semibold whitespace-nowrap ${BUOC[x.tt]}`}>
                                {x.tt === 'xong' && <Check size={14} strokeWidth={3} />}
                                {tenBuoc(x.kind)}
                            </span>
                        ))}
                    </span>
                </>
            )}
        </Link>
    );
}

function DangTaiChuong() {
    return (
        <KhungXuong>
            <TranNgang className="bg-box pt-14 pb-7">
                <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-6 lg:grid-cols-[17rem_minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-7">
                    <Xuong className="h-26 rounded-md bg-box-2 md:h-52 md:rounded-lg" />
                    <div>
                        <Xuong className="h-8 w-40 max-w-full bg-box-2" />
                        <Xuong className="mt-2 h-4 w-28 bg-box-2" />
                    </div>
                    <Xuong className="h-32 rounded-lg bg-box-2 max-lg:col-span-2 lg:h-52" />
                </div>
            </TranNgang>
            <div className={`${LE} grid gap-3 pt-6 pb-10 lg:grid-cols-2`}>
                {[0, 1, 2, 3].map((i) => (
                    <Xuong key={i} className="h-14" />
                ))}
            </div>
        </KhungXuong>
    );
}
