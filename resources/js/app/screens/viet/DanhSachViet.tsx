import { ChevronLeft } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { DauKhoa } from '../../components/Goi';
import { DongThuVien, LocChip } from '../../components/ThuVienL';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { laGiaoDienL } from '../../lib/giaoDien';
import { chuSoTu, type DeVietTomTat } from '../../lib/viet';
import { so, t } from '../../i18n';

const LE = 'px-5 md:px-8';

/** Dòng phụ của một đề: "A1 · Khoảng 30 từ · Chưa nộp" hoặc "… · 2 lần nộp · gần nhất 16/20". */
export function dongPhuDe(d: Pick<DeVietTomTat, 'level' | 'min_words' | 'max_words' | 'kind' | 'attempts' | 'last'>): string {
    const nop = d.last ? t('baiViet.daNop', { n: d.attempts, x: so(d.last.score), m: so(d.last.max) }) : t('baiViet.chuaNop');
    const kieu = d.kind === 'form' ? t('baiViet.kieuForm') : d.kind === 'rewrite' ? t('baiViet.kieuRewrite') : chuSoTu(d.min_words, d.max_words);
    return [d.level, kieu, nop].filter(Boolean).join(' · ');
}

/** Bài viết (G5 tuần 6): thư viện đề viết theo cấp. */
export function DanhSachViet() {
    useTitle(t('baiViet.tieuDe'));
    const { duLieu, loi, taiLai } = useApi<{ data: DeVietTomTat[] }>('/viet');

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <Link to="/bai-tap" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t(laGiaoDienL() ? 'khung.luyenTap' : 'khung.baiTap')}
                </Link>
                <h1 className="text-headline font-bold">{t('baiViet.tieuDe')}</h1>
                <p className="mt-1 text-ink-2">{t('baiViet.moTa')}</p>
            </div>
            {!duLieu ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai} className={LE}>
                        {loi.ma === 'mat_mang' && <p className="mt-1 text-ink-2">{t('baiViet.canMang')}</p>}
                    </LoiTai>
                ) : (
                    <DangTai className={LE} />
                )
            ) : duLieu.data.length === 0 ? (
                <p className={`border-t border-line ${LE} py-5 text-ink-2`}>{t('baiViet.trong')}</p>
            ) : (
                <ThuVien ds={duLieu.data} />
            )}
        </Sheet>
    );
}

function ThuVien({ ds }: { ds: DeVietTomTat[] }) {
    const id = useId();
    const l = laGiaoDienL();
    const [cap, setCap] = useState('');
    const cacCap = useMemo(() => [...new Set(ds.map((d) => d.level).filter((c): c is string => c !== null))], [ds]);
    const hien = ds.filter((d) => cap === '' || d.level === cap);

    return (
        <section aria-label={t('baiViet.tieuDe')} className={`border-t border-line ${LE} py-5`}>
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
            {hien.length === 0 ? (
                <p className="mt-4 text-ink-2">{t('baiViet.khongKhop')}</p>
            ) : (
                <ul className="mt-3 divide-y divide-line">
                    {hien.map((d) => (
                        l ? (
                            <li key={d.id}>
                                <DongThuVien
                                    to={`/viet/${d.id}`}
                                    ten={d.title}
                                    khoa={d.locked}
                                    phu={[d.level, d.kind === 'form' ? t('baiViet.kieuForm') : d.kind === 'rewrite' ? t('baiViet.kieuRewrite') : chuSoTu(d.min_words, d.max_words)].filter(Boolean).join(' · ')}
                                    ketQua={d.last ? t('thuVien.diem', { x: so(d.last.score), n: so(d.last.max) }) : null}
                                    dat
                                />
                            </li>
                        ) : (
                            <li key={d.id} className="py-3">
                                <Link to={`/viet/${d.id}`} lang="de" className="font-bold break-words underline-offset-2 hover:underline">
                                    {d.title}
                                </Link>
                                {d.locked && <DauKhoa className="ml-1.5" />}
                                <p className="text-label text-ink-2 tabular-nums">{dongPhuDe(d)}</p>
                            </li>
                        )
                    ))}
                </ul>
            )}
        </section>
    );
}
