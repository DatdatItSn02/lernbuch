import { ChevronLeft } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { DauKhoa } from '../../components/Goi';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import type { DeNoiTomTat } from '../../lib/noi';
import { so, t } from '../../i18n';

const LE = 'px-5 md:px-8';

/** Dòng phụ của một đề: "A1 · Tối đa 30 giây · Chưa nói" hoặc "… · 2 lượt · gần nhất 78/100". */
export function dongPhuDeNoi(d: Pick<DeNoiTomTat, 'level' | 'max_seconds' | 'attempts' | 'last'>): string {
    const noi = d.last ? t('baiNoi.daNoi', { n: d.attempts, x: so(d.last.overall) }) : t('baiNoi.chuaNoi');
    return [d.level, t('baiNoi.soGiay', { n: d.max_seconds }), noi].filter(Boolean).join(' · ');
}

/** Bài nói (G5 tuần 7): thư viện đề nói theo cấp. */
export function DanhSachNoi() {
    useTitle(t('baiNoi.tieuDe'));
    const { duLieu, loi, taiLai } = useApi<{ data: DeNoiTomTat[] }>('/noi');

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <Link to="/bai-tap" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t('khung.baiTap')}
                </Link>
                <h1 className="text-headline font-bold">{t('baiNoi.tieuDe')}</h1>
                <p className="mt-1 text-ink-2">{t('baiNoi.moTa')}</p>
            </div>
            {!duLieu ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai} className={LE}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('baiNoi.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai className={LE} />
                )
            ) : duLieu.data.length === 0 ? (
                <p className={`border-t border-line ${LE} py-5 text-ink-2`}>{t('baiNoi.trong')}</p>
            ) : (
                <ThuVien ds={duLieu.data} />
            )}
        </Sheet>
    );
}

function ThuVien({ ds }: { ds: DeNoiTomTat[] }) {
    const id = useId();
    const [cap, setCap] = useState('');
    const cacCap = useMemo(() => [...new Set(ds.map((d) => d.level).filter((c): c is string => c !== null))], [ds]);
    const hien = ds.filter((d) => cap === '' || d.level === cap);

    return (
        <section aria-label={t('baiNoi.tieuDe')} className={`border-t border-line ${LE} py-5`}>
            {cacCap.length > 1 && (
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
            )}
            {hien.length === 0 ? (
                <p className="mt-4 text-ink-2">{t('doc.khongKhop')}</p>
            ) : (
                <ul className="mt-3 divide-y divide-line">
                    {hien.map((d) => (
                        <li key={d.id} className="py-3">
                            <Link to={`/noi/${d.id}`} lang="de" className="font-bold break-words underline-offset-2 hover:underline">
                                {d.title}
                            </Link>
                            {d.locked && <DauKhoa className="ml-1.5" />}
                            <p className="text-label text-ink-2 tabular-nums">{dongPhuDeNoi(d)}</p>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
