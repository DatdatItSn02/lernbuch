import { ChevronLeft } from 'lucide-react';
import { useId, useState } from 'react';
import { Link, useParams } from 'react-router';
import { CongAi } from '../../components/ai/CongAi';
import { ConLuotAi, NUT_AI, NUT_PHU_AI, TrangThaiHoi, useHoiAi } from '../../components/ai/KetQuaAi';
import { Sheet } from '../../components/Shell';
import { DangTai, LoiTai } from '../../components/TaiNoiDung';
import { so, t, type Khoa } from '../../i18n';
import { LoiApi } from '../../lib/api';
import { duongVe, type Bo } from '../../lib/boThe';
import { kemVe, useVe } from '../../lib/duongVe';
import { tenBaiNghe } from '../../lib/theoChuong';
import { apiNghe, type BaiNgheChiTiet, type DaLuuRut, type GoiYRut, type LoaiMucRut } from '../../lib/nghe';
import { useApi } from '../../lib/useApi';
import { useTitle } from '../../lib/useTitle';

const TEN_LOAI: Record<LoaiMucRut, Khoa> = {
    word: 'nghe.rutTuLoaiTu',
    separable: 'nghe.rutTuLoaiTach',
    verb_prep: 'nghe.rutTuLoaiGioiTu',
    phrase: 'nghe.rutTuLoaiCum',
    pattern: 'nghe.rutTuLoaiCau',
};

const BO_MOI = 'moi';

/** AI rút từ của một bài nghe (G5 tuần 4, phần D): gợi ý, chọn, lưu vào bộ thẻ riêng; thẻ mang nhãn "AI, chưa duyệt". */
export default function TuVungBaiNghe() {
    const { id = '' } = useParams();
    const soBai = Number(id);
    const { duLieu, loi, taiLai } = useApi<{ data: BaiNgheChiTiet }>(`/nghe/${soBai}`);
    const ten = tenBaiNghe(duLieu?.data.title ?? '');
    useTitle(ten ? t('nghe.rutTuTieuDe', { ten }) : t('nghe.rutTu'));

    return (
        <Sheet>
            <div className="px-5 pt-6 pb-4 md:px-8">
                <Link to={kemVe(`/nghe/${soBai}`, useVe())} className="inline-flex min-h-11 items-center gap-1 text-label font-semibold text-ink-2 hover:text-ink">
                    <ChevronLeft size={18} aria-hidden="true" />
                    {t('nghe.veBai')}
                </Link>
                <h1 className="text-headline font-bold break-words">{ten ? t('nghe.rutTuTieuDe', { ten }) : t('nghe.rutTu')}</h1>
            </div>
            <div className="px-5 pb-10 md:px-8">
                {loi ? <LoiTai loi={loi} taiLai={taiLai} /> : !duLieu ? <DangTai /> : (
                    <CongAi>
                        <RutTu baiId={soBai} tenBai={ten} />
                    </CongAi>
                )}
            </div>
        </Sheet>
    );
}

function RutTu({ baiId, tenBai }: { baiId: number; tenBai: string }) {
    const id = useId();
    const { kq, dangHoi, loi, hoi, thuLai, datLai } = useHoiAi<GoiYRut>();
    const { duLieu: bo } = useApi<{ data: Bo[] }>('/bo-cua-toi');
    const [chon, setChon] = useState<Set<number>>(new Set());
    const [vaoBo, setVaoBo] = useState<string>(BO_MOI);
    const [tenBo, setTenBo] = useState('');
    const [dangLuu, setDangLuu] = useState(false);
    const [loiLuu, setLoiLuu] = useState<string | null>(null);
    const [daLuu, setDaLuu] = useState<DaLuuRut | null>(null);

    const rut = async () => {
        setDaLuu(null);
        setLoiLuu(null);
        const r = await hoi(() => apiNghe.rutTu(baiId));
        if (r) setChon(new Set(r.data.items.filter((m) => !m.have).map((m) => m.i)));
    };
    const doi = (i: number) => setChon((c) => {
        const moi = new Set(c);
        if (moi.has(i)) moi.delete(i);
        else moi.add(i);
        return moi;
    });
    const muc = kq?.data.items ?? [];
    const daChon = muc.filter((m) => chon.has(m.i));
    const tenMacDinh = t('nghe.rutTuTenMacDinh', { ten: tenBai });

    const luu = async () => {
        setDangLuu(true);
        setLoiLuu(null);
        try {
            const { data } = await apiNghe.luuTu(baiId, {
                items: daChon.map((m) => ({ i: m.i, de: m.de })),
                ...(vaoBo === BO_MOI ? { name: tenBo.trim() || tenMacDinh } : { deck_id: Number(vaoBo) }),
            });
            setDaLuu(data);
            setChon(new Set());
        } catch (x) {
            const l = x instanceof LoiApi ? x : new LoiApi(0, 'mat_mang');
            setLoiLuu(l.ma === 'mat_mang' ? t('nghe.canMang') : l.message);
            if (l.trangThai === 409) datLai();
        } finally {
            setDangLuu(false);
        }
    };

    const tenBoDaLuu = daLuu ? (vaoBo === BO_MOI ? tenBo.trim() || tenMacDinh : (bo?.data.find((b) => String(b.id) === vaoBo)?.name ?? '')) : '';

    return (
        <div className="max-w-2xl">
            <p className="flex flex-wrap items-center gap-3">
                {/* Đã có danh sách thì nút chính là Lưu, ở dưới danh sách */}
                <button type="button" className={muc.length > 0 ? NUT_PHU_AI : NUT_AI} onClick={() => void rut()} disabled={dangHoi}>
                    {t('nghe.rutTuNut')}
                </button>
            </p>
            <ConLuotAi meta={kq?.meta} />
            <TrangThaiHoi dangHoi={dangHoi} loi={loi} onThuLai={() => void thuLai()} />
            <p role="status" className="mt-3 empty:hidden">
                {daLuu && (
                    <>
                        {t('nghe.rutTuDaLuu', { n: so(daLuu.saved), bo: tenBoDaLuu })}
                        {daLuu.skipped > 0 && ` ${t('nghe.rutTuBoQua', { n: so(daLuu.skipped) })}`}{' '}
                        <Link to={duongVe(daLuu.slug)} className="font-semibold underline underline-offset-2">
                            {t('nghe.rutTuMoBo')}
                        </Link>
                    </>
                )}
            </p>
            {loiLuu && (
                <p role="alert" className="mt-3 text-danger-ink">
                    {loiLuu}
                </p>
            )}
            {kq && muc.length > 0 && (
                <section aria-labelledby={`${id}-ds`} className="mt-4">
                    <h2 id={`${id}-ds`} className="text-title font-bold">
                        {t('nghe.rutTuGoiY')} <span className="ml-2 text-label font-semibold text-ink-2">{t('nghe.rutTuNhan')}</span>
                    </h2>
                    <p className="mt-1 text-ink-2">{t('nghe.rutTuXemLai')}</p>
                    {kq.data.truncated && <p className="mt-1 text-ink-2">{t('nghe.rutTuCatBot')}</p>}
                    <p className="mt-2 flex flex-wrap gap-2">
                        <button type="button" className={NUT_PHU_AI} onClick={() => setChon(new Set(muc.map((m) => m.i)))}>
                            {t('nghe.rutTuChonHet')}
                        </button>
                        <button type="button" className={NUT_PHU_AI} onClick={() => setChon(new Set())}>
                            {t('nghe.rutTuBoChon')}
                        </button>
                    </p>
                    <ul className="mt-2 border-t border-line">
                        {muc.map((m) => (
                            <li key={m.i} className="flex gap-3 border-b border-line py-3">
                                <input
                                    id={`${id}-m${m.i}`}
                                    type="checkbox"
                                    className="mt-1 size-6 shrink-0"
                                    checked={chon.has(m.i)}
                                    onChange={() => doi(m.i)}
                                    aria-describedby={`${id}-m${m.i}-ct`}
                                />
                                <div className="min-w-0">
                                    <label htmlFor={`${id}-m${m.i}`} className="font-semibold break-words" lang="de">
                                        {m.article ? `${m.article} ${m.de}` : m.de}
                                    </label>
                                    <div id={`${id}-m${m.i}-ct`} className="text-label text-ink-2">
                                        <p>
                                            {t(TEN_LOAI[m.type] ?? 'nghe.rutTuLoaiTu')}
                                            {m.forms && (
                                                <>
                                                    {' · '}
                                                    <span lang="de">{m.forms}</span>
                                                </>
                                            )}
                                            {m.have && ` · ${t('nghe.rutTuDaCo')}`}
                                        </p>
                                        <p className="text-ink">{m.vi}</p>
                                        {m.example_de && (
                                            <p>
                                                <span lang="de">{m.example_de}</span>
                                                {m.example_vi && ` (${m.example_vi})`}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                    <div className="mt-4 flex flex-col gap-3">
                        <div>
                            <label htmlFor={`${id}-bo`} className="block font-semibold">
                                {t('nghe.rutTuBo')}
                            </label>
                            <select id={`${id}-bo`} value={vaoBo} onChange={(e) => setVaoBo(e.target.value)} className="mt-1 min-h-11 w-full max-w-sm rounded-md border border-line-strong bg-paper px-3">
                                <option value={BO_MOI}>{t('nghe.rutTuBoMoi')}</option>
                                {(bo?.data ?? []).map((b) => (
                                    <option key={b.id} value={String(b.id)}>
                                        {b.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        {vaoBo === BO_MOI && (
                            <div>
                                <label htmlFor={`${id}-ten`} className="block font-semibold">
                                    {t('nghe.rutTuTenBo')}
                                </label>
                                <input
                                    id={`${id}-ten`}
                                    value={tenBo}
                                    placeholder={tenMacDinh}
                                    maxLength={80}
                                    onChange={(e) => setTenBo(e.target.value)}
                                    className="mt-1 min-h-11 w-full max-w-sm rounded-md border border-line-strong bg-paper px-3"
                                />
                            </div>
                        )}
                        <p>
                            <button type="button" className={NUT_AI} onClick={() => void luu()} disabled={dangLuu || daChon.length === 0}>
                                {t('nghe.rutTuLuu', { n: so(daChon.length) })}
                            </button>
                        </p>
                    </div>
                </section>
            )}
        </div>
    );
}
