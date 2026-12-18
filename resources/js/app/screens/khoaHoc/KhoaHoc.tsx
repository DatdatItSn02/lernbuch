import { ChevronLeft } from 'lucide-react';
import { useId, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { DongThuVien, LocChip } from '../../components/ThuVienL';
import { tenPhu, type ChuongTomTat, type DanhSachKhoaHoc } from '../../lib/khoaHoc';
import { TEN_CAP } from '../../lib/noiDung';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { ngonNgu, so, t } from '../../i18n';
import { NutLink } from '../luyenTap/chung';

export const LE = 'px-5 md:px-8';
export const LINK_VE = 'inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink';

const CAP = Object.values(TEN_CAP);

/** Dòng phụ của chương: tiêu đề phụ · cấp nhỏ · số giờ. */
export function phuChuong(c: Pick<ChuongTomTat, 'title_en' | 'title_vi' | 'sublevel' | 'hours'>): string {
    return [tenPhu(c, ngonNgu()), c.sublevel, c.hours ? t('khoaHoc.soGio', { n: so(c.hours) }) : null].filter(Boolean).join(' · ');
}

/** Khoá học theo chương (Đức–Anh đợt 3): Học tiếp, lọc cấp và chủ đề, chương gom theo cấp kèm số khối đã xong. */
export function KhoaHoc() {
    useTitle(t('khoaHoc.tieuDe'));
    const uid = useId();
    const [params, setParams] = useSearchParams();
    const { duLieu, loi, taiLai } = useApi<DanhSachKhoaHoc>('/khoa-hoc');
    const capChon = CAP.includes(params.get('cap') ?? '') ? (params.get('cap') as string) : '';
    const tuyenChon = params.get('tuyen') ?? '';
    const doi = (khoa: string, gia: string) => {
        const p = new URLSearchParams(params);
        if (gia) p.set(khoa, gia);
        else p.delete(khoa);
        setParams(p, { replace: true });
    };

    const nhom = useMemo(() => {
        if (!duLieu) return [];
        const loc = duLieu.data.chapters.filter((c) => (!capChon || TEN_CAP[c.level] === capChon) && (!tuyenChon || c.routes.includes(tuyenChon)));
        return CAP.map((cap) => ({ cap, ds: loc.filter((c) => TEN_CAP[c.level] === cap) })).filter((x) => x.ds.length > 0);
    }, [duLieu, capChon, tuyenChon]);

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <Link to="/hom-nay" className={LINK_VE}>
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t('khoaHoc.veHomNay')}
                </Link>
                <h1 className="text-headline font-bold">{t('khoaHoc.tieuDe')}</h1>
                <p className="mt-1 text-ink-2">{t('khoaHoc.moTa')}</p>
            </div>
            {!duLieu ? (
                <div className={LE}>{loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />}</div>
            ) : duLieu.data.chapters.length === 0 ? (
                <p className={`${LE} pb-8 text-ink-2`}>{t('khoaHoc.chuaCo')}</p>
            ) : (
                <>
                    {duLieu.meta.next && (
                        <section aria-labelledby={`${uid}-tiep`} className={`border-t border-line ${LE} py-5`}>
                            <h2 id={`${uid}-tiep`} className="text-title font-bold">
                                {t('khoaHoc.hocTiep')}
                            </h2>
                            <p className="mt-1 text-ink-2">
                                {duLieu.meta.next.chapter} · <span lang="de">{duLieu.meta.next.title_de}</span>
                            </p>
                            <NutLink chinh to={`/khoa-hoc/${duLieu.meta.next.chapter}/${duLieu.meta.next.section}`} className="mt-3">
                                {t('khoaHoc.hocTiep')}
                            </NutLink>
                        </section>
                    )}
                    <div className={`flex flex-col gap-3 border-t border-line ${LE} py-4`}>
                        <LocChip nhan={t('khoaHoc.locCap')} tatCa={t('khoaHoc.tatCaCap')} cac={CAP.map((c) => ({ gia: c, ten: c }))} gia={capChon} onDoi={(g) => doi('cap', g)} />
                        {duLieu.data.routes.length > 0 && (
                            <label className="block max-w-sm text-label font-semibold">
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
                                    {ds.map((c) => {
                                        const x = Math.min(duLieu.meta.done[c.code] ?? 0, c.blocks);
                                        return (
                                            <li key={c.code}>
                                                <DongThuVien
                                                    to={`/khoa-hoc/${c.code}`}
                                                    ten={`${c.code} · ${c.title_de}`}
                                                    khoa={c.locked}
                                                    phu={phuChuong(c)}
                                                    ketQua={x > 0 ? t('khoaHoc.soKhoiXong', { x: so(x), n: so(c.blocks) }) : null}
                                                    dat={c.blocks > 0 && x === c.blocks}
                                                    thanh={c.blocks > 0 ? (x / c.blocks) * 100 : 0}
                                                />
                                            </li>
                                        );
                                    })}
                                </ul>
                            </section>
                        ))
                    )}
                </>
            )}
        </Sheet>
    );
}
