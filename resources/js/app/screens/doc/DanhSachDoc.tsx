import { useState } from 'react';
import { Link } from 'react-router';
import { DayLoc, NhomLoc } from '../../components/DayLoc';
import { DauKetQua, DauLon, NutLon, TenBai, XuongDauLon } from '../../components/thuVien/DauLon';
import { BiaLon } from '../../components/chuDe/BiaLon';
import { TrangThuVien, type KieuRieng } from '../../components/thuVien/TrangThuVien';
import { bia, biaBaiDoc } from '../../lib/bia';
import type { DangHoc } from '../../lib/capXem';
import type { BaiDocTomTat, KieuBaiDoc } from '../../lib/doc';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';

export function tenKieu(k: KieuBaiDoc): string {
    return k === 'news' ? t('doc.tin') : k === 'article' ? t('doc.baiBao') : t('doc.truyen');
}

/** Dòng phụ của một bài: "A1 · Truyện · 68 từ". */
export function dongPhu(b: Pick<BaiDocTomTat, 'level' | 'kind' | 'words'>): string {
    return [b.level, tenKieu(b.kind), t('doc.soTu', { n: b.words })].filter(Boolean).join(' · ');
}

/** 31/12: ảnh của các bài nhỏ lại, máy tính bảy ảnh một hàng. */
const LUOI = 'grid-cols-3 gap-x-2.5 gap-y-4 md:grid-cols-5 md:gap-x-4 min-[56rem]:grid-cols-6 min-[56rem]:gap-y-5 xl:grid-cols-7';

/** Kiểu riêng của trang Đọc (27/12): tủ truyện, mỗi bài một ảnh; khối đầu cho đọc thử vài câu mở đầu, chữ mờ dần để muốn đọc tiếp. */
function tuTruyen(cua: Map<number | string, BaiDocTomTat>): KieuRieng {
    return {
        luoi: LUOI,
        khoiDau: ({ ds, i, hetBai, tu }) => {
            const b = i >= 0 ? cua.get(ds[i].id) : undefined;
            return (
                <DauLon anh={biaBaiDoc(b?.code) ?? bia('lt-doc')}>
                    <div className="rounded-lg border border-line bg-sheet p-4 shadow-raised md:p-7">
                        {b ? (
                            <>
                                <h2 lang="de" className="font-display text-headline leading-tight font-bold break-words hyphens-auto">
                                    {b.title}
                                </h2>
                                {b.teaser && (
                                    <p lang="de" data-doc-thu className="mt-2.5 max-h-[6.2em] overflow-hidden leading-relaxed text-ink-2 [mask-image:linear-gradient(#000_40%,transparent)] md:max-h-[8.1em]">
                                        {b.teaser}
                                    </p>
                                )}
                                <NutLon to={ds[i].to} chu={t('thuVien.docBai')} nhan={`${t('thuVien.docBai')}: ${b.title}`} tu={tu} />
                            </>
                        ) : (
                            hetBai
                        )}
                    </div>
                </DauLon>
            );
        },
        ve: (b, { stt, doc, tu }) => (
            <Link to={b.to} state={{ tu }} title={b.phu || undefined} className="group/bai block rounded-md outline-offset-4">
                <span className="relative block aspect-[4/3] overflow-hidden rounded-md shadow-sheet transition-[translate,box-shadow] duration-300 ease-out group-hover/bai:-translate-y-1 group-hover/bai:shadow-raised motion-reduce:transition-none">
                    <BiaLon b={biaBaiDoc(cua.get(b.id)?.code)} nhan={String(stt)} sizes="(min-width: 56rem) 11rem, (min-width: 48rem) 20vw, 33vw" mo={b.khoa} />
                    <DauKetQua b={b} className="absolute top-2 right-2 shadow-[0_1px_5px_rgb(15_18_28/0.3)]" />
                </span>
                <TenBai b={b} doc={doc} className="mt-1.5 text-label" />
            </Link>
        ),
    };
}

/** Bài đọc (G5 tuần 5, giao diện 27/12): bài của trình độ đang học, bài nên đọc tiếp ở đầu. Cấp có cả truyện và tin thì có hàng lọc kiểu. */
export function DanhSachDoc() {
    useTitle(t('doc.tieuDe'));
    const tai = useApi<{ data: BaiDocTomTat[]; meta?: { current?: DangHoc | null } }>('/doc');
    const [kieu, setKieu] = useState<'' | KieuBaiDoc>('');
    const ds = tai.duLieu?.data ?? [];
    const theoMa = new Map<number | string, BaiDocTomTat>(ds.map((b) => [b.id, b]));
    const kieuCua = new Map<number | string, KieuBaiDoc>(ds.map((b) => [b.id, b.kind]));

    return (
        <TrangThuVien
            ten={t('doc.tieuDe')}
            anh="lt-doc"
            tai={tai}
            ds={ds.map((b) => ({
                id: b.id,
                ten: b.title,
                to: `/doc/${b.id}`,
                level: b.level,
                khoa: b.locked === true,
                xong: b.read || b.quiz !== null,
                tiLe: b.quiz ? b.quiz.correct / b.quiz.total : null,
                ketQua: b.quiz ? t('thuVien.diem', { x: so(b.quiz.correct), n: so(b.quiz.total) }) : null,
                docKetQua: b.quiz ? t('doc.diem', { x: so(b.quiz.correct), n: so(b.quiz.total) }) : b.read ? t('doc.daDoc') : null,
                phu: dongPhu(b),
            }))}
            nut={t('thuVien.docBai')}
            rieng={tuTruyen(theoMa)}
            xuong={<XuongDauLon luoi={LUOI} cao="aspect-[4/3]" />}
            trong={t('doc.trong')}
            canMang={t('doc.canMang')}
            khongKhop={t('doc.khongKhop')}
            loc={(cuaCap) =>
                new Set(cuaCap.map((b) => kieuCua.get(b.id))).size > 1 && (
                    <DayLoc className="mt-3">
                        <NhomLoc
                            ten={t('doc.locKieu')}
                            name="doc-kieu"
                            value={kieu}
                            onChange={setKieu}
                            options={[
                                { value: '', label: t('doc.moiKieu') },
                                { value: 'story', label: t('doc.truyen') },
                                { value: 'news', label: t('doc.tin') },
                                { value: 'article', label: t('doc.baiBao') },
                            ]}
                        />
                    </DayLoc>
                )
            }
            hop={(id) => kieu === '' || kieuCua.get(id) === kieu}
        />
    );
}
