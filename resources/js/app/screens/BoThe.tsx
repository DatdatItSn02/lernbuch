import { ChevronLeft } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { MoiNangCap } from '../components/Goi';
import { Sheet } from '../components/Shell';
import { DangTai, LoiTai } from '../components/TaiNoiDung';
import { LoiApi } from '../lib/api';
import { apiBo, GIOI_HAN, type DanhSachBo } from '../lib/boThe';
import { useCoMang } from '../lib/mang';
import { useApi } from '../lib/useApi';
import { useTitle } from '../lib/useTitle';
import { so, t } from '../i18n';
import { useTaiKhoan } from '../state/taiKhoan';

const NUT_CHINH =
    'inline-flex min-h-11 items-center rounded-md bg-tim px-4 font-semibold text-on-tim transition-colors duration-200 hover:bg-tim-strong disabled:opacity-60';

/** Bộ thẻ của tôi (G5 tuần 1): danh sách bộ, tạo bộ mới. Thẻ thêm vào bộ ở trang của từng từ, hoặc tự viết trong bộ. */
export function BoThe() {
    useTitle(t('boThe.tieuDe'));
    const { toi, trangThai } = useTaiKhoan();
    const khach = toi?.guest === true;
    const navigate = useNavigate();
    // Chờ biết có phải khách không (đang tải tài khoản) rồi mới tải danh sách
    const { duLieu, loi, taiLai } = useApi<DanhSachBo>(khach || trangThai === 'dang-tai' ? null : '/bo-cua-toi');

    return (
        <Sheet>
            <div className="px-5 pt-6 pb-4 md:px-8">
                <Link to="/so-tay" className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t('khung.soTay')}
                </Link>
                <h1 className="text-headline font-bold">{t('boThe.tieuDe')}</h1>
                <p className="mt-1 text-ink-2">{t('boThe.moTa')}</p>
            </div>
            {khach ? (
                <p className="border-t border-line px-5 py-6 md:px-8">{t('boThe.khach')}</p>
            ) : !duLieu ? (
                loi ? (
                    <LoiTai loi={loi} taiLai={taiLai} className="px-5 md:px-8" />
                ) : (
                    <DangTai className="px-5 md:px-8" />
                )
            ) : (
                <>
                    <section aria-label={t('boThe.tieuDe')} className="border-t border-line">
                        {duLieu.data.length === 0 ? (
                            <p className="px-5 py-6 text-ink-2 md:px-8">{t('boThe.trong')}</p>
                        ) : (
                            <ul className="divide-y divide-line">
                                {duLieu.data.map((bo) => (
                                    <li key={bo.id} className="px-5 py-3 md:px-8">
                                        <Link to={`/bo-the/${bo.id}`} className="font-bold break-words underline-offset-2 hover:underline">
                                            {bo.name}
                                        </Link>
                                        {bo.description && <p className="break-words text-ink-2">{bo.description}</p>}
                                        <p className="text-label text-ink-2 tabular-nums">
                                            {t('boThe.soThe', { n: so(bo.count) })} · {t('boThe.denHanMoi', { denHan: so(bo.due ?? 0), moi: so(bo.new ?? 0) })}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                    <div className="border-t border-line px-5 py-5 md:px-8">
                        {duLieu.meta.can_create ? (
                            <FormTaoBo sauKhiTao={(id) => navigate(`/bo-the/${id}`)} />
                        ) : (
                            <p className="text-ink-2">{t('boThe.duSo', { n: so(duLieu.meta.limit) })}</p>
                        )}
                    </div>
                </>
            )}
        </Sheet>
    );
}

/** Form tạo bộ: tên, mô tả (gon: chỉ ô tên, dùng ở Thêm vào bộ). Tạo xong gọi sauKhiTao. */
export function FormTaoBo({ sauKhiTao, gon = false }: { sauKhiTao: (id: number, ten: string) => void; gon?: boolean }) {
    const id = useId();
    const coMang = useCoMang();
    const [ten, setTen] = useState('');
    const [moTa, setMoTa] = useState('');
    const [dang, setDang] = useState(false);
    const [loi, setLoi] = useState<LoiApi | null>(null);

    const gui = async (e: FormEvent) => {
        e.preventDefault();
        setDang(true);
        setLoi(null);
        try {
            const { data } = await apiBo.tao(ten, moTa);
            setTen('');
            setMoTa('');
            sauKhiTao(data.id, data.name);
        } catch (x) {
            setLoi(x instanceof LoiApi ? x : new LoiApi(0, 'mat_mang'));
        } finally {
            setDang(false);
        }
    };

    const loiTen = loi?.loiCua('name');
    return (
        <form onSubmit={(e) => void gui(e)} className="flex max-w-xl flex-col gap-3">
            {!gon && <h2 className="text-title font-bold">{t('boThe.tao')}</h2>}
            <div>
                <label htmlFor={`${id}-ten`} className="block text-label font-semibold">
                    {t('boThe.tenBo')}
                </label>
                <input
                    id={`${id}-ten`}
                    value={ten}
                    onChange={(e) => setTen(e.target.value)}
                    maxLength={GIOI_HAN.ten}
                    required
                    aria-invalid={loiTen ? true : undefined}
                    aria-describedby={loiTen ? `${id}-loi-ten` : undefined}
                    className="mt-1 min-h-11 w-full rounded-md border border-line-strong bg-paper px-3"
                />
                {loiTen && (
                    <p id={`${id}-loi-ten`} className="mt-1 text-label text-danger-ink">
                        {loiTen}
                    </p>
                )}
            </div>
            {!gon && (
                <div>
                    <label htmlFor={`${id}-mo-ta`} className="block text-label font-semibold">
                        {t('boThe.moTaBo')}
                    </label>
                    <input
                        id={`${id}-mo-ta`}
                        value={moTa}
                        onChange={(e) => setMoTa(e.target.value)}
                        maxLength={GIOI_HAN.moTa}
                        className="mt-1 min-h-11 w-full rounded-md border border-line-strong bg-paper px-3"
                    />
                </div>
            )}
            {loi && !loiTen && (
                <p role="alert" className="text-label text-danger-ink">
                    {loi.message}
                </p>
            )}
            {loi && !loiTen && <MoiNangCap loi={loi} />}
            {!coMang && <p className="text-label text-ink-2">{t('boThe.canMang')}</p>}
            <p>
                <button type="submit" disabled={dang || !coMang || ten.trim() === ''} className={NUT_CHINH}>
                    {t('boThe.tao')}
                </button>
            </p>
        </form>
    );
}
