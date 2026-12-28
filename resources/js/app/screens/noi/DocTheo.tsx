import { BookOpen, Briefcase, Gamepad2, HeartPulse, House, MessageCircle, Plane, ShoppingBag, Sun, UsersRound, Utensils, type LucideIcon } from 'lucide-react';
import { TrangThuVien } from '../../components/thuVien/TrangThuVien';
import type { DangHoc } from '../../lib/capXem';
import type { DanhSachDocTheo } from '../../lib/docTheo';
import { tiengDich } from '../../lib/soanMd';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { so, t } from '../../i18n';

/** Hình của chủ đề, theo phần sau của mã nhóm ("a1-daily-life"); chủ đề lạ thì là bong bóng lời nói. */
const HINH: Record<string, LucideIcon> = {
    'daily-life': Sun, food: Utensils, health: HeartPulse, home: House, learning: BookOpen,
    leisure: Gamepad2, shopping: ShoppingBag, 'social-life': UsersRound, travel: Plane, work: Briefcase,
};

/** Đọc theo (Đức–Anh đợt 6, giao diện đợt 27i): nhóm câu của trình độ đang học theo chủ đề, số câu đã đạt của mỗi nhóm. */
export default function DocTheo() {
    useTitle(t('docTheo.tieuDe'));
    const tai = useApi<{ data: DanhSachDocTheo; meta?: { current?: DangHoc | null } }>('/noi/doc-theo');

    return (
        <TrangThuVien
            ten={t('docTheo.tieuDe')}
            tenDs={t('chuDeL.tatCaMuc')}
            ve="/noi"
            tenVe={t('baiNoi.tieuDe')}
            anh="lt-noi"
            tai={{ ...tai, duLieu: tai.duLieu && { data: tai.duLieu.data.groups, meta: tai.duLieu.meta } }}
            ds={(tai.duLieu?.data.groups ?? []).map((g) => {
                const Hinh = HINH[g.key.replace(/^[a-c][12]-/, '')] ?? MessageCircle;
                return {
                    id: g.key,
                    ten: g.topic,
                    lang: tiengDich(g.topic),
                    to: `/noi/doc-theo/${g.key}`,
                    level: g.level,
                    hinh: <Hinh size={20} />,
                    tienDo: g.total > 0 ? g.passed / g.total : 0,
                    khoa: g.locked === true,
                    xong: g.total > 0 && g.passed >= g.total,
                    ketQua: g.passed > 0 && g.passed < g.total ? t('thuVien.vong', { x: so(g.passed), n: so(g.total) }) : null,
                    docKetQua: g.passed > 0 ? t('docTheo.daDat', { x: so(g.passed), n: so(g.total) }) : null,
                    phu: t('docTheo.soCau', { n: so(g.total) }),
                };
            })}
            nut={t('thuVien.docTheo')}
            trong={t('docTheo.trong')}
            canMang={t('baiNoi.canMang')}
        />
    );
}
