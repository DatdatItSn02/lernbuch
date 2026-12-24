import { useEffect, useState } from 'react';
import { laMaNgonNgu, ngonNgu, so, t, type Khoa } from '../../i18n';
import { useCaiApp } from '../../lib/caiApp';
import type { NhacHocApi } from '../../lib/nhacHoc';
import { cacGoi } from '../../lib/offline';
import { useApi } from '../../lib/useApi';
import { useStore } from '../../state/store';
import { laKhachChung, useTaiKhoan } from '../../state/taiKhoan';
import { useTheoTaiKhoan } from './khung';
import type { MaNhom } from './nhom';

const noi = (...phan: (string | null | false | undefined)[]) => phan.filter(Boolean).join(' · ');

/** Giá trị đang đặt của một nhóm, viết gọn trong một dòng. Chưa biết thì để trống (dòng đã có sẵn chỗ). */
export function TomTat({ nhom }: { nhom: MaNhom }) {
    if (nhom === 'hien-thi') return <HienThi />;
    if (nhom === 'viec-hoc') return <ViecHoc />;
    if (nhom === 'nhac-hoc') return <NhacHoc />;
    if (nhom === 'tai-khoan') return <TaiKhoan />;
    if (nhom === 'app') return <App />;
    return noi(t('hoTro.faq'), t('hoTro.lienHe'));
}

const NEN = { light: 'caiDat.sang', dark: 'caiDat.toi', auto: 'caiDat.theoMay' } as const satisfies Record<string, Khoa>;
const CO = { sm: 'caiDat.chuNho', md: 'caiDat.chuVua', lg: 'caiDat.chuLon' } as const satisfies Record<string, Khoa>;

function HienThi() {
    const { settings } = useStore();
    const ma = ngonNgu();
    return noi(t(`ngonNgu.tenRieng.${laMaNgonNgu(ma) ? ma : 'vi'}`), t(NEN[settings.theme]), t(CO[settings.fontSize]));
}

function ViecHoc() {
    const { settings } = useStore();
    const theoTaiKhoan = useTheoTaiKhoan();
    const n = settings.newPerSession;
    if (!theoTaiKhoan) return n === 'all' ? t('caiDat.moiTuMoi') : t('caiDat.nTuMoi', { n });
    return noi(t('caiDat.nTheNgay', { n: settings.dailyGoal }), n === 'all' ? t('caiDat.moiTuMoiGon') : t('caiDat.nTuMoiGon', { n }));
}

function NhacHoc() {
    const theoTaiKhoan = useTheoTaiKhoan();
    const d = useApi<{ data: NhacHocApi }>(theoTaiKhoan ? '/nhac-hoc' : null).duLieu?.data;
    if (!d) return null;
    if (d.time === null) return t('caiDat.dangTat');
    return t(d.email && d.devices > 0 ? 'caiDat.nhacQuaHai' : d.email ? 'caiDat.nhacQuaEmail' : 'caiDat.nhacQuaMay', { gio: d.time });
}

function TaiKhoan() {
    const { toi } = useTaiKhoan();
    if (!toi) return null;
    if (laKhachChung(toi)) return t('caiDat.dangXemThu');
    return noi(toi.plan && (toi.plan.open_access ? 'Beta' : toi.plan.name), toi.email);
}

function App() {
    const { cach } = useCaiApp();
    const theoTaiKhoan = useTheoTaiKhoan();
    const [soGoi, setSoGoi] = useState<number | null>(null);
    useEffect(() => {
        let con = true;
        void cacGoi().then(
            (ds) => con && setSoGoi(ds.length),
            () => {},
        );
        return () => {
            con = false;
        };
    }, []);
    if (soGoi === null) return null;
    return noi(cach === 'da-cai' ? t('caiDat.daCai') : null, theoTaiKhoan ? (soGoi > 0 ? t('caiDat.nChuDeMay', { n: so(soGoi) }) : t('caiDat.chuaTai')) : cach === 'da-cai' ? null : t('caiDat.caiApp'));
}
