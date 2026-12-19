import { useMemo, useState } from 'react';
import { DongThuVien, LocChip } from '../../components/ThuVienL';
import { BannerTrang } from '../../components/OAnh';
import { Sheet } from '../../components/Shell';
import { bia } from '../../lib/bia';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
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
            <div className={`${LE} pt-5 pb-4`}>
                <BannerTrang bia={bia('lt-viet')} ten={t('baiViet.tieuDe')} ve="/bai-tap" tenVe={t('khung.luyenTap')} />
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
    const [cap, setCap] = useState('');
    const cacCap = useMemo(() => [...new Set(ds.map((d) => d.level).filter((c): c is string => c !== null))], [ds]);
    const hien = ds.filter((d) => cap === '' || d.level === cap);

    return (
        <section aria-label={t('baiViet.tieuDe')} className={`border-t border-line ${LE} py-5`}>
            {cacCap.length > 1 && (
                (
                    <LocChip nhan={t('doc.locCap')} tatCa={t('doc.tatCaCap')} cac={cacCap.map((c) => ({ gia: c, ten: c }))} gia={cap} onDoi={setCap} dang="tab" />
                )
            )}
            {hien.length === 0 ? (
                <p className="mt-4 text-ink-2">{t('baiViet.khongKhop')}</p>
            ) : (
                <ul className="mt-3 divide-y divide-line">
                    {hien.map((d) => (
                        (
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
                        )
                    ))}
                </ul>
            )}
        </section>
    );
}
