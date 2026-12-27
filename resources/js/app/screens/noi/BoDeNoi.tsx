import { TrangThuVien } from '../../components/thuVien/TrangThuVien';
import type { DangHoc } from '../../lib/capXem';
import type { BoDeTomTat } from '../../lib/noi';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';

/** Bộ đề nói (Đức–Anh đợt 6, giao diện đợt 27i): bộ đề của trình độ đang học theo chứng chỉ, số phần đã luyện hay điểm tự chấm. */
export default function BoDeNoi() {
    useTitle(t('boDeNoi.tieuDe'));
    const tai = useApi<{ data: BoDeTomTat[]; meta?: { current?: DangHoc | null } }>('/noi/bo-de');

    return (
        <TrangThuVien
            ten={t('boDeNoi.tieuDe')}
            ve="/noi"
            tenVe={t('baiNoi.tieuDe')}
            anh="lt-thi"
            tai={tai}
            ds={(tai.duLieu?.data ?? []).map((b) => ({
                id: b.code,
                ten: b.title,
                to: `/noi/bo-de/${b.code}`,
                level: b.level,
                nhom: b.certificate,
                khoa: b.locked === true,
                xong: b.parts > 0 && b.done >= b.parts,
                ketQua: b.score ? t('thuVien.vong', { x: so(b.score.scaled), n: so(b.score.max) }) : b.done > 0 ? t('thuVien.vong', { x: so(b.done), n: so(b.parts) }) : null,
                docKetQua: b.score ? t('boDeNoi.daTuCham', { x: so(b.score.scaled), m: so(b.score.max) }) : b.done > 0 ? t('boDeNoi.daLuyen', { x: so(b.done), n: so(b.parts) }) : null,
                phu: [b.certificate, t('boDeNoi.soPhan', { n: b.parts })].join(' · '),
            }))}
            nut={t('thuVien.luyenBo')}
            trong={t('boDeNoi.trong')}
            canMang={t('baiNoi.canMang')}
        />
    );
}
