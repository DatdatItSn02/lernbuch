import { TrangThuVien } from '../../components/thuVien/TrangThuVien';
import type { DangHoc } from '../../lib/capXem';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { chuSoTu, type DeVietTomTat } from '../../lib/viet';
import { so, t } from '../../i18n';

/** Đề viết tự do nói bằng số từ ("60–80 từ"); biểu mẫu và viết lại câu thì nói tên kiểu. */
export const tenKieu = (d: Pick<DeVietTomTat, 'min_words' | 'max_words' | 'kind'>) =>
    d.kind === 'form' ? t('baiViet.kieuForm') : d.kind === 'rewrite' ? t('baiViet.kieuRewrite') : chuSoTu(d.min_words, d.max_words);

/** Bài viết (G5 tuần 6, giao diện đợt 27i): đề của trình độ đang học, đề nên viết tiếp ở đầu. */
export function DanhSachViet() {
    useTitle(t('baiViet.tieuDe'));
    const tai = useApi<{ data: DeVietTomTat[]; meta?: { current?: DangHoc | null } }>('/viet');

    return (
        <TrangThuVien
            ten={t('baiViet.tieuDe')}
            anh="lt-viet"
            tai={tai}
            ds={(tai.duLieu?.data ?? []).map((d) => ({
                id: d.id,
                ten: d.title,
                to: `/viet/${d.id}`,
                level: d.level,
                khoa: d.locked === true,
                xong: d.last !== null,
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
