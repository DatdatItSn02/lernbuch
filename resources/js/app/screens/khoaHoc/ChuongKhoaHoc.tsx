import { ChevronLeft } from 'lucide-react';
import { useId } from 'react';
import { Link, useParams } from 'react-router';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { DongThuVien } from '../../components/ThuVienL';
import { maCuoi, phanDangHoc, type ChuongChiTiet } from '../../lib/khoaHoc';
import { tenCap } from '../../lib/noiDung';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';
import { ThanhTienDo } from '../loTrinh/chung';
import { KhongThay } from '../KhongThay';
import { LE, LINK_VE, phuChuong } from './KhoaHoc';
import { NutLink } from '../luyenTap/chung';

export const MA_CHUONG = /^K\d{2,3}$/;
const LINK = 'inline-flex min-h-11 items-center font-semibold text-ink underline underline-offset-2';

/** Một chương của khoá học: các phần, số khối đã xong của từng phần, chương trước và sau. */
export function ChuongKhoaHoc() {
    const { chuong = '' } = useParams();
    if (!MA_CHUONG.test(chuong)) return <KhongThay />;
    return <TaiChuong key={chuong} ma={chuong} />;
}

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
    const tong = c.sections.reduce((n, p) => n + p.blocks.length, 0);
    const daXong = c.sections.reduce((n, p) => n + p.blocks.filter((k) => xong.has(k.code)).length, 0);
    const pct = tong > 0 ? (daXong / tong) * 100 : 0;
    // Lộ trình học đợt 1: phần đầu tiên còn khối chưa xong
    const dang = phanDangHoc(c.sections, xong);
    const phanDang = c.sections.find((p) => p.code === dang);
    const tenPhan = (p: { lesson_code: string | null; title_de: string }) => (p.lesson_code ? `${p.lesson_code} · ${p.title_de}` : p.title_de);

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <Link to="/khoa-hoc" className={LINK_VE}>
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t('khoaHoc.veLoTrinh')}
                </Link>
                <h1 className="text-headline font-bold break-words">
                    {c.code} · <span lang="de">{c.title_de}</span>
                </h1>
                <p className="mt-1 text-ink-2">{[phuChuong(c), tenCap(c.level), c.theme].filter(Boolean).join(' · ')}</p>
                <ThanhTienDo p={pct} nhan={t('khoaHoc.tienDo', { p: so(Math.round(pct)) })} />
                {phanDang ? (
                    <NutLink chinh to={`/khoa-hoc/${c.code}/${maCuoi(phanDang.code)}`} className="mt-4">
                        {daXong === 0 ? t('khoaHoc.batDauChuong') : t('khoaHoc.hocTiepPhan', { ten: tenPhan(phanDang) })}
                    </NutLink>
                ) : (
                    tong > 0 && (
                        <div className="mt-4">
                            <p className="font-semibold">{t('khoaHoc.chuongXong')}</p>
                            {c.next && (
                                <NutLink chinh to={`/khoa-hoc/${c.next}`} className="mt-2">
                                    {t('khoaHoc.chuongSau')} · {c.next}
                                </NutLink>
                            )}
                        </div>
                    )
                )}
                {c.grammar.length > 0 && (
                    <p className="mt-3 text-label text-ink-2">
                        {t('khoaHoc.nguPhap')}{' '}
                        <span lang="de">{c.grammar.join(', ')}</span>
                    </p>
                )}
            </div>
            <section aria-labelledby={`${uid}-phan`} className={`border-t border-line ${LE} py-5`}>
                <h2 id={`${uid}-phan`} className="text-title font-bold">
                    {t('khoaHoc.cacPhan')}
                </h2>
                <ol className="mt-2 divide-y divide-line">
                    {c.sections.map((p) => {
                        const n = p.blocks.length;
                        const x = p.blocks.filter((k) => xong.has(k.code)).length;
                        const laDang = p.code === dang;
                        return (
                            <li key={p.code} aria-current={laDang ? 'step' : undefined} className={laDang ? 'bg-tim-tint' : undefined}>
                                <DongThuVien
                                    to={`/khoa-hoc/${c.code}/${maCuoi(p.code)}`}
                                    ten={tenPhan(p)}
                                    phu={[p.title_en, t(`khoaHoc.loaiPhan.${p.kind}`)].filter(Boolean).join(' · ')}
                                    ketQua={
                                        n === 0
                                            ? null
                                            : x === n
                                              ? t('khoaHoc.daXong')
                                              : laDang
                                                ? t('khoaHoc.dangHoc', { x: so(x), n: so(n) })
                                                : t('khoaHoc.soKhoiXong', { x: so(x), n: so(n) })
                                    }
                                    dat={n > 0 && x === n}
                                />
                            </li>
                        );
                    })}
                </ol>
            </section>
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
