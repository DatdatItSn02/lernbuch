import { PencilLine } from 'lucide-react';
import { DauLon, NutLon, XuongDauLon } from '../../components/thuVien/DauLon';
import { CacY, DongBai, LUOI_DONG } from '../../components/thuVien/DongBai';
import { TrangThuVien, type KieuRieng } from '../../components/thuVien/TrangThuVien';
import { bia } from '../../lib/bia';
import type { DangHoc } from '../../lib/capXem';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { chuSoTu, type DeVietTomTat } from '../../lib/viet';
import { so, t } from '../../i18n';

/** Đề viết tự do nói bằng số từ ("60–80 từ"); biểu mẫu và viết lại câu thì nói tên kiểu. */
export const tenKieu = (d: Pick<DeVietTomTat, 'min_words' | 'max_words' | 'kind'>) =>
    d.kind === 'form' ? t('baiViet.kieuForm') : d.kind === 'rewrite' ? t('baiViet.kieuRewrite') : chuSoTu(d.min_words, d.max_words);

/** Tên nhóm: việc phải làm khác nhau thì nằm riêng. */
const tenNhom = (d: Pick<DeVietTomTat, 'kind'>) => (d.kind === 'form' ? t('baiViet.kieuForm') : d.kind === 'rewrite' ? t('baiViet.kieuRewrite') : t('baiViet.kieuTuDo'));

/** Kiểu riêng của trang Viết: khối đầu là đề nên viết lúc này, dưới là các đề, mỗi đề một dòng (28/12). */
function dongViet(cua: Map<number | string, DeVietTomTat>): KieuRieng {
    return {
        luoi: LUOI_DONG,
        khoiDau: ({ ds, i, hetBai, tu }) => {
            const d = i >= 0 ? cua.get(ds[i].id) : undefined;
            const y = d?.preview ?? [];
            return (
                <DauLon anh={bia('lt-viet')}>
                    <div className="rounded-lg border border-line bg-sheet p-4 shadow-raised md:p-6">
                        {d ? (
                            <>
                                <h2 lang="de" className="font-display text-headline leading-tight font-bold break-words hyphens-auto">
                                    {d.title}
                                </h2>
                                <span className="mt-1 mb-3 block text-label font-semibold text-ink-2">{tenKieu(d)}</span>
                                {d.kind === 'rewrite' ? (
                                    <p lang="de" className="leading-snug">
                                        {y[0]}
                                        {y[1] && <b className="mt-2 block w-fit rounded-sm bg-but-da px-1.5">{y[1]}</b>}
                                    </p>
                                ) : (
                                    <CacY ds={y} />
                                )}
                                <NutLon to={ds[i].to} chu={t('thuVien.vietBai')} nhan={`${t('thuVien.vietBai')}: ${d.title}`} tu={tu} Hinh={PencilLine} />
                            </>
                        ) : (
                            hetBai
                        )}
                    </div>
                </DauLon>
            );
        },
        ve: (b, { doc, tu }) => {
            const d = cua.get(b.id)!;
            return <DongBai b={b} doc={doc} tu={tu} y={(d.preview ?? []).slice(0, d.kind === 'rewrite' ? 1 : undefined).join(', ')} dai={d.kind === 'form' || d.kind === 'rewrite' ? undefined : tenKieu(d)} />;
        },
    };
}

/** Bài viết (G5 tuần 6, giao diện đợt 27i): đề của trình độ đang học, đề nên viết tiếp ở đầu. */
export function DanhSachViet() {
    useTitle(t('baiViet.tieuDe'));
    const tai = useApi<{ data: DeVietTomTat[]; meta?: { current?: DangHoc | null } }>('/viet');

    const theoMa = new Map<number | string, DeVietTomTat>((tai.duLieu?.data ?? []).map((d) => [d.id, d]));

    return (
        <TrangThuVien
            rieng={dongViet(theoMa)}
            xuong={<XuongDauLon luoi={`gap-y-1.5 ${LUOI_DONG}`} cao="h-16" />}
            ten={t('baiViet.tieuDe')}
            anh="lt-viet"
            tai={tai}
            ds={(tai.duLieu?.data ?? []).map((d) => ({
                id: d.id,
                ten: d.title,
                to: `/viet/${d.id}`,
                level: d.level,
                nhom: tenNhom(d),
                khoa: d.locked === true,
                xong: d.last !== null,
                tiLe: d.last ? d.last.score / d.last.max : null,
                ketQua: d.last ? t('thuVien.diem', { x: so(d.last.score), n: so(d.last.max) }) : null,
                docKetQua: d.last ? t('baiViet.daNop', { n: d.attempts, x: so(d.last.score), m: so(d.last.max) }) : null,
                phu: [d.level, tenKieu(d)].filter(Boolean).join(' · '),
            }))}
            nut={t('thuVien.vietBai')}
            trong={t('baiViet.trong')}
            canMang={t('baiViet.canMang')}
        />
    );
}
