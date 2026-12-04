import { ChevronDown, ChevronUp, Layers } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import { LoiApi } from '../lib/api';
import { apiBo, type DanhSachBo } from '../lib/boThe';
import { useCoMang } from '../lib/mang';
import { useApi } from '../lib/useApi';
import { FormTaoBo } from '../screens/BoThe';
import { DangTai, LoiTai } from './TaiNoiDung';
import { t } from '../i18n';
import { useTaiKhoan } from '../state/taiKhoan';

/**
 * Thêm vào bộ (G5 tuần 1), trên trang thẻ: mở ra ngay trong trang, mỗi bộ một ô tích (tích là thêm, bỏ tích là bỏ),
 * tạo bộ mới rồi thêm luôn. Không hiện với khách xem thử và với thẻ tự viết (thẻ đó sống trong bộ của nó).
 */
export function ThemVaoBo({ theId, own }: { theId: number; own: boolean }) {
    const { toi } = useTaiKhoan();
    const [mo, setMo] = useState(false);
    const vung = useId();
    if (!toi || toi.guest || own) return null;
    return (
        <div className="mt-3">
            <button
                type="button"
                aria-expanded={mo}
                aria-controls={vung}
                onClick={() => setMo((m) => !m)}
                className="inline-flex min-h-11 items-center gap-2 rounded-md border border-line-strong px-3 text-label font-semibold transition-colors duration-200 hover:bg-sunken"
            >
                <Layers size={18} aria-hidden="true" />
                {t('boThe.themVaoBo')}
                {mo ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
            </button>
            {mo && (
                <div id={vung} className="mt-2 rounded-md border border-line p-3">
                    <CacBo theId={theId} />
                </div>
            )}
        </div>
    );
}

function CacBo({ theId }: { theId: number }) {
    const { duLieu, loi, taiLai, sua } = useApi<DanhSachBo>(`/bo-cua-toi?the=${theId}`);
    const coMang = useCoMang();
    const [bao, setBao] = useState<string | null>(null);
    const [loiGhi, setLoiGhi] = useState<string | null>(null);
    const [dang, setDang] = useState<number | null>(null);
    if (!duLieu) return loi ? <LoiTai loi={loi} taiLai={taiLai} /> : <DangTai />;

    const doi = async (boId: number, ten: string, co: boolean) => {
        setDang(boId);
        setLoiGhi(null);
        setBao(null);
        try {
            if (co) await apiBo.boThe(boId, theId);
            else await apiBo.themThe(boId, [theId]);
            sua((cu) => ({ ...cu, data: cu.data.map((b) => (b.id === boId ? { ...b, has: !co } : b)) }));
            setBao(t(co ? 'boThe.daBo' : 'boThe.daThem', { bo: ten }));
        } catch (e) {
            setLoiGhi(e instanceof LoiApi && e.message ? e.message : t('theTu.luuLoi'));
        } finally {
            setDang(null);
        }
    };

    const ds = duLieu.data;
    return (
        <div className="flex flex-col gap-2">
            {ds.length === 0 && <p className="text-ink-2">{t('boThe.trong')}</p>}
            {ds.length > 0 && (
                <ul className="flex flex-col">
                    {ds.map((b) => (
                        <li key={b.id}>
                            <label className="flex min-h-11 cursor-pointer items-center gap-3">
                                <input
                                    type="checkbox"
                                    className="size-5 accent-tim"
                                    checked={b.has === true}
                                    disabled={!coMang || dang !== null}
                                    onChange={() => void doi(b.id, b.name, b.has === true)}
                                />
                                <span className="break-words">{b.name}</span>
                            </label>
                        </li>
                    ))}
                </ul>
            )}
            <p role="status" className="text-label">
                {bao}
            </p>
            {loiGhi && (
                <p role="alert" className="text-label text-danger-ink">
                    {loiGhi}
                </p>
            )}
            {!coMang && <p className="text-label text-ink-2">{t('boThe.canMang')}</p>}
            {duLieu.meta.can_create ? (
                <FormTaoBo
                    gon
                    sauKhiTao={(id, ten) => {
                        void doi(id, ten, false).then(taiLai);
                    }}
                />
            ) : (
                <p className="text-label text-ink-2">{t('boThe.duSo', { n: duLieu.meta.limit })}</p>
            )}
            <Link to="/bo-the" className="inline-flex min-h-11 items-center font-semibold text-tim underline-offset-2 hover:underline">
                {t('boThe.tieuDe')}
            </Link>
        </div>
    );
}
