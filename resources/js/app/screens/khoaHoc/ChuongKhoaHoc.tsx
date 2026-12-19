import { ChevronLeft } from 'lucide-react';
import { Fragment, useId } from 'react';
import { Link, useParams } from 'react-router';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { gomBuoc, maCuoi, nhomPhan, phanDangHoc, trangThaiPhan, type ChuongChiTiet } from '../../lib/khoaHoc';
import { TEN_CAP } from '../../lib/noiDung';
import { duongOnSai, tenBuoc, tongKetQua, trangThaiTuKiem } from '../../lib/hocBai';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t, type Khoa } from '../../i18n';
import { KhongThay } from '../KhongThay';
import { LE } from './KhoaHoc';
import { DauGiaiDoan, MucDuong, TheDangO, ThanhDoan } from './DuongDi';
import { NutLink } from '../luyenTap/chung';

export const MA_CHUONG = /^K\d{2,3}$/;
const LINK = 'inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2';

/** Một chương của khoá học (lộ trình học đợt 1c): khối đầu, bốn giai đoạn trên đường đi dọc, thẻ bài đang học, chương kế. */
export function ChuongKhoaHoc() {
    const { chuong = '' } = useParams();
    if (!MA_CHUONG.test(chuong)) return <KhongThay />;
    return <TaiChuong key={chuong} ma={chuong} />;
}

const DOAN_DAU = { xong: 'bg-nhan', dang: 'bg-on-box', chua: 'bg-on-box/30' } as const;
const NHAN_BUOC = { xong: 'bg-tim text-on-tim', dang: 'bg-nhan text-on-nhan', chua: 'bg-sunken text-ink-2' } as const;

function TaiChuong({ ma }: { ma: string }) {
    const uid = useId();
    const { duLieu, loi, taiLai } = useApi<ChuongChiTiet>(`/khoa-hoc/${ma}`);
    const c = duLieu?.data;
    useTitle(c ? `${c.code} · ${c.title_de}` : t('khoaHoc.tieuDe'));

    if (!c || !duLieu) {
        if (loi?.trangThai === 404) return <KhongThay />;
        return <Sheet className={`${LE} py-6`}>{loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}</Sheet>;
    }

    const xong = new Set(duLieu.meta.done);
    const tt = trangThaiPhan(c.sections, xong);
    const dang = phanDangHoc(c.sections, xong);
    const phanDang = c.sections.find((p) => p.code === dang);
    const vt = duLieu.meta.position ?? { index: 1, total: 1, stage: 1, stages: 1 };
    const after = duLieu.meta.after ?? null;
    const soXong = c.sections.filter((p) => tt[p.code] === 'xong').length;
    const hetChuong = dang === null && c.sections.some((p) => p.blocks.length > 0);
    const soBai = c.sections.filter((p) => p.kind === 'lesson').length;
    const cap = TEN_CAP[c.level] ?? String(c.level);
    // Lộ trình học đợt 3: nhãn điểm đạt của bài tự kiểm, câu sai của cả chương
    const sets = duLieu.meta.sets;
    const kqChuong = tongKetQua(sets);
    const nhanTuKiem = (p: (typeof c.sections)[number]) => {
        if (p.kind !== 'selftest') return null;
        const k = p.blocks.map((b) => sets?.[b.code]).find((x) => x?.need !== undefined);
        const tt = trangThaiTuKiem(k);
        if (!k || tt === 'khong') return null;
        const so2 = { x: so(k.correct), n: so(k.scored), need: so(k.need ?? 0) };
        return tt === 'dat' ? t('hocBai.datNgan', so2) : tt === 'chua-dat' ? t('hocBai.chuaDatNgan', so2) : t('hocBai.canDatNgan', so2);
    };
    // Nhãn chấm (chữ cái bài, không thì số thứ tự) và chỗ bắt đầu mỗi giai đoạn, tính trước khi vẽ
    const nhanPhan: string[] = [];
    const dauNhomPhan: boolean[] = [];
    c.sections.reduce(
        (acc, p) => {
            const thu = p.kind !== 'overview' && p.kind !== 'selftest' ? acc.thu + 1 : acc.thu;
            nhanPhan.push(p.lesson_code ? p.lesson_code.slice(-1) : so(thu + 1));
            dauNhomPhan.push(nhomPhan(p.kind) !== acc.nhom);
            return { thu, nhom: nhomPhan(p.kind) };
        },
        { thu: 0, nhom: 0 },
    );

    return (
        <Sheet>
            <section className={`bg-box text-on-box ${LE} pt-3 pb-5`}>
                <Link to={`/khoa-hoc?cap=${cap}`} className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-nhan">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t('khoaHoc.veChang', { cap, n: so(vt.stage) })}
                </Link>
                <p className="text-label text-on-box/80">
                    {[t('khoaHoc.chuongThu', { x: so(vt.index), n: so(vt.total) }), c.code, c.hours ? t('khoaHoc.soGio', { n: so(c.hours) }) : null]
                        .filter(Boolean)
                        .join(' · ')}
                </p>
                <h1 lang="de" className="mt-0.5 text-headline font-bold break-words">
                    {c.title_de}
                </h1>
                {c.title_en && <p className="mt-1 text-on-box/80">{c.title_en}</p>}
                {c.grammar.length > 0 && (
                    <p className="mt-1 text-label text-on-box/80">
                        {t('khoaHoc.nguPhap')} <span lang="de">{c.grammar.join(', ')}</span>
                    </p>
                )}
                <div className="mt-3">
                    <ThanhDoan
                        cao="h-2"
                        cac={c.sections.map((p) => DOAN_DAU[tt[p.code] ?? 'chua'])}
                        nhan={t('khoaHoc.xongBai', { x: so(soXong), n: so(c.sections.length) })}
                    />
                </div>
                <p className="mt-2 text-label text-on-box/80">
                    {t('khoaHoc.xongBai', { x: so(soXong), n: so(c.sections.length) })} ·{' '}
                    {phanDang ? t('khoaHoc.dangOGiaiDoan', { n: so(nhomPhan(phanDang.kind)) }) : t('khoaHoc.chuongXong')}
                </p>
            </section>

            <ol className={`${LE} pt-4 pb-2`}>
                {c.sections.map((p, i) => {
                    const nhom = nhomPhan(p.kind);
                    const dauNhom = dauNhomPhan[i];
                    const trang = tt[p.code] ?? 'chua';
                    const chu = p.lesson_code ? p.lesson_code.slice(-1) : null;
                    const nhan = nhanPhan[i];
                    const cuoi = i === c.sections.length - 1;
                    const ten = p.lesson_code ? `${chu} · ${p.title_de}` : p.title_de;
                    const toi = `/khoa-hoc/${c.code}/${maCuoi(p.code)}/hoc`;
                    let muc;
                    if (trang === 'dang') {
                        const buoc = gomBuoc(p.blocks, xong);
                        const b = buoc.findIndex((x) => x.tt === 'dang');
                        muc = (
                            <MucDuong loai="dang" nhan={nhan} cuoi={cuoi} dangO>
                                <TheDangO nhan={chu ? t('khoaHoc.dangODayBaiChu', { chu }) : t('khoaHoc.dangODayBai')}>
                                    <div>
                                        <p lang="de" className="text-title font-bold">
                                            {p.title_de}
                                        </p>
                                        {p.title_en && <p className="text-label text-ink-2">{p.title_en}</p>}
                                        {nhanTuKiem(p) && <p className="text-label font-semibold">{nhanTuKiem(p)}</p>}
                                    </div>
                                    {buoc.length > 0 && (
                                        <div
                                            role="img"
                                            aria-label={t('khoaHoc.buocThu', { x: so(b + 1), n: so(buoc.length), ten: tenBuoc(buoc[b]?.kind ?? '') })}
                                            className="flex flex-wrap gap-1.5"
                                        >
                                            {buoc.map((x, k) => (
                                                <span key={k} className={`rounded-pill px-2.5 py-1 text-label font-semibold whitespace-nowrap ${NHAN_BUOC[x.tt]}`}>
                                                    {tenBuoc(x.kind)}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                    <NutLink chinh to={toi}>
                                        {b >= 0 ? t('khoaHoc.hocTiepBuoc', { x: so(b + 1), ten: tenBuoc(buoc[b]?.kind ?? '') }) : t('khoaHoc.hocTiep')}
                                    </NutLink>
                                </TheDangO>
                            </MucDuong>
                        );
                    } else {
                        muc = (
                            <MucDuong
                                loai={trang === 'xong' ? 'xong' : p.kind === 'selftest' ? 'moc' : 'chua'}
                                nhan={nhan}
                                noi={trang === 'xong' ? 'dam' : 'nhat'}
                                cuoi={cuoi}
                            >
                                <Link to={toi} className="flex min-h-11 items-center gap-3 py-0.5">
                                    <span className="min-w-0 flex-1">
                                        <span lang="de" className="block font-bold">
                                            {ten}
                                        </span>
                                        <span className="block text-label text-ink-2">
                                            {[p.title_en, t(`khoaHoc.loaiPhan.${p.kind}`), nhanTuKiem(p)].filter(Boolean).join(' · ')}
                                        </span>
                                    </span>
                                    {trang === 'xong' && <span className="shrink-0 text-label font-semibold">{t('khoaHoc.daXong')}</span>}
                                </Link>
                            </MucDuong>
                        );
                    }
                    return (
                        <Fragment key={p.code}>
                            {dauNhom && (
                                <DauGiaiDoan
                                    id={`${uid}-n${nhom}`}
                                    ten={t('khoaHoc.nhomPhanTen', { n: so(nhom), ten: t(`khoaHoc.nhomPhan.${nhom}` as Khoa) })}
                                    phu={t(`khoaHoc.nhomPhanPhu.${nhom}` as Khoa, { n: so(soBai) })}
                                />
                            )}
                            {muc}
                        </Fragment>
                    );
                })}
            </ol>

            {kqChuong.wrong > 0 && (
                <div className="mx-5 mb-4 md:mx-8">
                    <NutLink to={duongOnSai(kqChuong.slugSai, `/khoa-hoc/${c.code}`)}>{t('hocBai.onSaiChuong', { k: so(kqChuong.wrong) })}</NutLink>
                </div>
            )}
            {(after || hetChuong) && (
                <section aria-label={t('khoaHoc.sauChuong')} className="mx-5 mb-5 rounded-lg border border-dashed border-line-strong p-4 md:mx-8">
                    {hetChuong && <p className="mb-2 font-semibold">{t('khoaHoc.chuongXong')}</p>}
                    {hetChuong && after && (
                        <NutLink chinh to={`/khoa-hoc/${after.code}`} className="mb-3">
                            {t('khoaHoc.chuongSau')} · {after.code}
                        </NutLink>
                    )}
                    {after && (
                        <>
                            <p className="text-label text-ink-2">{t('khoaHoc.sauChuong')}</p>
                            <Link to={`/khoa-hoc/${after.code}`} className="inline-flex min-h-11 items-center font-bold underline underline-offset-2">
                                {after.code} · <span lang="de">{after.title_de}</span>
                            </Link>
                        </>
                    )}
                </section>
            )}

            {(c.prev || c.next) && (
                <nav aria-label={t('khoaHoc.tieuDe')} className={`flex flex-wrap justify-between gap-3 border-t border-line ${LE} py-4`}>
                    {c.prev ? (
                        <Link to={`/khoa-hoc/${c.prev}`} className={LINK}>
                            {t('khoaHoc.chuongTruoc')} · {c.prev}
                        </Link>
                    ) : (
                        <span />
                    )}
                    {c.next && (
                        <Link to={`/khoa-hoc/${c.next}`} className={LINK}>
                            {t('khoaHoc.chuongSau')} · {c.next}
                        </Link>
                    )}
                </nav>
            )}
        </Sheet>
    );
}
