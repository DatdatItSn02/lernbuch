import { Lock } from 'lucide-react';
import { useId, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import {
    capMacDinh,
    chiaGiaiDoan,
    maCuoi,
    tenPhu,
    trangThaiChuong,
    trangThaiPhan,
    type ChuongChiTiet,
    type ChuongTomTat,
    type DanhSachKhoaHoc,
    type GiaiDoan,
} from '../../lib/khoaHoc';
import { useTaiKhoan } from '../../state/taiKhoan';
import { TEN_CAP } from '../../lib/noiDung';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { ngonNgu, so, t, type Khoa } from '../../i18n';
import { LOP_NUT_PHU, NutLink } from '../luyenTap/chung';
import { ChonTrinhDo } from './ChonTrinhDo';
import { MucDuong, TheDangO, ThanhDoan } from './DuongDi';

export const LE = 'px-5 md:px-8';
export const LINK_VE = 'inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink';


/** Dòng phụ của chương: tiêu đề phụ · cấp nhỏ · số giờ. */
export function phuChuong(c: Pick<ChuongTomTat, 'title_en' | 'title_vi' | 'sublevel' | 'hours'>): string {
    return [tenPhu(c, ngonNgu()), c.sublevel, c.hours ? t('khoaHoc.soGio', { n: so(c.hours) }) : null].filter(Boolean).join(' · ');
}

/** Lớp màu của một đoạn trên thanh các bài theo trạng thái phần. */
export const DOAN_BAI = { xong: 'bg-tim', dang: 'bg-nhan', chua: 'bg-line' } as const;

/**
 * Lộ trình học (lộ trình học đợt 1c, docs/viec-lo-trinh-hoc-dot-1c.md mục 3.3): người mới chọn trình độ; sau đó khối đầu với
 * thanh 6 chặng, các giai đoạn của chặng đang xem, chương trên đường đi dọc có thẻ "Bạn đang ở đây", mốc, ô về đích.
 */
export function KhoaHoc() {
    useTitle(t('khoaHoc.tieuDeLoTrinh'));
    const uid = useId();
    const { toi } = useTaiKhoan();
    const khach = toi?.guest === true;
    const [params, setParams] = useSearchParams();
    const { duLieu, loi, taiLai } = useApi<DanhSachKhoaHoc>('/khoa-hoc');
    const [moDoi, datMoDoi] = useState(false);
    const nutDoi = useRef<HTMLButtonElement>(null);
    const tuyenChon = params.get('tuyen') ?? '';
    const doi = (khoa: string, gia: string) => {
        const p = new URLSearchParams(params);
        if (gia) p.set(khoa, gia);
        else p.delete(khoa);
        setParams(p, { replace: true });
    };

    const meta = duLieu?.meta;
    const chapters = useMemo(() => duLieu?.data.chapters ?? [], [duLieu]);
    const next = meta?.next ?? null;
    const tiep = useApi<ChuongChiTiet>(next ? `/khoa-hoc/${next.chapter}` : null);

    const capTuDong = meta ? capMacDinh(meta, chapters) : null;
    const capUrl = params.get('cap') ?? '';
    // Một chặng mỗi lần; ?cap=tat-ca (đợt 1) và giá trị lạ rơi về chặng của người học
    const capSo = (meta?.levels ?? []).find((l) => TEN_CAP[l] === capUrl) ?? capTuDong;

    const khoaCap = useMemo(() => {
        const ra = new Set<number>();
        for (const l of meta?.levels ?? []) {
            const ds = chapters.filter((c) => c.level === l);
            if (ds.length > 0 && ds.every((c) => c.locked)) ra.add(l);
        }
        return ra;
    }, [chapters, meta]);

    const cuaChang = useMemo(() => chapters.filter((c) => c.level === capSo), [chapters, capSo]);
    const giaiDoan = useMemo(
        () => chiaGiaiDoan(cuaChang).map((g) => ({ ...g, hien: tuyenChon ? g.ds.filter((c) => c.routes.includes(tuyenChon)) : g.ds })),
        [cuaChang, tuyenChon],
    );

    const dong = () => {
        datMoDoi(false);
        requestAnimationFrame(() => nutDoi.current?.focus());
    };
    const daChon = () => {
        const p = new URLSearchParams(params);
        p.delete('cap');
        setParams(p, { replace: true });
        taiLai();
        dong();
    };

    const dauTrangSang = (
        <div className={`${LE} pt-6 pb-4`}>
            <h1 className="text-headline font-bold">{t('khoaHoc.tieuDeLoTrinh')}</h1>
            <p className="mt-1 text-ink-2">{t('khoaHoc.moTaLoTrinh')}</p>
        </div>
    );

    if (!duLieu || !meta) {
        return (
            <Sheet>
                {dauTrangSang}
                <div className={LE}>{loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}</div>
            </Sheet>
        );
    }
    if (chapters.length === 0 || capSo === null) {
        return (
            <Sheet>
                {dauTrangSang}
                <p className={`${LE} pb-8 text-ink-2`}>{t('khoaHoc.chuaCo')}</p>
            </Sheet>
        );
    }

    // Người mới: chưa chọn trình độ, chưa học gì: chỉ hỏi trình độ
    if (!khach && meta.level === null && Object.keys(meta.done).length === 0) {
        return (
            <Sheet>
                {dauTrangSang}
                <div className={`border-t border-line ${LE} py-5`}>
                    <ChonTrinhDo cac={meta.levels} dangChon={null} khoaCap={khoaCap} onXong={daChon} />
                </div>
            </Sheet>
        );
    }

    const tuCap = meta.level !== null ? chapters.filter((c) => c.level >= (meta.level ?? 0)) : [];
    const biKhoa = !next && meta.level !== null && tuCap.length > 0 && tuCap.every((c) => c.locked);
    const capMo = chapters.find((c) => !c.locked)?.level;
    const viTriChang = meta.levels.indexOf(capSo);
    const capKe = meta.levels[viTriChang + 1];
    const tenCapSo = TEN_CAP[capSo] ?? String(capSo);
    const tongGio = cuaChang.reduce((n, c) => n + (c.hours ?? 0), 0);
    const giaiDoanMo = Math.max(0, next ? giaiDoan.findIndex((g) => g.ds.some((c) => c.code === next.chapter)) : 0);
    const coHien = giaiDoan.some((g) => g.hien.length > 0);

    return (
        <Sheet>
            <section aria-label={t('khoaHoc.cacChang')} className={`bg-box text-on-box ${LE} pt-6 pb-5`}>
                <div className="flex items-center justify-between gap-3">
                    <h1 className="text-headline font-bold">{t('khoaHoc.tieuDeLoTrinh')}</h1>
                    {!khach && !moDoi && (
                        <button
                            ref={nutDoi}
                            type="button"
                            onClick={() => datMoDoi(true)}
                            className="min-h-11 shrink-0 text-label font-semibold text-nhan underline underline-offset-2"
                        >
                            {meta.level !== null ? t('khoaHoc.doiTrinhDo') : t('khoaHoc.chonTrinhDoNut')}
                        </button>
                    )}
                    {/* Lộ trình học đợt 4: khách không lưu trình độ nhưng làm được bài kiểm tra */}
                    {khach && (
                        <Link to="/khoa-hoc/xep-trinh-do" className="inline-flex min-h-11 shrink-0 items-center text-label font-semibold text-nhan underline underline-offset-2">
                            {t('xepTrinhDo.loiVaoKhach')}
                        </Link>
                    )}
                </div>
                <div className="mt-4 flex items-center">
                    {meta.levels.map((l, i) => {
                        const dangXem = l === capSo;
                        const khoa = khoaCap.has(l);
                        const ten = TEN_CAP[l] ?? String(l);
                        return (
                            <span key={l} className="flex min-w-0 flex-1 items-center last:flex-none">
                                <button
                                    type="button"
                                    aria-current={dangXem ? 'true' : undefined}
                                    aria-label={khoa ? t('khoaHoc.changCanGoi', { cap: ten }) : t('khoaHoc.changNhan', { cap: ten })}
                                    onClick={() => doi('cap', ten)}
                                    className={`relative grid size-11 shrink-0 place-items-center rounded-pill text-label font-bold ${
                                        dangXem ? 'bg-nhan text-on-nhan' : 'border-[1.5px] border-on-box/50 text-on-box'
                                    }`}
                                >
                                    {ten}
                                    {khoa && (
                                        <span aria-hidden="true" className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-pill bg-box text-on-box">
                                            <Lock size={10} strokeWidth={2.6} />
                                        </span>
                                    )}
                                </button>
                                {i < meta.levels.length - 1 && <span aria-hidden="true" className="h-0.5 min-w-1 flex-1 bg-on-box/40" />}
                            </span>
                        );
                    })}
                </div>
                <p className="mt-4 text-label text-on-box/80">{t('khoaHoc.changThu', { x: so(viTriChang + 1), n: so(meta.levels.length) })}</p>
                <p className="text-title font-bold">
                    {tenCapSo} · {t(`khoaHoc.capTen.${capSo}` as Khoa)}
                </p>
                <p className="text-label text-on-box/80">
                    {t('khoaHoc.changTomTat', { g: so(giaiDoan.length), c: so(cuaChang.length), h: so(tongGio) })}
                </p>
            </section>

            {moDoi && (
                <div className={`border-b border-line ${LE} py-5`}>
                    <ChonTrinhDo cac={meta.levels} dangChon={meta.level} khoaCap={khoaCap} onXong={daChon} onHuy={dong} tuFocus />
                </div>
            )}
            {!moDoi && biKhoa && (
                <div className={`${LE} pt-5`}>
                    <p>{t('khoaHoc.capBiKhoa', { cap: TEN_CAP[meta.level ?? 0] ?? '' })}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                        <NutLink chinh to="/goi">
                            {t('goi.xemChiTiet')}
                        </NutLink>
                        {capMo !== undefined && <NutLink to={`/khoa-hoc?cap=${TEN_CAP[capMo]}`}>{t('khoaHoc.xemChuongMo')}</NutLink>}
                    </div>
                </div>
            )}
            {!moDoi && !next && !biKhoa && Object.keys(meta.done).length > 0 && <p className={`${LE} pt-5 text-ink-2`}>{t('khoaHoc.hocHet')}</p>}

            {!coHien ? (
                <p className={`${LE} py-6 text-ink-2`}>{t('khoaHoc.khongKhop')}</p>
            ) : (
                <div className={`flex flex-col gap-4 ${LE} pt-5`}>
                    {giaiDoan.map((g, gi) =>
                        g.hien.length === 0 ? null : (
                            <KhoiGiaiDoan
                                key={g.ten ?? gi}
                                id={`${uid}-gd${gi}`}
                                so={gi + 1}
                                g={g}
                                mo={gi === giaiDoanMo}
                                cuaChang={cuaChang}
                                meta={meta}
                                tiep={tiep.duLieu}
                            />
                        ),
                    )}
                </div>
            )}

            <section
                aria-label={t('khoaHoc.veDichChang', { cap: tenCapSo })}
                className={`mx-5 my-5 flex gap-3 rounded-lg border border-dashed border-line-strong p-4 md:mx-8`}
            >
                <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-pill border border-line-strong text-label font-bold">
                    {capKe !== undefined ? TEN_CAP[capKe] : tenCapSo}
                </span>
                <div className="min-w-0">
                    <p className="font-bold">{t('khoaHoc.veDichChang', { cap: tenCapSo })}</p>
                    <p className="text-label text-ink-2">{t(`khoaHoc.capVeDich.${capSo}` as Khoa)}</p>
                    {capKe !== undefined ? (
                        <>
                            <button type="button" onClick={() => doi('cap', TEN_CAP[capKe] ?? '')} className={`${LOP_NUT_PHU} mt-3`}>
                                {t('khoaHoc.sangChang', { cap: TEN_CAP[capKe] ?? '' })}
                            </button>
                            {khoaCap.has(capKe) && (
                                <p className="mt-2 text-label text-ink-2">
                                    {t('khoaHoc.capBiKhoa', { cap: TEN_CAP[capKe] ?? '' })}{' '}
                                    <Link to="/goi" className="font-semibold underline underline-offset-2">
                                        {t('goi.xemChiTiet')}
                                    </Link>
                                </p>
                            )}
                        </>
                    ) : (
                        <p className="mt-2 text-label text-ink-2">{t('khoaHoc.changCuoi')}</p>
                    )}
                </div>
            </section>

            {duLieu.data.routes.length > 0 && (
                <details open={tuyenChon !== ''} className={`border-t border-line ${LE} py-3`}>
                    <summary className="min-h-11 cursor-pointer py-2 text-label font-semibold">{t('khoaHoc.locTheoChuDe')}</summary>
                    <label className="mt-1 block max-w-sm text-label font-semibold">
                        {t('khoaHoc.locTuyen')}
                        <select
                            value={tuyenChon}
                            onChange={(e) => doi('tuyen', e.target.value)}
                            className="mt-1 block min-h-11 w-full rounded-md border border-line-strong bg-paper px-3 font-normal"
                        >
                            <option value="">{t('khoaHoc.moiChuDe')}</option>
                            {duLieu.data.routes.map((r) => (
                                <option key={r.id} value={r.id} lang="de">
                                    {r.theme || r.id}
                                </option>
                            ))}
                        </select>
                    </label>
                </details>
            )}
        </Sheet>
    );
}

function KhoiGiaiDoan({
    id,
    so: thu,
    g,
    mo,
    cuaChang,
    meta,
    tiep,
}: {
    id: string;
    so: number;
    g: GiaiDoan & { hien: ChuongTomTat[] };
    mo: boolean;
    cuaChang: ChuongTomTat[];
    meta: DanhSachKhoaHoc['meta'];
    tiep: ChuongChiTiet | undefined;
}) {
    const xongCa = g.ds.filter((c) => trangThaiChuong(c, meta.done[c.code] ?? 0, null) === 'xong').length;
    const ten = g.ten ? t('khoaHoc.giaiDoan', { n: so(thu), ten: g.ten }) : t('khoaHoc.giaiDoanSo', { n: so(thu) });
    return (
        <details open={mo} className={mo ? undefined : 'rounded-lg bg-sunken px-4'}>
            <summary className="flex min-h-11 cursor-pointer list-none flex-col gap-0.5 py-3">
                <span className="flex items-baseline justify-between gap-3">
                    <h2 id={id} className="text-title font-bold">
                        {ten}
                    </h2>
                    <span className="shrink-0 text-label font-semibold text-ink-2">
                        {xongCa === g.ds.length ? t('khoaHoc.daXong') : t('khoaHoc.giaiDoanXong', { x: so(xongCa), c: so(g.ds.length) })}
                    </span>
                </span>
                <span className="text-label text-ink-2">{t('khoaHoc.giaiDoanPhu', { c: so(g.ds.length), h: so(g.gio) })}</span>
                {!mo && (
                    <span className="text-label font-semibold underline underline-offset-2">
                        {t('khoaHoc.xemChuong', { c: so(g.ds.length), dau: g.ds[0]?.code ?? '', cuoi: g.ds[g.ds.length - 1]?.code ?? '' })}
                    </span>
                )}
            </summary>
            <ol aria-labelledby={id} className="pt-2 pb-1">
                {g.hien.map((c) => {
                    const thuTu = cuaChang.findIndex((x) => x.code === c.code) + 1;
                    const x = Math.min(meta.done[c.code] ?? 0, c.blocks);
                    const tt = trangThaiChuong(c, x, meta.next);
                    const laTiep = meta.next?.chapter === c.code;
                    const phu = [c.code, tenPhu(c, ngonNgu()), c.hours ? t('khoaHoc.soGio', { n: so(c.hours) }) : null].filter(Boolean).join(' · ');
                    if (laTiep && meta.next) {
                        return (
                            <MucDuong key={c.code} loai="dang" nhan={so(thuTu)} dangO>
                                <TheChuongDang c={c} thuTu={thuTu} phu={phu} next={meta.next} tiep={tiep} />
                            </MucDuong>
                        );
                    }
                    return (
                        <MucDuong key={c.code} loai={tt === 'xong' ? 'xong' : c.locked ? 'khoa' : 'chua'} nhan={so(thuTu)} noi={tt === 'xong' ? 'dam' : 'nhat'}>
                            <Link to={`/khoa-hoc/${c.code}`} className="block min-h-11 py-0.5">
                                <span lang="de" className="block font-bold">
                                    {c.title_de}
                                </span>
                                <span className="block text-label text-ink-2">
                                    {phu}
                                    {tt === 'xong' && ` · ${t('khoaHoc.daXong')}`}
                                    {tt === 'dang' && ` · ${t('khoaHoc.dangHoc', { x: so(x), n: so(c.blocks) })}`}
                                    {c.locked && ` · ${t('goi.khoa')}`}
                                </span>
                            </Link>
                        </MucDuong>
                    );
                })}
                <MucDuong loai={xongCa === g.ds.length ? 'xong' : 'moc'} cuoi>
                    <p className="font-bold">{t('khoaHoc.mocGiaiDoan', { n: so(thu), ten: g.ten ?? so(thu) })}</p>
                    <p className="text-label text-ink-2">{t('khoaHoc.mocPhu', { c: so(g.ds.length) })}</p>
                </MucDuong>
            </ol>
        </details>
    );
}

function TheChuongDang({
    c,
    thuTu,
    phu,
    next,
    tiep,
}: {
    c: ChuongTomTat;
    thuTu: number;
    phu: string;
    next: NonNullable<DanhSachKhoaHoc['meta']['next']>;
    tiep: ChuongChiTiet | undefined;
}) {
    const ct = tiep?.data.code === c.code ? tiep : undefined;
    const done = new Set(ct?.meta.done ?? []);
    const tt = ct ? trangThaiPhan(ct.data.sections, done) : null;
    const thuBai = ct ? ct.data.sections.findIndex((p) => maCuoi(p.code) === next.section) + 1 : 0;
    const daXong = tt ? Object.values(tt).filter((x) => x === 'xong').length : 0;
    return (
        <TheDangO nhan={t('khoaHoc.dangODay', { n: so(thuTu) })}>
            <div>
                <p lang="de" className="text-title font-bold">
                    {c.title_de}
                </p>
                <p className="text-label text-ink-2">{phu}</p>
            </div>
            {ct && tt && (
                <>
                    <ThanhDoan
                        cac={ct.data.sections.map((p) => DOAN_BAI[tt[p.code] ?? 'chua'])}
                        nhan={t('khoaHoc.xongBai', { x: so(daXong), n: so(ct.data.sections.length) })}
                    />
                    {thuBai > 0 && (
                        <p className="text-label">
                            {t('khoaHoc.baiThu', { x: so(thuBai), n: so(ct.data.sections.length) })} ·{' '}
                            <span lang="de" className="font-semibold">
                                {next.title_de}
                            </span>
                        </p>
                    )}
                </>
            )}
            <div className="flex flex-wrap gap-2">
                <NutLink chinh to={`/khoa-hoc/${next.chapter}/${next.section}/hoc`} className="flex-1">
                    {t('khoaHoc.hocTiep')}
                </NutLink>
                <NutLink to={`/khoa-hoc/${next.chapter}`}>{t('khoaHoc.xemChuongNut')}</NutLink>
            </div>
        </TheDangO>
    );
}
