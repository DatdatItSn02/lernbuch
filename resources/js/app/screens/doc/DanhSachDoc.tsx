import { ChevronLeft } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { DauKhoa } from '../../components/Goi';
import { DongThuVien, LocChip } from '../../components/ThuVienL';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import type { BaiDocTomTat, KieuBaiDoc } from '../../lib/doc';
import { laGiaoDienL } from '../../lib/giaoDien';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';

const LE = 'px-5 md:px-8';
const CHON = 'mt-1 min-h-11 rounded-md border border-line-strong bg-paper px-3';

export function tenKieu(k: KieuBaiDoc): string {
    return k === 'news' ? t('doc.tin') : t('doc.truyen');
}

/** Dòng phụ của một bài: "A1 · Truyện · 68 từ". */
export function dongPhu(b: Pick<BaiDocTomTat, 'level' | 'kind' | 'words'>): string {
    return [b.level, tenKieu(b.kind), t('doc.soTu', { n: b.words })].filter(Boolean).join(' · ');
}

/** Bài đọc (G5 tuần 5): thư viện bài đọc theo cấp, lọc cấp và kiểu. */
export function DanhSachDoc() {
    useTitle(t('doc.tieuDe'));
    const { duLieu, loi, taiLai } = useApi<{ data: BaiDocTomTat[] }>('/doc');

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <Link to="/bai-tap" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t(laGiaoDienL() ? 'khung.luyenTap' : 'khung.baiTap')}
                </Link>
                <h1 className="text-headline font-bold">{t('doc.tieuDe')}</h1>
                <p className="mt-1 text-ink-2">{t('doc.moTa')}</p>
            </div>
            {!duLieu ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai} className={LE}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('doc.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai className={LE} />
                )
            ) : duLieu.data.length === 0 ? (
                <p className={`border-t border-line ${LE} py-5 text-ink-2`}>{t('doc.trong')}</p>
            ) : (
                <ThuVien ds={duLieu.data} />
            )}
        </Sheet>
    );
}

function ThuVien({ ds }: { ds: BaiDocTomTat[] }) {
    const id = useId();
    const l = laGiaoDienL();
    const [cap, setCap] = useState('');
    const [kieu, setKieu] = useState<'' | KieuBaiDoc>('');
    const cacCap = useMemo(() => [...new Set(ds.map((b) => b.level).filter((c): c is string => c !== null))], [ds]);
    const hien = ds.filter((b) => (cap === '' || b.level === cap) && (kieu === '' || b.kind === kieu));

    return (
        <section aria-label={t('doc.tieuDe')} className={`border-t border-line ${LE} py-5`}>
            {l ? (
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                    {cacCap.length > 1 && (
                        <LocChip nhan={t('doc.locCap')} tatCa={t('doc.tatCaCap')} cac={cacCap.map((c) => ({ gia: c, ten: c }))} gia={cap} onDoi={setCap} />
                    )}
                    <LocChip
                        nhan={t('doc.locKieu')}
                        tatCa={t('doc.moiKieu')}
                        cac={[
                            { gia: 'story' as const, ten: t('doc.truyen') },
                            { gia: 'news' as const, ten: t('doc.tin') },
                        ]}
                        gia={kieu}
                        onDoi={setKieu}
                    />
                </div>
            ) : (
                <div className="flex flex-wrap items-end gap-4">
                    {cacCap.length > 1 && (
                        <div>
                            <label htmlFor={`${id}-cap`} className="block text-label font-semibold">
                                {t('doc.locCap')}
                            </label>
                            <select id={`${id}-cap`} value={cap} onChange={(e) => setCap(e.target.value)} className={CHON}>
                                <option value="">{t('doc.tatCaCap')}</option>
                                {cacCap.map((c) => (
                                    <option key={c} value={c}>
                                        {c}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}
                    <div>
                        <label htmlFor={`${id}-kieu`} className="block text-label font-semibold">
                            {t('doc.locKieu')}
                        </label>
                        <select id={`${id}-kieu`} value={kieu} onChange={(e) => setKieu(e.target.value as '' | KieuBaiDoc)} className={CHON}>
                            <option value="">{t('doc.tatCaKieu')}</option>
                            <option value="story">{t('doc.truyen')}</option>
                            <option value="news">{t('doc.tin')}</option>
                        </select>
                    </div>
                </div>
            )}
            {hien.length === 0 ? (
                <p className="mt-4 text-ink-2">{t('doc.khongKhop')}</p>
            ) : (
                <ul className="mt-3 divide-y divide-line">
                    {hien.map((b) => (
                        l ? (
                            <li key={b.id}>
                                <DongThuVien
                                    to={`/doc/${b.id}`}
                                    ten={b.title}
                                    khoa={b.locked}
                                    phu={dongPhu(b)}
                                    ketQua={b.quiz ? t('doc.diem', { x: so(b.quiz.correct), n: so(b.quiz.total) }) : b.read ? t('doc.daDoc') : null}
                                    dat
                                />
                            </li>
                        ) : (
                            <li key={b.id} className="py-3">
                                <Link to={`/doc/${b.id}`} lang="de" className="font-bold break-words underline-offset-2 hover:underline">
                                    {b.title}
                                </Link>
                                {b.locked && <DauKhoa className="ml-1.5" />}
                                <p className="text-label text-ink-2 tabular-nums">
                                    {[dongPhu(b), b.read ? t('doc.daDoc') : null, b.quiz ? t('doc.diem', { x: so(b.quiz.correct), n: so(b.quiz.total) }) : null]
                                        .filter(Boolean)
                                        .join(' · ')}
                                </p>
                            </li>
                        )
                    ))}
                </ul>
            )}
        </section>
    );
}
