import { PencilLine } from 'lucide-react';
import { Link } from 'react-router';
import { DauKetQua, DauLon, NutLon, TenBai, XuongDauLon } from '../../components/thuVien/DauLon';
import { TrangThuVien, type KieuRieng } from '../../components/thuVien/TrangThuVien';
import { bia } from '../../lib/bia';
import type { DangHoc } from '../../lib/capXem';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { chuSoTu, type DeVietTomTat } from '../../lib/viet';
import { so, t } from '../../i18n';
import { MatGiay, ToGiay } from './ToGiay';

/** Đề viết tự do nói bằng số từ ("60–80 từ"); biểu mẫu và viết lại câu thì nói tên kiểu. */
export const tenKieu = (d: Pick<DeVietTomTat, 'min_words' | 'max_words' | 'kind'>) =>
    d.kind === 'form' ? t('baiViet.kieuForm') : d.kind === 'rewrite' ? t('baiViet.kieuRewrite') : chuSoTu(d.min_words, d.max_words);

/** Tên nhóm: việc phải làm khác nhau thì nằm riêng. */
const tenNhom = (d: Pick<DeVietTomTat, 'kind'>) => (d.kind === 'form' ? t('baiViet.kieuForm') : d.kind === 'rewrite' ? t('baiViet.kieuRewrite') : t('baiViet.kieuTuDo'));

const LUOI = 'grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 min-[56rem]:grid-cols-4 min-[56rem]:gap-5';

/** Kiểu riêng của trang Viết (27/12): mỗi đề là một tờ giấy cho thấy phải viết gì. */
function xapGiay(cua: Map<number | string, DeVietTomTat>): KieuRieng {
    return {
        luoi: LUOI,
        khoiDau: ({ ds, i, hetBai, tu }) => {
            const d = i >= 0 ? cua.get(ds[i].id) : undefined;
            return (
                <DauLon anh={bia('lt-viet')}>
                    <ToGiay className="rounded-lg p-4 shadow-raised md:p-7">
                        {d ? (
                            <>
                                <h2 lang="de" className="pr-5 font-display text-headline leading-tight font-bold break-words hyphens-auto">
                                    {d.title}
                                </h2>
                                <span className="mt-1 mb-3 block text-label font-semibold text-ink-2">{tenKieu(d)}</span>
                                <MatGiay d={d} to />
                                <NutLon to={ds[i].to} chu={t('thuVien.vietBai')} nhan={`${t('thuVien.vietBai')}: ${d.title}`} tu={tu} Hinh={PencilLine} />
                            </>
                        ) : (
                            hetBai
                        )}
                    </ToGiay>
                </DauLon>
            );
        },
        ve: (b, { doc, tu }) => (
            <Link to={b.to} state={{ tu }} title={b.phu || undefined} className="block h-full rounded-md outline-offset-4 transition-[translate] duration-300 ease-out hover:-translate-y-1 motion-reduce:transition-none">
                <ToGiay className={`h-full gap-2.5 p-3 pt-3.5 shadow-sheet transition-colors duration-200 hover:border-line-strong md:p-4 ${b.khoa ? 'text-ink-2' : ''}`}>
                    <TenBai b={b} doc={doc} className="pr-4" />
                    <span className="mt-auto block">
                        <MatGiay d={cua.get(b.id)!} />
                    </span>
                    <DauKetQua b={b} className="self-end" />
                </ToGiay>
            </Link>
        ),
    };
}

/** Bài viết (G5 tuần 6, giao diện đợt 27i): đề của trình độ đang học, đề nên viết tiếp ở đầu. */
export function DanhSachViet() {
    useTitle(t('baiViet.tieuDe'));
    const tai = useApi<{ data: DeVietTomTat[]; meta?: { current?: DangHoc | null } }>('/viet');

    const theoMa = new Map<number | string, DeVietTomTat>((tai.duLieu?.data ?? []).map((d) => [d.id, d]));

    return (
        <TrangThuVien
            rieng={xapGiay(theoMa)}
            xuong={<XuongDauLon luoi={LUOI} cao="h-48" />}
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
