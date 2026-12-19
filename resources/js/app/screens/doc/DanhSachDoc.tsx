import { useMemo, useState } from 'react';
import { DongThuVien, LocChip } from '../../components/ThuVienL';
import { BannerTrang } from '../../components/OAnh';
import { Sheet } from '../../components/Shell';
import { bia } from '../../lib/bia';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import type { BaiDocTomTat, KieuBaiDoc } from '../../lib/doc';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';

const LE = 'px-5 md:px-8';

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
            <div className={`${LE} pt-5 pb-4`}>
                <BannerTrang bia={bia('lt-doc')} ten={t('doc.tieuDe')} ve="/bai-tap" tenVe={t('khung.luyenTap')} />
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
    const [cap, setCap] = useState('');
    const [kieu, setKieu] = useState<'' | KieuBaiDoc>('');
    const cacCap = useMemo(() => [...new Set(ds.map((b) => b.level).filter((c): c is string => c !== null))], [ds]);
    const hien = ds.filter((b) => (cap === '' || b.level === cap) && (kieu === '' || b.kind === kieu));

    return (
        <section aria-label={t('doc.tieuDe')} className={`border-t border-line ${LE} py-5`}>
            {(
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                    {cacCap.length > 1 && (
                        <LocChip nhan={t('doc.locCap')} tatCa={t('doc.tatCaCap')} cac={cacCap.map((c) => ({ gia: c, ten: c }))} gia={cap} onDoi={setCap} dang="tab" />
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
            )}
            {hien.length === 0 ? (
                <p className="mt-4 text-ink-2">{t('doc.khongKhop')}</p>
            ) : (
                <ul className="mt-3 divide-y divide-line">
                    {hien.map((b) => (
                        (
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
                        )
                    ))}
                </ul>
            )}
        </section>
    );
}
