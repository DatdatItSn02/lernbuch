import { useMemo, useState } from 'react';
import { DongThuVien, LocChip } from '../../components/ThuVienL';
import { BannerTrang } from '../../components/OAnh';
import { Sheet } from '../../components/Shell';
import { bia } from '../../lib/bia';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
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
            <div className={`${LE} pt-5 pb-4`}>
                <BannerTrang bia={bia('lt-noi')} ten={t('baiNoi.tieuDe')} ve="/bai-tap" tenVe={t('khung.luyenTap')} />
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
    const [cap, setCap] = useState('');
    const cacCap = useMemo(() => [...new Set(ds.map((d) => d.level).filter((c): c is string => c !== null))], [ds]);
    const hien = ds.filter((d) => cap === '' || d.level === cap);

    return (
        <section aria-label={t('baiNoi.tieuDe')} className={`border-t border-line ${LE} py-5`}>
            {cacCap.length > 1 && (
                (
                    <LocChip nhan={t('doc.locCap')} tatCa={t('doc.tatCaCap')} cac={cacCap.map((c) => ({ gia: c, ten: c }))} gia={cap} onDoi={setCap} dang="tab" />
                )
            )}
            {hien.length === 0 ? (
                <p className="mt-4 text-ink-2">{t('doc.khongKhop')}</p>
            ) : (
                <ul className="mt-3 divide-y divide-line">
                    {hien.map((d) => (
                        (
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
                        )
                    ))}
                </ul>
            )}
        </section>
    );
}
