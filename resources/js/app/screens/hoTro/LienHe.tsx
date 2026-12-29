// Trang Liên hệ: gửi yêu cầu (chủ đề, loại, nội dung) và danh sách yêu cầu của mình kèm trạng thái.
import { useId, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { chuLoi } from '../../components/ai/CongAi';
import { NUT_AI } from '../../components/ai/KetQuaAi';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { t, type Khoa } from '../../i18n';
import { LoiApi } from '../../lib/api';
import { GIOI_HAN_HO_TRO, guiYeuCau, LOAI_YEU_CAU, type LoaiYeuCau, type YeuCau } from '../../lib/hoTro';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { laKhachChung, useTaiKhoan } from '../../state/taiKhoan';
import { luc, OChu, tenTrangThai } from './chung';

export default function LienHe() {
    useTitle(t('hoTro.lienHe'));
    const { toi } = useTaiKhoan();
    const ds = useApi<{ data: YeuCau[] }>('/lien-he');

    return (
        <Sheet className="px-5 py-6 md:px-8 lg:grid lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-x-12 lg:py-8">
            <div>
            <h1 className="text-headline font-bold">{t('hoTro.lienHe')}</h1>
            <p className="mt-2 text-ink-2">{t('hoTro.lienHeMoTa')}</p>

            {laKhachChung(toi) ? <p className="mt-6 font-semibold">{t(toi?.shared ? 'hoTro.khachXemThu' : 'hoTro.khachDangNhap')}</p> : <FormYeuCau onDaGui={ds.taiLai} />}
            </div>

            <section aria-labelledby="yeu-cau-cua-ban" className="mt-10 border-t border-line pt-6 lg:mt-0 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-12">
                <h2 id="yeu-cau-cua-ban" className="text-title font-bold">
                    {t('hoTro.yeuCauCuaBan')}
                </h2>
                {ds.loi && !ds.duLieu ? (
                    <LoiTai loi={ds.loi} taiLai={ds.taiLai} className="mt-3" />
                ) : !ds.duLieu ? (
                    <DangTai className="mt-3" />
                ) : ds.duLieu.data.length === 0 ? (
                    <p className="mt-3 text-ink-2">{t('hoTro.chuaCoYeuCau')}</p>
                ) : (
                    <ul className="mt-3 divide-y divide-line">
                        {ds.duLieu.data.map((y) => (
                            <li key={y.id} className="py-3">
                                <Link to={`/lien-he/${y.id}`} className="font-semibold break-words underline-offset-2 hover:underline">
                                    {y.subject}
                                </Link>
                                <span className="block text-label text-ink-2">
                                    {[tenTrangThai(y.status), t(`hoTro.loai_${y.category}` as Khoa), t('hoTro.guiLuc', { luc: luc(y.created_at, toi?.timezone) })].join(' · ')}
                                </span>
                            </li>
                        ))}
                    </ul>
                )}
            </section>
        </Sheet>
    );
}

function FormYeuCau({ onDaGui }: { onDaGui: () => void }) {
    const id = useId();
    const [tieuDe, setTieuDe] = useState('');
    const [loai, setLoai] = useState<LoaiYeuCau>('account');
    const [noiDung, setNoiDung] = useState('');
    const [dangGui, setDangGui] = useState(false);
    const [loi, setLoi] = useState<LoiApi | null>(null);
    const [thieu, setThieu] = useState(false);
    const [daGui, setDaGui] = useState<number | null>(null);

    const quaDai = tieuDe.trim().length > GIOI_HAN_HO_TRO.tieuDe || noiDung.trim().length > GIOI_HAN_HO_TRO.noiDung;

    const gui = async (e: FormEvent) => {
        e.preventDefault();
        if (dangGui || quaDai) return;
        if (tieuDe.trim() === '' || noiDung.trim() === '') return setThieu(true);
        setThieu(false);
        setDangGui(true);
        setLoi(null);
        try {
            const r = await guiYeuCau({ subject: tieuDe.trim(), category: loai, body: noiDung.trim() });
            setDaGui(r.data.id);
            setTieuDe('');
            setNoiDung('');
            onDaGui();
        } catch (er) {
            setLoi(er instanceof LoiApi ? er : new LoiApi(0, 'mat_mang'));
        } finally {
            setDangGui(false);
        }
    };
    const loiChung = loi && loi.trangThai !== 422 ? chuLoi(loi) : null;

    return (
        <form onSubmit={gui} noValidate className="mt-6" aria-labelledby={`${id}-tieu-de`}>
            <h2 id={`${id}-tieu-de`} className="text-title font-bold">
                {t('hoTro.guiYeuCau')}
            </h2>
            <OChu nhan={t('hoTro.tieuDe')} giaTri={tieuDe} onDoi={setTieuDe} toiDa={GIOI_HAN_HO_TRO.tieuDe} loi={loi?.loiCua('subject') ?? (thieu && tieuDe.trim() === '' ? t('hoTro.canChu') : null)} />
            <div className="mt-4">
                <label htmlFor={`${id}-loai`} className="block text-label font-semibold">
                    {t('hoTro.loai')}
                </label>
                <select id={`${id}-loai`} value={loai} onChange={(e) => setLoai(e.target.value as LoaiYeuCau)} className="mt-1.5 block min-h-11 w-full rounded-md border border-line-strong bg-paper px-3 text-body">
                    {LOAI_YEU_CAU.map((l) => (
                        <option key={l} value={l}>
                            {t(`hoTro.loai_${l}` as Khoa)}
                        </option>
                    ))}
                </select>
            </div>
            <OChu nhan={t('hoTro.noiDung')} giaTri={noiDung} onDoi={setNoiDung} toiDa={GIOI_HAN_HO_TRO.noiDung} nhieuDong loi={loi?.loiCua('body') ?? (thieu && noiDung.trim() === '' ? t('hoTro.canChu') : null)} />
            {loiChung && (
                <p role="alert" className="mt-3 font-semibold">
                    {loiChung}
                </p>
            )}
            <button type="submit" disabled={dangGui || quaDai} className={`mt-4 ${NUT_AI}`}>
                {dangGui ? t('hoTro.dangGui') : t('hoTro.nutGui')}
            </button>
            <p role="status" className="mt-3 min-h-6 text-ink-2">
                {daGui !== null && (
                    <>
                        {t('hoTro.daGuiYeuCau')} <Link to={`/lien-he/${daGui}`} className="font-semibold underline underline-offset-2">{t('hoTro.xemYeuCau')}</Link>
                    </>
                )}
            </p>
        </form>
    );
}
