import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Table2 } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { BiaLon } from '../../components/chuDe/BiaLon';
import { KhungXuong, Xuong } from '../../components/KhungXuong';
import { NutDinh } from '../../components/NutDinh';
import { LoiTai } from '../../components/TaiNoiDung';
import { ThanhDoan } from '../../components/ThanhDoan';
import { biaChuong } from '../../lib/bia';
import { gomBuoc, maCuoi, nhomPhan, phanDangHoc, soChuong, tenPhu, trangThaiPhan, type ChuongChiTiet } from '../../lib/khoaHoc';
import { TEN_CAP } from '../../lib/noiDung';
import { duongOnSai, tenBuoc, tongKetQua, trangThaiTuKiem } from '../../lib/hocBai';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { ngonNgu, so, t, type Khoa } from '../../i18n';
import { KhongThay } from '../KhongThay';
import { LE, MOT_COT } from './KhoaHoc';
import { NutLink } from '../luyenTap/chung';

export const MA_CHUONG = /^K\d{2,3}$/;

type Phan = ChuongChiTiet['data']['sections'][number];

const NUT_CHINH = 'inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-nhan px-5 font-bold text-on-nhan hover:bg-nhan-strong';
const NUT_CHUONG = 'inline-flex min-h-11 items-center gap-1.5 font-bold hover:text-pen';

/**
 * Một chương (đợt 27, người dùng 23/12; đầu trang làm lại 28/12 vì còn nhiều chỗ trống): ảnh của chương, tên chương với tiến độ và nút
 * học tiếp; bên dưới là một cột dọc: ngữ pháp, rồi bốn chặng nhỏ của chương, mỗi phần gập lại được (30/12). Bài đang học có dãy bước.
 */
export function ChuongKhoaHoc() {
    const { chuong = '' } = useParams();
    if (!MA_CHUONG.test(chuong)) return <KhongThay />;
    return <TaiChuong key={chuong} ma={chuong} />;
}

function TaiChuong({ ma }: { ma: string }) {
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
    // Phần đang học mở sẵn, các phần khác gập lại; học hết chương thì mở phần Học để ôn
    const nhomMo = nhom.find((g) => g.ds.some((p) => p.code === dang))?.n ?? 2;
    const duongHoc = (p: Phan) => `/khoa-hoc/${c.code}/${maCuoi(p.code)}/hoc`;

    const tiep = phanDang
        ? { to: duongHoc(phanDang), chu: t(baiXong.some(Boolean) || xong.size > 0 ? 'khoaHoc.hocTiepBai' : 'khoaHoc.batDauBai', { n: so(iDang + 1) }) }
        : hetChuong && after
          ? { to: `/khoa-hoc/${after.code}`, chu: t('khoaHoc.sangChuong', { n: so(soChuong(after.code)) }) }
          : null;

    return (
        <div data-chuong>
            <section aria-label={t('khoaHoc.chuongSo', { n: so(soChuong(c.code)) })} className={`${LE} ${MOT_COT} pt-1.5 md:pt-0`}>
                <Link to={`/khoa-hoc?cap=${cap}`} className="-ml-1.5 inline-flex min-h-11 items-center gap-0.5 pr-2 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={20} aria-hidden="true" />
                    {t('khoaHoc.veChangNgan', { cap })}
                </Link>
                <div className="mt-1 grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-4 gap-y-4 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-x-6">
                    <div className="relative min-h-26 overflow-hidden rounded-md md:min-h-44 md:rounded-lg">
                        <BiaLon b={biaChuong(c.code)} nhan={so(soChuong(c.code))} sizes="(min-width: 64rem) 17rem, 13rem" uuTien />
                    </div>
                    {/* Điện thoại: tên cạnh ảnh, tiến độ và nút xuống hàng dưới hết bề ngang */}
                    <div className="contents md:flex md:min-w-0 md:flex-col md:items-start">
                        <div className="min-w-0 self-center md:self-auto">
                            <h1 lang="de" className="text-headline leading-tight font-bold break-words hyphens-auto">
                                <span aria-hidden="true" className="mr-2.5 text-pen tabular-nums">
                                    {so(soChuong(c.code))}
                                </span>
                                {c.title_de}
                            </h1>
                            {phu && <p className="mt-1 leading-snug text-ink-2 md:mt-1.5">{phu}</p>}
                        </div>
                        <div className="col-span-2 md:mt-auto md:w-full md:pt-5">
                            {bai.length > 0 && (
                                <div className="flex w-full items-center gap-2.5 text-label font-bold text-ink-2">
                                    <ThanhDoan
                                        xong={baiXong}
                                        dang={iDang}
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
                                        <Link to={duongHoc(bai[0])} className="inline-flex min-h-12 flex-1 items-center justify-center px-3 font-bold whitespace-nowrap hover:text-pen">
                                            {t('khoaHoc.onChuong')}
                                        </Link>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Một cột dọc; mỗi phần gập lại được, mở sẵn phần đang học (người dùng 30/12) */}
            <div className={`${LE} ${MOT_COT} pt-5 pb-8 md:pt-7`}>
                {c.grammar.length > 0 && (
                    <KhoiGap hinh={<Table2 size={19} />} ten={t('khoaHoc.nguPhapO')} dem={so(c.grammar.length)}>
                        <ul lang="de" className="grid gap-x-8 gap-y-2 md:grid-cols-2">
                            {c.grammar.map((x) => (
                                <li key={x} className="flex gap-2.5 leading-snug">
                                    <i aria-hidden="true" className="mt-[0.5em] size-1.5 shrink-0 rounded-[2px] bg-pen" />
                                    <span className="min-w-0 break-words hyphens-auto">{x}</span>
                                </li>
                            ))}
                        </ul>
                    </KhoiGap>
                )}
                {nhom.map((g) => {
                    const daXong = g.ds.filter((p) => tt[p.code] === 'xong').length;
                    const het = daXong === g.ds.length;
                    return (
                        <KhoiGap
                            key={g.n}
                            data-nhom={g.n}
                            mo={g.n === nhomMo}
                            hinh={het ? <Check size={20} strokeWidth={3} className="text-success-ink" /> : <b className="font-display tabular-nums">{g.n}</b>}
                            ten={t(`khoaHoc.nhomPhanNgan.${g.n}` as Khoa)}
                            doc={het ? t('khoaHoc.daXong') : undefined}
                            dem={`${so(daXong)}/${so(g.ds.length)}`}
                        >
                            <ul>
                                {g.ds.map((p) => (
                                    <li key={p.code} aria-current={p.code === dang ? 'step' : undefined}>
                                        <DongBai p={p} to={duongHoc(p)} dang={p.code === dang} xong={tt[p.code] === 'xong'} da={xong} diem={nhanTuKiem(p, sets)} />
                                    </li>
                                ))}
                            </ul>
                        </KhoiGap>
                    );
                })}
            </div>

            {kqChuong.wrong > 0 && (
                <div className={`${LE} ${MOT_COT} pb-8`}>
                    <NutLink to={duongOnSai(kqChuong.slugSai, `/khoa-hoc/${c.code}`)}>{t('hocBai.onSaiChuong', { k: so(kqChuong.wrong) })}</NutLink>
                </div>
            )}

            {(c.prev || c.next) && (
                <nav aria-label={t('khoaHoc.tieuDe')} className={`${LE} ${MOT_COT} flex justify-between gap-2.5 pb-10`}>
                    {c.prev && (
                        <Link to={`/khoa-hoc/${c.prev}`} className={NUT_CHUONG}>
                            <ChevronLeft size={18} aria-hidden="true" />
                            {t('khoaHoc.chuongSo', { n: so(soChuong(c.prev)) })}
                        </Link>
                    )}
                    {c.next && (
                        <Link to={`/khoa-hoc/${c.next}`} className={`${NUT_CHUONG} ml-auto`}>
                            {t('khoaHoc.chuongSo', { n: so(soChuong(c.next)) })}
                            <ChevronRight size={18} aria-hidden="true" />
                        </Link>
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

/** Một phần của chương: dòng tên bấm để mở hay gập, số ở cuối dòng. */
function KhoiGap({ hinh, ten, doc, dem, mo = false, children, ...con }: { hinh: ReactNode; ten: string; doc?: string; dem: string; mo?: boolean; children: ReactNode; 'data-nhom'?: number }) {
    return (
        <details {...con} open={mo} className="group border-t border-line">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 hover:text-pen [&::-webkit-details-marker]:hidden">
                <span aria-hidden="true" className="grid w-6 shrink-0 place-items-center text-ink-2">
                    {hinh}
                </span>
                <h2 className="min-w-0 flex-1 text-title font-bold">
                    {ten}
                    {doc && <span className="sr-only">, {doc}</span>}
                </h2>
                <span className="text-label font-semibold text-ink-2 tabular-nums">{dem}</span>
                <ChevronDown size={20} aria-hidden="true" className="shrink-0 text-ink-2 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" />
            </summary>
            <div className="pb-4 md:pl-9">{children}</div>
        </details>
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

const BUOC = { xong: 'text-success-ink', dang: 'font-extrabold text-pen', chua: 'text-ink-2' } as const;

/** Một bài của chương: cả dòng là link vào trình học. Bài đang học có màu nhấn và dãy bước. */
function DongBai({ p, to, dang, xong, da, diem }: { p: Phan; to: string; dang: boolean; xong: boolean; da: Set<string>; diem: string | null }) {
    const buoc = dang ? gomBuoc(p.blocks, da) : [];
    const b = buoc.findIndex((x) => x.tt === 'dang');
    return (
        <Link
            to={to}
            className={`block py-2 ${dang ? 'text-pen' : 'hover:text-pen'}`}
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
                    <span aria-hidden="true" className="mt-0.5 flex flex-wrap gap-x-5">
                        {buoc.map((x, k) => (
                            <span key={k} data-buoc={x.tt} className={`inline-flex min-h-6.5 items-center gap-1 text-label font-semibold whitespace-nowrap ${BUOC[x.tt]}`}>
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
            <div className={`${LE} ${MOT_COT} grid grid-cols-[6.5rem_minmax(0,1fr)] gap-4 pt-13 md:grid-cols-[13rem_minmax(0,1fr)] md:gap-6`}>
                <Xuong className="h-26 rounded-md md:h-44 md:rounded-lg" />
                <div>
                    <Xuong className="h-8 w-40 max-w-full" />
                    <Xuong className="mt-2 h-4 w-28" />
                </div>
            </div>
            <div className={`${LE} ${MOT_COT} grid gap-3 pt-7 pb-10`}>
                {[0, 1, 2, 3].map((i) => (
                    <Xuong key={i} className="h-12" />
                ))}
            </div>
        </KhungXuong>
    );
}
