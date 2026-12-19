import { useId, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { DongThuVien, LocChip } from '../../components/ThuVienL';
import { capMacDinh, tenPhu, trangThaiChuong, type ChuongTomTat, type DanhSachKhoaHoc } from '../../lib/khoaHoc';
import { useTaiKhoan } from '../../state/taiKhoan';
import { TEN_CAP } from '../../lib/noiDung';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { ngonNgu, so, t } from '../../i18n';
import { LOP_NUT_PHU, NutLink } from '../luyenTap/chung';
import { ChonTrinhDo } from './ChonTrinhDo';

export const LE = 'px-5 md:px-8';
export const LINK_VE = 'inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink';

const CAP = Object.values(TEN_CAP);

/** Dòng phụ của chương: tiêu đề phụ · cấp nhỏ · số giờ. */
export function phuChuong(c: Pick<ChuongTomTat, 'title_en' | 'title_vi' | 'sublevel' | 'hours'>): string {
    return [tenPhu(c, ngonNgu()), c.sublevel, c.hours ? t('khoaHoc.soGio', { n: so(c.hours) }) : null].filter(Boolean).join(' · ');
}

/**
 * Lộ trình học (lộ trình học đợt 1, docs/viec-lo-trinh-hoc-dot-1.md mục 4.3; trước là màn Khoá học của Đức–Anh đợt 3): người mới
 * chọn trình độ; sau đó trình độ, "Học tiếp", tab cấp mở sẵn theo người học, chương kèm trạng thái, lọc theo chủ đề.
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
    const capTuDong = meta ? capMacDinh(meta, chapters) : null;
    const capUrl = params.get('cap') ?? '';
    // '' = mọi cấp (?cap=tat-ca); không có ?cap thì mở sẵn cấp của người học
    const capChon = capUrl === 'tat-ca' ? '' : CAP.includes(capUrl) ? capUrl : capTuDong !== null ? (TEN_CAP[capTuDong] ?? '') : '';
    const cacCap = meta ? CAP.filter((c) => meta.levels.some((l) => TEN_CAP[l] === c)) : CAP;

    const nhom = useMemo(() => {
        const loc = chapters.filter((c) => (!capChon || TEN_CAP[c.level] === capChon) && (!tuyenChon || c.routes.includes(tuyenChon)));
        return CAP.map((cap) => ({ cap, ds: loc.filter((c) => TEN_CAP[c.level] === cap) })).filter((x) => x.ds.length > 0);
    }, [chapters, capChon, tuyenChon]);

    const khoaCap = useMemo(() => {
        const ra = new Set<number>();
        for (const l of meta?.levels ?? []) {
            const ds = chapters.filter((c) => c.level === l);
            if (ds.length > 0 && ds.every((c) => c.locked)) ra.add(l);
        }
        return ra;
    }, [chapters, meta]);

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

    const dauTrang = (
        <div className={`${LE} pt-6 pb-4`}>
            <h1 className="text-headline font-bold">{t('khoaHoc.tieuDeLoTrinh')}</h1>
            <p className="mt-1 text-ink-2">{t('khoaHoc.moTaLoTrinh')}</p>
        </div>
    );

    if (!duLieu || !meta) {
        return (
            <Sheet>
                {dauTrang}
                <div className={LE}>{loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}</div>
            </Sheet>
        );
    }
    if (chapters.length === 0) {
        return (
            <Sheet>
                {dauTrang}
                <p className={`${LE} pb-8 text-ink-2`}>{t('khoaHoc.chuaCo')}</p>
            </Sheet>
        );
    }

    // Người mới: chưa chọn trình độ, chưa học gì: chỉ hỏi trình độ
    if (!khach && meta.level === null && Object.keys(meta.done).length === 0) {
        return (
            <Sheet>
                {dauTrang}
                <div className={`border-t border-line ${LE} py-5`}>
                    <ChonTrinhDo cac={meta.levels} dangChon={null} khoaCap={khoaCap} onXong={daChon} />
                </div>
            </Sheet>
        );
    }

    const chuongTiep = meta.next ? chapters.find((c) => c.code === meta.next?.chapter) : undefined;
    const tuCap = meta.level !== null ? chapters.filter((c) => c.level >= (meta.level ?? 0)) : [];
    const biKhoa = !meta.next && meta.level !== null && tuCap.length > 0 && tuCap.every((c) => c.locked);
    const capMo = chapters.find((c) => !c.locked)?.level;

    return (
        <Sheet>
            {dauTrang}
            <section aria-labelledby={`${uid}-tiep`} className={`border-t border-line ${LE} py-5`}>
                <h2 id={`${uid}-tiep`} className="text-title font-bold">
                    {t('khoaHoc.hocTiep')}
                </h2>
                {!khach && !moDoi && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                        {meta.level !== null && <p className="text-ink-2">{t('khoaHoc.trinhDoCuaBan', { cap: TEN_CAP[meta.level] ?? String(meta.level) })}</p>}
                        <button ref={nutDoi} type="button" onClick={() => datMoDoi(true)} className={LOP_NUT_PHU}>
                            {meta.level !== null ? t('khoaHoc.doiTrinhDo') : t('khoaHoc.chonTrinhDoNut')}
                        </button>
                    </div>
                )}
                {moDoi && (
                    <div className="mt-3">
                        <ChonTrinhDo cac={meta.levels} dangChon={meta.level} khoaCap={khoaCap} onXong={daChon} onHuy={dong} tuFocus />
                    </div>
                )}
                {!moDoi && meta.next && (
                    <div className="mt-3">
                        {chuongTiep && (
                            <p className="text-ink-2">
                                {chuongTiep.code} · <span lang="de">{chuongTiep.title_de}</span>
                            </p>
                        )}
                        <NutLink chinh to={`/khoa-hoc/${meta.next.chapter}/${meta.next.section}`} className="mt-2">
                            {t('khoaHoc.hocTiep')}
                        </NutLink>
                    </div>
                )}
                {!moDoi && biKhoa && (
                    <div className="mt-3">
                        <p>{t('khoaHoc.capBiKhoa', { cap: TEN_CAP[meta.level ?? 0] ?? '' })}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                            <NutLink chinh to="/goi">
                                {t('goi.xemChiTiet')}
                            </NutLink>
                            {capMo !== undefined && <NutLink to={`/khoa-hoc?cap=${TEN_CAP[capMo]}`}>{t('khoaHoc.xemChuongMo')}</NutLink>}
                        </div>
                    </div>
                )}
                {!moDoi && !meta.next && !biKhoa && Object.keys(meta.done).length > 0 && <p className="mt-3 text-ink-2">{t('khoaHoc.hocHet')}</p>}
            </section>
            <div className={`flex flex-col gap-3 border-t border-line ${LE} py-4`}>
                <LocChip
                    nhan={t('khoaHoc.locCap')}
                    tatCa={t('khoaHoc.tatCaCap')}
                    cac={cacCap.map((c) => ({ gia: c, ten: c }))}
                    gia={capChon}
                    onDoi={(g) => doi('cap', g || 'tat-ca')}
                />
                {duLieu.data.routes.length > 0 && (
                    <details open={tuyenChon !== ''}>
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
            </div>
            {nhom.length === 0 ? (
                <p className={`${LE} pb-8 text-ink-2`}>{t('khoaHoc.khongKhop')}</p>
            ) : (
                nhom.map(({ cap, ds }) => (
                    <section key={cap} aria-labelledby={`${uid}-${cap}`} className={`border-t border-line ${LE} py-5`}>
                        <h2 id={`${uid}-${cap}`} className="text-title font-bold">
                            {cap}
                        </h2>
                        <ul className="mt-2 divide-y divide-line">
                            {ds.map((c) => (
                                <DongChuong key={c.code} c={c} done={meta.done[c.code] ?? 0} tiep={meta.next?.chapter === c.code} next={meta.next} />
                            ))}
                        </ul>
                    </section>
                ))
            )}
        </Sheet>
    );
}

function DongChuong({ c, done, tiep, next }: { c: ChuongTomTat; done: number; tiep: boolean; next: DanhSachKhoaHoc['meta']['next'] }) {
    const x = Math.min(done, c.blocks);
    const tt = trangThaiChuong(c, x, next);
    return (
        <li aria-current={tiep ? 'step' : undefined} className={tiep ? 'bg-tim-tint' : undefined}>
            <DongThuVien
                to={`/khoa-hoc/${c.code}`}
                ten={`${c.code} · ${c.title_de}`}
                khoa={c.locked}
                phu={phuChuong(c)}
                ketQua={tt === 'xong' ? t('khoaHoc.daXong') : tt === 'dang' ? t('khoaHoc.dangHoc', { x: so(x), n: so(c.blocks) }) : null}
                dat={tt === 'xong'}
                thanh={c.blocks > 0 ? (x / c.blocks) * 100 : 0}
            />
        </li>
    );
}
