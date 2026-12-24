// Một yêu cầu Liên hệ: luồng tin (tin của nhân viên ghi "Lernbuch", không lộ tên), ô gửi thêm khi chưa đóng.
import { ArrowLeft } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { chuLoi } from '../../components/ai/CongAi';
import { NUT_AI } from '../../components/ai/KetQuaAi';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { t } from '../../i18n';
import { LoiApi } from '../../lib/api';
import { GIOI_HAN_HO_TRO, guiThemTin, type ChiTietYeuCau } from '../../lib/hoTro';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';
import { laKhachChung, useTaiKhoan } from '../../state/taiKhoan';
import { KhongThay } from '../KhongThay';
import { luc, OChu, tenTrangThai } from './chung';

export default function YeuCau() {
    const { id } = useParams();
    const so = /^\d+$/.test(id ?? '') ? Number(id) : null;
    const { toi } = useTaiKhoan();
    const yc = useApi<{ data: ChiTietYeuCau }>(so !== null ? `/lien-he/${so}` : null);
    useTitle(yc.duLieu?.data.subject ?? t('hoTro.lienHe'));

    const khongThay = <KhongThay title={t('hoTro.khongThayYeuCau')} back={{ to: '/lien-he', label: t('hoTro.veLienHe') }} />;
    if (so === null || yc.loi?.trangThai === 404) return khongThay;
    if (yc.loi && !yc.duLieu)
        return (
            <Sheet className="mx-auto max-w-[720px] px-5 py-6 md:px-8">
                <LoiTai loi={yc.loi} taiLai={yc.taiLai} />
            </Sheet>
        );
    if (!yc.duLieu)
        return (
            <Sheet className="mx-auto max-w-[720px] px-5 py-6 md:px-8">
                <DangTai />
            </Sheet>
        );

    const y = yc.duLieu.data;
    return (
        <Sheet className="mx-auto max-w-[720px] px-5 py-6 md:px-8">
            <Link to="/lien-he" className="inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-2 hover:underline">
                <ArrowLeft size={18} aria-hidden="true" />
                {t('hoTro.veLienHe')}
            </Link>
            <h1 className="mt-2 text-headline font-bold break-words">{y.subject}</h1>
            <p className="mt-1 text-ink-2">{tenTrangThai(y.status)}</p>

            <h2 className="sr-only">{t('hoTro.cacTin')}</h2>
            <ol className="mt-6 space-y-4">
                {y.messages.map((m) => (
                    <li key={m.id} className={`rounded-md border p-4 ${m.is_staff ? 'border-tim bg-sunken' : 'border-line'}`}>
                        <p className="text-label text-ink-2">
                            <span className="font-semibold text-ink">{m.is_staff ? t('hoTro.lernbuch') : t('hoTro.ban')}</span> · {luc(m.created_at, toi?.timezone)}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap break-words">{m.body}</p>
                    </li>
                ))}
            </ol>

            {y.status === 'closed' ? (
                <p className="mt-6 text-ink-2">{t('hoTro.daDong')}</p>
            ) : laKhachChung(toi) ? null : (
                <GuiThem id={y.id} onXong={(moi) => yc.sua(() => ({ data: moi }))} />
            )}
        </Sheet>
    );
}

function GuiThem({ id, onXong }: { id: number; onXong: (y: ChiTietYeuCau) => void }) {
    const [chu, setChu] = useState('');
    const [dangGui, setDangGui] = useState(false);
    const [loi, setLoi] = useState<LoiApi | null>(null);
    const [thieu, setThieu] = useState(false);
    const quaDai = chu.trim().length > GIOI_HAN_HO_TRO.noiDung;

    const gui = async (e: FormEvent) => {
        e.preventDefault();
        if (dangGui || quaDai) return;
        if (chu.trim() === '') return setThieu(true);
        setThieu(false);
        setDangGui(true);
        setLoi(null);
        try {
            const r = await guiThemTin(id, chu.trim());
            setChu('');
            onXong(r.data);
        } catch (er) {
            setLoi(er instanceof LoiApi ? er : new LoiApi(0, 'mat_mang'));
        } finally {
            setDangGui(false);
        }
    };

    return (
        <form onSubmit={gui} noValidate className="mt-6 border-t border-line pt-4">
            <OChu nhan={t('hoTro.guiThem')} giaTri={chu} onDoi={setChu} toiDa={GIOI_HAN_HO_TRO.noiDung} nhieuDong loi={loi?.loiCua('body') ?? (thieu ? t('hoTro.canChu') : null)} />
            {loi && loi.trangThai !== 422 && (
                <p role="alert" className="mt-3 font-semibold">
                    {chuLoi(loi)}
                </p>
            )}
            <button type="submit" disabled={dangGui || quaDai} className={`mt-4 ${NUT_AI}`}>
                {dangGui ? t('hoTro.dangGui') : t('hoTro.nutGuiThem')}
            </button>
        </form>
    );
}
