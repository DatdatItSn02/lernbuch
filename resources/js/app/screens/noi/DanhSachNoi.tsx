import { ChevronLeft } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { DauKhoa } from '../../components/Goi';
import { DongThuVien, LocChip } from '../../components/ThuVienL';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { laGiaoDienL } from '../../lib/giaoDien';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { chuThoiLuong, type DeNoiTomTat } from '../../lib/noi';
import { NutLink } from '../luyenTap/chung';
import { so, t } from '../../i18n';

const LE = 'px-5 md:px-8';

/** Dòng phụ của một đề: "A1 · Tối đa 30 giây · Chưa nói" hoặc "… · 2 lượt · gần nhất 78/100". */
export function dongPhuDeNoi(d: Pick<DeNoiTomTat, 'level' | 'max_seconds' | 'attempts' | 'last' | 'seconds'>): string {
    const noi = d.last ? t('baiNoi.daNoi', { n: d.attempts, x: so(d.last.overall) }) : t('baiNoi.chuaNoi');
    return [d.level, giayDe(d), noi].filter(Boolean).join(' · ');
}

/** "Tối đa 30 giây" của đề ngắn; đề nói dài (Đức–Anh đợt 6): "3–4 phút". */
function giayDe(d: Pick<DeNoiTomTat, 'max_seconds' | 'seconds'>): string {
    return d.seconds ? chuThoiLuong(d.seconds[0], d.seconds[1]) : t('baiNoi.soGiay', { n: d.max_seconds });
}

/** Bài nói (G5 tuần 7): thư viện đề nói theo cấp. */
export function DanhSachNoi() {
    useTitle(t('baiNoi.tieuDe'));
    const { duLieu, loi, taiLai } = useApi<{ data: DeNoiTomTat[]; extra?: { sentences: boolean; sets: boolean } }>('/noi');
    const them = duLieu?.extra;

    return (
        <Sheet>
            <div className={`${LE} pt-6 pb-4`}>
                <Link to="/bai-tap" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t(laGiaoDienL() ? 'khung.luyenTap' : 'khung.baiTap')}
                </Link>
                <h1 className="text-headline font-bold">{t('baiNoi.tieuDe')}</h1>
                <p className="mt-1 text-ink-2">{t('baiNoi.moTa')}</p>
                {/* Đức–Anh đợt 6: lối vào không nằm trong li (e2e giao-dien-l bấm "main li a" đầu tiên) */}
                {(them?.sentences || them?.sets) && (
                    <div className="mt-3 flex flex-wrap gap-2">
                        {them.sentences && <NutLink to="/noi/doc-theo">{t('docTheo.tieuDe')}</NutLink>}
                        {them.sets && <NutLink to="/noi/bo-de">{t('boDeNoi.tieuDe')}</NutLink>}
                    </div>
                )}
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
    const l = laGiaoDienL();
    const [cap, setCap] = useState('');
    const cacCap = useMemo(() => [...new Set(ds.map((d) => d.level).filter((c): c is string => c !== null))], [ds]);
    const hien = ds.filter((d) => cap === '' || d.level === cap);

    return (
        <section aria-label={t('baiNoi.tieuDe')} className={`border-t border-line ${LE} py-5`}>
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
                <p className="mt-4 text-ink-2">{t('doc.khongKhop')}</p>
            ) : (
                <ul className="mt-3 divide-y divide-line">
                    {hien.map((d) => (
                        l ? (
                            <li key={d.id}>
                                <DongThuVien
                                    to={`/noi/${d.id}`}
                                    ten={d.title}
                                    khoa={d.locked}
                                    phu={[d.level, giayDe(d)].filter(Boolean).join(' · ')}
                                    ketQua={d.last ? t('thuVien.diem', { x: so(d.last.overall), n: so(100) }) : null}
                                    dat
                                />
                            </li>
                        ) : (
                            <li key={d.id} className="py-3">
                                <Link to={`/noi/${d.id}`} lang="de" className="font-bold break-words underline-offset-2 hover:underline">
                                    {d.title}
                                </Link>
                                {d.locked && <DauKhoa className="ml-1.5" />}
                                <p className="text-label text-ink-2 tabular-nums">{dongPhuDeNoi(d)}</p>
                            </li>
                        )
                    ))}
                </ul>
            )}
        </section>
    );
}
