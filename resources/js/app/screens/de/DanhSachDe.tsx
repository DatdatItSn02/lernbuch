import { ChevronLeft } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { DauKhoa } from '../../components/Goi';
import { DongThuVien, LocChip } from '../../components/ThuVienL';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import type { DeTomTat } from '../../lib/deLuyen';
import { laGiaoDienL } from '../../lib/giaoDien';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';

const LE = 'px-5 md:px-8';

/** Dòng phụ: "A1 · 20 phút · 4 phần · Chưa làm", "… · Đang làm", "… · 2 lượt · cao nhất 82% · Đạt". */
export function dongPhuDeLuyen(d: Pick<DeTomTat, 'level' | 'minutes' | 'parts' | 'attempts' | 'best' | 'doing'>): string {
    const trangThai = d.doing
        ? [t('deLuyen.dangLam')]
        : d.best
          ? [t('deLuyen.daLam', { n: d.attempts, x: so(d.best.percent) }), d.best.passed === null ? null : d.best.passed ? t('deLuyen.dat') : t('deLuyen.chuaDat')]
          : [t('deLuyen.chuaLam')];
    return [d.level, t('deLuyen.soPhut', { n: d.minutes }), t('deLuyen.soPhan', { n: d.parts }), ...trangThai].filter(Boolean).join(' · ');
}

/** Đề luyện (G5 tuần 8): danh sách đề theo cấp. */
export function DanhSachDe() {
    useTitle(t('deLuyen.tieuDe'));
    const { duLieu, loi, taiLai } = useApi<{ data: DeTomTat[] }>('/de-luyen');

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <Link to="/bai-tap" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t(laGiaoDienL() ? 'khung.luyenTap' : 'khung.baiTap')}
                </Link>
                <h1 className="text-headline font-bold">{t('deLuyen.tieuDe')}</h1>
                <p className="mt-1 text-ink-2">{t('deLuyen.moTa')}</p>
            </div>
            {!duLieu ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai} className={LE}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('deLuyen.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai className={LE} />
                )
            ) : duLieu.data.length === 0 ? (
                <p className={`border-t border-line ${LE} py-5 text-ink-2`}>{t('deLuyen.trong')}</p>
            ) : (
                <ThuVien ds={duLieu.data} />
            )}
        </Sheet>
    );
}

function ThuVien({ ds }: { ds: DeTomTat[] }) {
    const id = useId();
    const l = laGiaoDienL();
    const [cap, setCap] = useState('');
    const cacCap = useMemo(() => [...new Set(ds.map((d) => d.level).filter((c): c is string => c !== null))], [ds]);
    const hien = ds.filter((d) => cap === '' || d.level === cap);

    return (
        <section aria-label={t('deLuyen.tieuDe')} className={`border-t border-line ${LE} py-5`}>
            {cacCap.length > 1 && (
                l ? (
                    <LocChip nhan={t('doc.locCap')} tatCa={t('doc.tatCaCap')} cac={cacCap.map((c) => ({ gia: c, ten: c }))} gia={cap} onDoi={setCap} />
                ) : (
                    <div>
                        <label htmlFor={`${id}-cap`} className="block text-label font-semibold">
                            {t('doc.locCap')}
                        </label>
                        <select id={`${id}-cap`} value={cap} onChange={(e) => setCap(e.target.value)} className="mt-1 min-h-11 rounded-md border border-line-strong bg-paper px-3">
                            <option value="">{t('doc.tatCaCap')}</option>
                            {cacCap.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>
                    </div>
                )
            )}
            <ul className="mt-3 divide-y divide-line">
                {hien.map((d) => (
                    l ? (
                        <li key={d.id}>
                            <DongThuVien
                                to={`/de-luyen/${d.id}`}
                                ten={d.title}
                                duc={false}
                                khoa={d.locked}
                                phu={[d.level, t('deLuyen.soPhut', { n: d.minutes }), t('deLuyen.soPhan', { n: d.parts })].filter(Boolean).join(' · ')}
                                ketQua={d.doing ? t('deLuyen.dangLam') : d.best ? t('thuVien.phanTram', { x: so(d.best.percent) }) : null}
                                dat={!d.doing && d.best?.passed === true}
                            />
                        </li>
                    ) : (
                        <li key={d.id} className="py-3">
                            <Link to={`/de-luyen/${d.id}`} className="font-bold break-words underline-offset-2 hover:underline">
                                {d.title}
                            </Link>
                            {d.locked && <DauKhoa className="ml-1.5" />}
                            <p className="text-label text-ink-2 tabular-nums">{dongPhuDeLuyen(d)}</p>
                        </li>
                    )
                ))}
            </ul>
        </section>
    );
}
